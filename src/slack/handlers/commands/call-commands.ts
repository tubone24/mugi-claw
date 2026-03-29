import type { WebClient } from '@slack/web-api';
import { generateMeetUrl, MeetUrlError } from '../../../browser/meet-url-generator.js';

export async function handleCallCommand(
  args: string[],
  client: WebClient,
  userId: string,
): Promise<string> {
  const action = args[0]?.toLowerCase() ?? 'help';

  switch (action) {
    case 'create':
      return handleCreate(args.slice(1), client, userId);
    case 'end':
      return handleEnd(args.slice(1), client);
    case 'info':
      return handleInfo(args.slice(1), client);
    case 'help':
    default:
      return getCallHelp();
  }
}

async function handleCreate(args: string[], client: WebClient, userId: string): Promise<string> {
  const title = args.join(' ') || 'むぎぼーの通話';

  // Google Meet URL を生成
  let meetUrl: string;
  try {
    meetUrl = await generateMeetUrl();
  } catch (err) {
    if (err instanceof MeetUrlError) {
      return `Meet URL の生成に失敗したわん: ${err.message} (${err.code})`;
    }
    return `Meet URL の生成に失敗したわん: ${(err as Error).message}`;
  }

  const result = await client.apiCall('calls.add', {
    external_unique_id: `mugiclaw-${Date.now()}`,
    join_url: meetUrl,
    title,
    created_by: userId,
    desktop_app_join_url: meetUrl,
  }) as { ok: boolean; call?: { id: string; title: string; join_url: string }; error?: string };

  if (result.ok && result.call) {
    return `通話「${result.call.title}」を作成したわん！ :telephone_receiver:\nCall ID: \`${result.call.id}\`\n:video_camera: Google Meet: ${result.call.join_url}`;
  }
  return `通話の作成に失敗したわん: ${result.error ?? '不明なエラー'}`;
}

async function handleEnd(args: string[], client: WebClient): Promise<string> {
  const callId = args[0];
  if (!callId) {
    return '使い方: `/mugiclaw call end <Call ID>` わん';
  }
  const result = await client.apiCall('calls.end', { id: callId }) as { ok: boolean; error?: string };
  if (result.ok) {
    return '通話を終了したわん！';
  }
  return `通話の終了に失敗したわん: ${result.error ?? '不明なエラー'}`;
}

async function handleInfo(args: string[], client: WebClient): Promise<string> {
  const callId = args[0];
  if (!callId) {
    return '使い方: `/mugiclaw call info <Call ID>` わん';
  }
  const result = await client.apiCall('calls.info', { id: callId }) as {
    ok: boolean;
    call?: { id: string; title: string; date_start: number; date_end?: number; participants?: Array<{ slack_id: string }> };
    error?: string;
  };
  if (!result.ok || !result.call) {
    return `通話情報の取得に失敗したわん: ${result.error ?? '不明なエラー'}`;
  }
  const c = result.call;
  const start = new Date(c.date_start * 1000).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' });
  const lines = [`*:telephone_receiver: 通話情報わん！*`, ''];
  lines.push(`タイトル: ${c.title}`);
  lines.push(`開始: ${start}`);
  if (c.date_end) {
    const end = new Date(c.date_end * 1000).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' });
    lines.push(`終了: ${end}`);
  }
  if (c.participants) {
    lines.push(`参加者: ${c.participants.map(p => `<@${p.slack_id}>`).join(', ')}`);
  }
  return lines.join('\n');
}

function getCallHelp(): string {
  return `*:telephone_receiver: 通話コマンドわん！*

\`/mugiclaw call create [タイトル]\` - 通話作成
\`/mugiclaw call end <Call ID>\` - 通話終了
\`/mugiclaw call info <Call ID>\` - 通話情報`;
}
