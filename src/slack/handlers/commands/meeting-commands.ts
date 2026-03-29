import type { WebClient } from '@slack/web-api';
import type { MeetingStore } from '../../../meeting/meeting-store.js';
import { generateMeetUrl, MeetUrlError } from '../../../browser/meet-url-generator.js';

export async function handleMeetingCommand(
  args: string[],
  client: WebClient,
  channelId: string,
  userId: string,
  meetingStore: MeetingStore,
): Promise<string> {
  const action = args[0]?.toLowerCase() ?? 'help';

  switch (action) {
    case 'create':
      return handleCreate(args.slice(1), channelId, userId, meetingStore);
    case 'start':
      return handleStart(args.slice(1), client, channelId, userId, meetingStore);
    case 'end':
      return handleEnd(args.slice(1), client, meetingStore);
    case 'list':
      return handleList(channelId, meetingStore);
    case 'agenda':
      return handleAgenda(args.slice(1), meetingStore);
    case 'help':
    default:
      return getMeetingHelp();
  }
}

function handleCreate(args: string[], channelId: string, userId: string, store: MeetingStore): string {
  // Expected: <title> [-- <agenda>]
  const separatorIdx = args.indexOf('--');
  let title: string;
  let agenda: string | undefined;

  if (separatorIdx > 0) {
    title = args.slice(0, separatorIdx).join(' ');
    agenda = args.slice(separatorIdx + 1).join(' ');
  } else {
    title = args.join(' ');
  }

  if (!title) {
    return '使い方: `/mugiclaw meeting create <タイトル> [-- <アジェンダ>]` わん';
  }

  const meeting = store.create({ title, channelId, agenda, createdBy: userId });
  return `会議「${meeting.title}」を作成したわん！ :calendar: (ID: \`${meeting.id}\`)${agenda ? '\nアジェンダも登録したわん！' : ''}`;
}

async function handleStart(args: string[], client: WebClient, channelId: string, userId: string, store: MeetingStore): Promise<string> {
  const meetingId = args[0];
  if (!meetingId) {
    return '使い方: `/mugiclaw meeting start <Meeting ID>` わん';
  }

  const meeting = store.get(meetingId);
  if (!meeting) {
    return '会議が見つからないわん';
  }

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

  // Create a call with Meet URL
  try {
    const callResult = await client.apiCall('calls.add', {
      external_unique_id: `meeting-${meetingId}`,
      join_url: meetUrl,
      title: meeting.title,
      created_by: userId,
      desktop_app_join_url: meetUrl,
    }) as { ok: boolean; call?: { id: string } };

    const callId = callResult.call?.id;
    store.update(meetingId, {
      status: 'active',
      callId: callId,
      startedAt: new Date().toISOString(),
    });

    // Pin agenda if exists
    const meetLine = `:video_camera: Google Meet: ${meetUrl}`;
    if (meeting.agenda) {
      const agendaMsg = await client.chat.postMessage({
        channel: channelId,
        text: `:calendar: *会議「${meeting.title}」が開始されたわん！*\n${meetLine}\n\n*アジェンダ:*\n${meeting.agenda}`,
      });
      if (agendaMsg.ts) {
        try {
          await client.pins.add({ channel: channelId, timestamp: agendaMsg.ts });
        } catch {
          // Pin failure is non-critical
        }
      }
    } else {
      await client.chat.postMessage({
        channel: channelId,
        text: `:calendar: *会議「${meeting.title}」が開始されたわん！*\n${meetLine}`,
      });
    }

    return `会議「${meeting.title}」を開始したわん！ :microphone:\n${meetLine}`;
  } catch (err) {
    return `会議の開始に失敗したわん: ${(err as Error).message}`;
  }
}

async function handleEnd(args: string[], client: WebClient, store: MeetingStore): Promise<string> {
  const meetingId = args[0];
  if (!meetingId) {
    return '使い方: `/mugiclaw meeting end <Meeting ID>` わん';
  }

  const meeting = store.get(meetingId);
  if (!meeting) {
    return '会議が見つからないわん';
  }

  // End the call if exists
  if (meeting.callId) {
    try {
      await client.apiCall('calls.end', { id: meeting.callId });
    } catch {
      // Call may already be ended
    }
  }

  store.update(meetingId, {
    status: 'ended',
    endedAt: new Date().toISOString(),
  });

  await client.chat.postMessage({
    channel: meeting.channelId,
    text: `:checkered_flag: *会議「${meeting.title}」が終了したわん！*`,
  });

  return `会議「${meeting.title}」を終了したわん！`;
}

function handleList(channelId: string, store: MeetingStore): string {
  const meetings = store.getByChannel(channelId);
  if (meetings.length === 0) {
    return 'このチャンネルの会議はまだないわん';
  }
  const lines = ['*:calendar: 会議一覧わん！*', ''];
  for (const m of meetings.slice(0, 10)) {
    const statusEmoji = m.status === 'active' ? ':red_circle:' : m.status === 'ended' ? ':white_check_mark:' : ':white_circle:';
    lines.push(`${statusEmoji} *${m.title}* — ${m.status} (ID: \`${m.id}\`)`);
  }
  return lines.join('\n');
}

function handleAgenda(args: string[], store: MeetingStore): string {
  const meetingId = args[0];
  const agenda = args.slice(1).join(' ');
  if (!meetingId || !agenda) {
    return '使い方: `/mugiclaw meeting agenda <Meeting ID> <アジェンダ>` わん';
  }
  const meeting = store.get(meetingId);
  if (!meeting) {
    return '会議が見つからないわん';
  }
  store.update(meetingId, { agenda });
  return 'アジェンダを更新したわん！ :memo:';
}

function getMeetingHelp(): string {
  return `*:calendar: 会議コマンドわん！*

\`/mugiclaw meeting create <タイトル> [-- <アジェンダ>]\` - 会議作成
\`/mugiclaw meeting start <ID>\` - 会議開始（Huddle作成＋アジェンダ投稿）
\`/mugiclaw meeting end <ID>\` - 会議終了
\`/mugiclaw meeting list\` - 会議一覧
\`/mugiclaw meeting agenda <ID> <テキスト>\` - アジェンダ設定`;
}
