import type { App } from '@slack/bolt';
import type { Logger } from 'pino';

export function registerAssistantHandler(app: App, logger: Logger): void {
  try {
    // Bolt v4 Assistant API
    const assistant = (app as any).assistant;
    if (typeof assistant !== 'function') {
      logger.info('Assistant API not available in this Bolt version - skipping');
      return;
    }

    assistant({
      threadStarted: async ({ say, setSuggestedPrompts }: any) => {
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
      userMessage: async ({ message, say }: any) => {
        try {
          const text = message?.text ?? '';
          // For now, respond with a simple acknowledgment
          // Full Claude integration would be added later
          await say(`「${text}」について調べるわん！ :mag:`);
        } catch (err) {
          logger.warn({ err }, 'Assistant userMessage error');
        }
      },
      threadContextChanged: async ({ event }: any) => {
        logger.info({ event }, 'Assistant thread context changed');
      },
    });

    logger.info('Assistant handler registered');
  } catch (err) {
    logger.warn({ err }, 'Failed to register assistant handler - API may not be available');
  }
}
