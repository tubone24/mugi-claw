import type { App } from '@slack/bolt';
import type { Logger } from 'pino';
import type { UnfurlStore } from '../../unfurl/unfurl-store.js';

export function registerLinkUnfurlHandler(
  app: App,
  unfurlStore: UnfurlStore,
  logger: Logger,
): void {
  app.event('link_shared', async ({ event, client }) => {
    try {
      const unfurls: Record<string, { title: string; text: string; color?: string }> = {};

      for (const link of event.links) {
        const url = link.url;
        let hostname: string;
        try {
          hostname = new URL(url).hostname;
        } catch {
          continue;
        }

        const patterns = unfurlStore.getByDomain(hostname);
        for (const pattern of patterns) {
          const regex = new RegExp(pattern.pattern);
          if (regex.test(url)) {
            // Apply template - replace {{url}} placeholder
            const text = pattern.template.replace(/\{\{url\}\}/g, url);
            unfurls[url] = {
              title: `${hostname} - リンクプレビュー`,
              text,
              color: '#F5A623',
            };
            break; // First matching pattern wins
          }
        }
      }

      if (Object.keys(unfurls).length > 0) {
        await client.chat.unfurl({
          channel: event.channel,
          ts: event.message_ts,
          unfurls,
        });
        logger.info({ count: Object.keys(unfurls).length }, 'Link unfurl completed');
      }
    } catch (err) {
      logger.warn({ err }, 'Link unfurl failed');
    }
  });

  logger.info('Link unfurl handler registered');
}
