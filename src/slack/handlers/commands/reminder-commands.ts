import type { WebClient } from '@slack/web-api';

export async function handleReminderCommand(
  args: string[],
  client: WebClient,
  userId: string,
): Promise<string> {
  const action = args[0]?.toLowerCase() ?? 'help';

  switch (action) {
    case 'list':
      return handleList(client);
    case 'add':
      return handleAdd(args.slice(1), client, userId);
    case 'delete':
    case 'remove':
      return handleDelete(args.slice(1), client);
    case 'help':
    default:
      return getReminderHelp();
  }
}

async function handleList(client: WebClient): Promise<string> {
  const result = await client.apiCall('reminders.list') as { ok: boolean; reminders?: Array<{ id: string; text: string; time: number; complete_ts: number; user: string }> };
  const reminders = result.reminders ?? [];
  if (reminders.length === 0) {
    return 'リマインダーはまだないわん';
  }
  const lines = ['*:bell: リマインダー一覧わん！*', ''];
  for (const r of reminders) {
    const date = new Date(r.time * 1000).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' });
    const status = r.complete_ts > 0 ? '✅' : '⏰';
    lines.push(`${status} ${r.text} — ${date} (ID: \`${r.id}\`)`);
  }
  return lines.join('\n');
}

async function handleAdd(args: string[], client: WebClient, userId: string): Promise<string> {
  // Expected: <time> <text>
  // e.g., "in 30 minutes buy milk" or "at 15:00 meeting"
  const text = args.join(' ');
  if (!text) {
    return '使い方: `/mugiclaw reminder add <時間> <内容>` わん\n例: `/mugiclaw reminder add in 30 minutes 会議の準備`';
  }

  // Try to parse time from the beginning
  // Slack's reminders.add accepts natural language time in the `time` field
  // Try separator approach: <time> -- <text>
  // Better approach: let user specify time and text separated by --
  const separatorIdx = args.indexOf('--');
  if (separatorIdx > 0) {
    const timeStr = args.slice(0, separatorIdx).join(' ');
    const reminderText = args.slice(separatorIdx + 1).join(' ');
    if (timeStr && reminderText) {
      const addResult = await client.apiCall('reminders.add', {
        text: reminderText,
        time: timeStr,
        user: userId,
      }) as { ok: boolean; reminder?: { id: string }; error?: string };
      if (addResult.ok) {
        return `リマインダーを追加したわん！ :bell:`;
      }
      return `リマインダーの追加に失敗したわん: ${addResult.error ?? '不明なエラー'}`;
    }
  }

  // Fallback: treat whole text as reminder text, use Unix timestamp
  const timeMatch = text.match(/^(\d+)\s*(?:分|min)/);
  if (timeMatch) {
    const minutes = parseInt(timeMatch[1]!, 10);
    const unixTime = Math.floor(Date.now() / 1000) + minutes * 60;
    const reminderText = text.replace(timeMatch[0], '').trim();
    const addResult = await client.apiCall('reminders.add', {
      text: reminderText || text,
      time: unixTime,
      user: userId,
    }) as { ok: boolean; error?: string };
    if (addResult.ok) {
      return `${minutes}分後のリマインダーを追加したわん！ :bell:`;
    }
    return `リマインダーの追加に失敗したわん: ${addResult.error ?? '不明なエラー'}`;
  }

  return '使い方: `/mugiclaw reminder add <時間> -- <内容>` わん\n例: `/mugiclaw reminder add 30分 -- 会議の準備`\n例: `/mugiclaw reminder add in 2 hours -- レポート提出`';
}

async function handleDelete(args: string[], client: WebClient): Promise<string> {
  const reminderId = args[0];
  if (!reminderId) {
    return '使い方: `/mugiclaw reminder delete <リマインダーID>` わん';
  }
  const result = await client.apiCall('reminders.delete', {
    reminder: reminderId,
  }) as { ok: boolean; error?: string };
  if (result.ok) {
    return 'リマインダーを削除したわん！';
  }
  return `リマインダーの削除に失敗したわん: ${result.error ?? '不明なエラー'}`;
}

function getReminderHelp(): string {
  return `*:bell: リマインダーコマンドわん！*

\`/mugiclaw reminder list\` - リマインダー一覧
\`/mugiclaw reminder add <時間> -- <内容>\` - リマインダー追加
\`/mugiclaw reminder delete <ID>\` - リマインダー削除

_例: \`/mugiclaw reminder add 30分 -- 会議の準備\`_`;
}
