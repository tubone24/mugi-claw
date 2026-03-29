import { Assistant } from '@slack/bolt';
import type { App } from '@slack/bolt';
import type { Logger } from 'pino';

export function registerAssistantHandler(app: App, logger: Logger): void {
  try {
    const assistant = new Assistant({
      threadStarted: async ({ say, setSuggestedPrompts }) => {
        try {
          await setSuggestedPrompts({
            prompts: [
              { title: 'タスク管理', message: '今日のタスクを教えて' },
              { title: 'リマインダー', message: 'リマインダーを設定して' },
              { title: 'チャンネル検索', message: '関連するチャンネルを探して' },
            ],
          });
          await say('むぎぼーだわん！何かお手伝いすることはあるわん？ :dog:');
        } catch (err) {
          logger.warn({ err }, 'Assistant threadStarted error');
        }
      },
      userMessage: async ({ message, say }) => {
        try {
          const text = (message as any)?.text ?? '';
          await say(`「${text}」について調べるわん！ :mag:`);
        } catch (err) {
          logger.warn({ err }, 'Assistant userMessage error');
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
