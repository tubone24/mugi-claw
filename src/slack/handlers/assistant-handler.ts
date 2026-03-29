import { Assistant } from '@slack/bolt';
import type { App } from '@slack/bolt';
import type { Logger } from 'pino';
import type { AppConfig } from '../../types.js';
import type { ProfileStore } from '../../profile/profile-store.js';
import type { SettingsStore } from '../../db/settings-store.js';
import type { TaskStore } from '../../scheduler/task-store.js';
import type { ListStore } from '../list-store.js';
import { collectContext } from '../context-collector.js';
import { buildPrompt } from '../../claude/prompt-builder.js';
import { ClaudeRunner } from '../../claude/claude-runner.js';
import { SessionManager } from '../../claude/session-manager.js';
import { parseClaudeResult } from '../../claude/result-parser.js';

const sessionManager = new SessionManager();

export function registerAssistantHandler(
  app: App,
  config: AppConfig,
  logger: Logger,
  profileStore: ProfileStore,
  settingsStore: SettingsStore,
  taskStore: TaskStore,
  listStore: ListStore,
): void {
  try {
    const claudeRunner = new ClaudeRunner(config, logger);

    const assistant = new Assistant({
      threadStarted: async ({ say, setSuggestedPrompts }) => {
        try {
          await setSuggestedPrompts({
            prompts: [
              { title: '今日の予定を確認', message: '今日のGoogleカレンダーの予定を教えて' },
              { title: 'Slackメッセージ検索', message: '最近のSlackメッセージを検索して' },
              { title: '週次レポート生成', message: '週次レポートを生成して' },
              { title: 'インシデント作成', message: 'インシデントを作成して' },
            ],
          });
          await say('むぎぼーだわん！何かお手伝いすることはあるわん？ :dog:');
        } catch (err) {
          logger.warn({ err }, 'Assistant threadStarted error');
        }
      },
      userMessage: async ({ message, say, setStatus, setTitle }) => {
        const msg = message as any;
        const text = msg?.text ?? '';
        const userId = msg?.user ?? 'unknown';
        const channel = msg?.channel ?? '';
        const threadTs = msg?.thread_ts ?? msg?.ts ?? '';

        if (!text) return;

        try {
          // 1. ステータス表示
          await setStatus('考え中...');

          // 2. コンテキスト収集
          const context = await collectContext(
            app.client,
            channel,
            threadTs,
            text,
            userId,
            config.slack.userToken,
          );

          // 3. プロフィール・メモリ・タスク・リスト読み込み
          const profile = profileStore.getProfile(userId);
          const memories = profileStore.getMemories(userId, 30);
          const tasks = taskStore.getAllTasks();
          const userLists = listStore.getListsByUser(userId).map(list => ({
            list,
            items: listStore.getItems(list.id),
          }));

          // 4. プロンプト構築
          const prompt = buildPrompt(context, profile, memories, tasks, userLists);

          // 5. セッション取得（あれば resume）
          const existingSession = sessionManager.getSession(threadTs);
          const model = settingsStore.getModel();

          // 6. Claude CLI 実行
          const runner = claudeRunner.run(
            prompt,
            existingSession?.sessionId,
            model,
            { channel, threadTs },
          );

          // 7. ストリームイベント処理
          let accumulatedText = '';

          runner.on('system_init', (ev) => {
            sessionManager.saveSession(threadTs, channel, ev.session_id);
          });

          runner.on('tool_use', async (ev) => {
            await setStatus(`${ev.tool} を実行中...`);
          });

          runner.on('text', (ev) => {
            accumulatedText += ev.message;
          });

          runner.on('result', async (ev) => {
            const resultText = ev.result || accumulatedText;
            const parsed = parseClaudeResult(resultText);

            // メモリ保存
            for (const mem of parsed.newMemories) {
              try {
                const category = (['preference', 'fact', 'habit', 'context'].includes(mem.category)
                  ? mem.category
                  : 'fact') as 'preference' | 'fact' | 'habit' | 'context';
                profileStore.addMemory(userId, category, mem.content, 'conversation');
              } catch (err) {
                logger.warn({ err }, 'Assistant: メモリ保存失敗');
              }
            }

            // プロフィール更新
            if (Object.keys(parsed.profileUpdates).length > 0) {
              try {
                const updates: Record<string, unknown> = {};
                for (const [key, value] of Object.entries(parsed.profileUpdates)) {
                  if (['hobbies', 'favoriteFoods', 'interests'].includes(key)) {
                    updates[key] = value.split(/[,、]/).map(s => s.trim()).filter(Boolean);
                  } else {
                    updates[key] = value;
                  }
                }
                profileStore.upsertProfile(userId, updates);
              } catch (err) {
                logger.warn({ err }, 'Assistant: プロフィール更新失敗');
              }
            }

            // スレッドタイトル設定（最初のメッセージの場合）
            if (text.length > 0) {
              const title = text.length > 30 ? text.slice(0, 30) + '...' : text;
              await setTitle(title).catch(() => {});
            }

            await say(parsed.cleanText);

            logger.info({
              threadTs,
              sessionId: ev.session_id,
              cost: ev.cost_usd,
              duration: ev.duration_ms,
              turns: ev.num_turns,
            }, 'Assistant: Claude処理完了');
          });

          runner.on('error', async (err) => {
            await say(`エラーが発生したわん... :cry:\n${err.message}`);
            logger.error({ err, threadTs }, 'Assistant: Claude処理エラー');
          });

        } catch (err) {
          await say('予期しないエラーが発生したわん... :cry:');
          logger.error({ err, threadTs }, 'Assistant: userMessage エラー');
        }
      },
      threadContextChanged: async ({ event }) => {
        logger.info({ event }, 'Assistant thread context changed');
      },
    });

    app.assistant(assistant);
    logger.info('Assistant handler registered');
  } catch (err) {
    logger.warn({ err }, 'Failed to register assistant handler - API may not be available');
  }
}
