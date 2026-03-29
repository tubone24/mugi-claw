import type { App } from '@slack/bolt';
import type { Logger } from 'pino';

/**
 * DND ねぎらい機能
 * message イベントをリッスンし、DND中に活動しているユーザーにねぎらいメッセージを送信
 */
export function registerDndMonitor(app: App, logger: Logger): void {
  // Spam prevention: track last encouragement per user (1 hour cooldown)
  const lastEncouraged = new Map<string, number>();
  const COOLDOWN_MS = 60 * 60 * 1000; // 1 hour

  // DND info cache (5 min TTL)
  const dndCache = new Map<string, { dndEnabled: boolean; nextEnd: number; cachedAt: number }>();
  const DND_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  app.message(async ({ message, client }) => {
    try {
      // Skip bot messages
      if ('bot_id' in message || ('subtype' in message && (message as unknown as Record<string, unknown>).subtype === 'bot_message')) {
        return;
      }

      const userId = 'user' in message ? (message.user as string) : undefined;
      if (!userId) return;

      const channel = 'channel' in message ? (message.channel as string) : undefined;
      const ts = 'ts' in message ? (message.ts as string) : undefined;
      if (!channel || !ts) return;

      // Check cooldown
      const lastTime = lastEncouraged.get(userId);
      if (lastTime && Date.now() - lastTime < COOLDOWN_MS) {
        return;
      }

      // Check DND status (with cache)
      const cached = dndCache.get(userId);
      let isDnd = false;

      if (cached && Date.now() - cached.cachedAt < DND_CACHE_TTL) {
        isDnd = cached.dndEnabled && cached.nextEnd > Math.floor(Date.now() / 1000);
      } else {
        const dndResult = await client.apiCall('dnd.info', { user: userId }) as {
          ok: boolean;
          dnd_enabled: boolean;
          next_dnd_start_ts: number;
          next_dnd_end_ts: number;
          snooze_enabled?: boolean;
          snooze_endtime?: number;
        };

        if (dndResult.ok) {
          const now = Math.floor(Date.now() / 1000);
          // User is in DND if snooze is active or current time is within DND window
          isDnd = (dndResult.snooze_enabled === true && (dndResult.snooze_endtime ?? 0) > now) ||
                  (dndResult.dnd_enabled && dndResult.next_dnd_start_ts <= now && dndResult.next_dnd_end_ts > now);

          dndCache.set(userId, {
            dndEnabled: isDnd,
            nextEnd: dndResult.next_dnd_end_ts,
            cachedAt: Date.now(),
          });
        }
      }

      if (!isDnd) return;

      // Send encouragement in thread
      const messages = [
        'お休み時間なのに作業お疲れさまわん！ :zzz: 無理しないでね！',
        '遅くまでお疲れさまわん！ :dog: 少し休憩も大事だわん！',
        'DND時間に頑張ってるんだね！ :star: えらいけど、体も大事にしてわん！',
        'むぎぼーが見守ってるわん！ :eyes: お仕事頑張って、でも無理しないでわん！',
      ];
      const randomMsg = messages[Math.floor(Math.random() * messages.length)]!;

      await client.chat.postMessage({
        channel,
        thread_ts: ts,
        text: randomMsg,
      });

      lastEncouraged.set(userId, Date.now());
      logger.info({ userId, channel }, 'DND ねぎらいメッセージ送信');
    } catch (err) {
      // Don't log every failure - this runs on every message
      logger.debug({ err }, 'DND monitor error');
    }
  });

  // Cleanup stale cache entries periodically (every 30 minutes)
  setInterval(() => {
    const now = Date.now();
    for (const [key, value] of dndCache) {
      if (now - value.cachedAt > DND_CACHE_TTL * 2) {
        dndCache.delete(key);
      }
    }
    for (const [key, value] of lastEncouraged) {
      if (now - value > COOLDOWN_MS * 2) {
        lastEncouraged.delete(key);
      }
    }
  }, 30 * 60 * 1000);

  logger.info('DND monitor registered');
}
