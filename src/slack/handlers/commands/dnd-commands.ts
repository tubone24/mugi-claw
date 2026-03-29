import type { WebClient } from '@slack/web-api';

export async function handleDndCommand(
  args: string[],
  client: WebClient,
  userId: string,
): Promise<string> {
  const action = args[0]?.toLowerCase() ?? 'help';

  switch (action) {
    case 'check':
      return handleCheck(args.slice(1), client, userId);
    case 'team':
      return handleTeamInfo(client);
    case 'help':
    default:
      return getDndHelp();
  }
}

async function handleCheck(args: string[], client: WebClient, userId: string): Promise<string> {
  // Parse user mention: <@U12345> or raw user ID
  let targetUser = args[0];
  if (!targetUser) {
    targetUser = userId;
  } else {
    const mentionMatch = targetUser.match(/<@([A-Z0-9]+)>/);
    if (mentionMatch) {
      targetUser = mentionMatch[1]!;
    }
  }

  const result = await client.apiCall('dnd.info', { user: targetUser }) as {
    ok: boolean;
    dnd_enabled: boolean;
    next_dnd_start_ts: number;
    next_dnd_end_ts: number;
    snooze_enabled?: boolean;
    snooze_endtime?: number;
    error?: string;
  };

  if (!result.ok) {
    return `DND情報の取得に失敗したわん: ${result.error ?? '不明なエラー'}`;
  }

  const now = Math.floor(Date.now() / 1000);
  const isCurrentlyInDnd =
    (result.snooze_enabled === true && (result.snooze_endtime ?? 0) > now) ||
    (result.dnd_enabled && result.next_dnd_start_ts <= now && result.next_dnd_end_ts > now);

  const lines = [`*:zzz: <@${targetUser}> のDNDステータスわん*`, ''];
  lines.push(`現在のステータス: ${isCurrentlyInDnd ? ':no_bell: DND中' : ':bell: アクティブ（DNDではない）'}`);
  lines.push(`DNDスケジュール: ${result.dnd_enabled ? '設定あり' : '設定なし'}`);

  if (result.dnd_enabled) {
    const start = new Date(result.next_dnd_start_ts * 1000).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' });
    const end = new Date(result.next_dnd_end_ts * 1000).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' });
    lines.push(`次のDND: ${start} 〜 ${end}`);
  }

  if (result.snooze_enabled) {
    const snoozeEnd = new Date((result.snooze_endtime ?? 0) * 1000).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' });
    lines.push(`:zzz: スヌーズ中（${snoozeEnd}まで）`);
  }

  return lines.join('\n');
}

async function handleTeamInfo(_client: WebClient): Promise<string> {
  // Note: dnd.teamInfo requires user IDs parameter in practice
  // For now, just show help
  return 'チームのDND情報を取得するには、`/mugiclaw dnd check <@user>` で個別に確認してわん';
}

function getDndHelp(): string {
  return `*:zzz: DNDコマンドわん！*

\`/mugiclaw dnd check\` - 自分のDNDステータス確認
\`/mugiclaw dnd check <@user>\` - 指定ユーザーのDNDステータス確認`;
}
