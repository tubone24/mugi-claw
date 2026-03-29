import type { WebClient } from '@slack/web-api';
import type { IncidentStore } from '../../../incident/incident-store.js';

export async function handleIncidentCommand(
  args: string[],
  client: WebClient,
  channelId: string,
  userId: string,
  incidentStore: IncidentStore,
): Promise<string> {
  const action = args[0]?.toLowerCase() ?? 'help';

  switch (action) {
    case 'create':
      return handleCreate(args.slice(1), client, channelId, userId, incidentStore);
    case 'status':
      return handleStatus(args.slice(1), userId, incidentStore);
    case 'note':
      return handleNote(args.slice(1), userId, incidentStore);
    case 'resolve':
      return handleResolve(args.slice(1), client, userId, incidentStore);
    case 'list':
      return handleList(incidentStore);
    case 'help':
    default:
      return getIncidentHelp();
  }
}

async function handleCreate(
  args: string[],
  client: WebClient,
  channelId: string,
  userId: string,
  store: IncidentStore,
): Promise<string> {
  // Expected: <severity> <title>
  const severity = args[0]?.toLowerCase() as 'critical' | 'high' | 'medium' | 'low' | undefined;
  if (!severity || !['critical', 'high', 'medium', 'low'].includes(severity)) {
    return '使い方: `/mugiclaw incident create <critical|high|medium|low> <タイトル>` わん';
  }
  const title = args.slice(1).join(' ');
  if (!title) {
    return '使い方: `/mugiclaw incident create <severity> <タイトル>` わん';
  }

  // Create incident channel
  const channelName = `incident-${Date.now().toString(36)}`;
  let incidentChannelId: string | undefined;
  try {
    const chResult = await client.conversations.create({ name: channelName });
    incidentChannelId = chResult.channel?.id;
  } catch {
    // Channel creation failed - continue without dedicated channel
  }

  const incident = store.create({
    title,
    severity,
    channelId,
    incidentChannelId,
    createdBy: userId,
  });

  store.addTimelineEntry({
    incidentId: incident.id,
    entryType: 'status_change',
    content: `インシデント作成: ${title} (severity: ${severity})`,
    createdBy: userId,
  });

  // Post to incident channel if created
  if (incidentChannelId) {
    const severityEmoji = severity === 'critical' ? ':rotating_light:' : severity === 'high' ? ':warning:' : ':information_source:';
    await client.chat.postMessage({
      channel: incidentChannelId,
      text: `${severityEmoji} *インシデント: ${title}*\nSeverity: ${severity}\nID: \`${incident.id}\`\nCreated by: <@${userId}>`,
    });
  }

  const chInfo = incidentChannelId ? `\nインシデントチャンネル: <#${incidentChannelId}>` : '';
  return `インシデント「${title}」を作成したわん！ :rotating_light: (ID: \`${incident.id}\`)${chInfo}`;
}

function handleStatus(args: string[], userId: string, store: IncidentStore): string {
  const incidentId = args[0];
  const newStatus = args[1]?.toLowerCase() as 'investigating' | 'mitigated' | 'resolved' | undefined;
  if (!incidentId || !newStatus || !['investigating', 'mitigated', 'resolved'].includes(newStatus)) {
    return '使い方: `/mugiclaw incident status <ID> <investigating|mitigated|resolved>` わん';
  }

  const incident = store.get(incidentId);
  if (!incident) {
    return 'インシデントが見つからないわん';
  }

  store.update(incidentId, {
    status: newStatus,
    ...(newStatus === 'resolved' ? { resolvedAt: new Date().toISOString() } : {}),
  });

  store.addTimelineEntry({
    incidentId,
    entryType: 'status_change',
    content: `ステータス変更: ${incident.status} → ${newStatus}`,
    createdBy: userId,
  });

  return `インシデント「${incident.title}」のステータスを「${newStatus}」に更新したわん`;
}

function handleNote(args: string[], userId: string, store: IncidentStore): string {
  const incidentId = args[0];
  const note = args.slice(1).join(' ');
  if (!incidentId || !note) {
    return '使い方: `/mugiclaw incident note <ID> <メモ>` わん';
  }

  const incident = store.get(incidentId);
  if (!incident) {
    return 'インシデントが見つからないわん';
  }

  store.addTimelineEntry({
    incidentId,
    entryType: 'note',
    content: note,
    createdBy: userId,
  });

  return 'インシデントにメモを追加したわん！ :memo:';
}

async function handleResolve(args: string[], client: WebClient, userId: string, store: IncidentStore): Promise<string> {
  const incidentId = args[0];
  if (!incidentId) {
    return '使い方: `/mugiclaw incident resolve <ID>` わん';
  }

  const incident = store.get(incidentId);
  if (!incident) {
    return 'インシデントが見つからないわん';
  }

  store.update(incidentId, { status: 'resolved', resolvedAt: new Date().toISOString() });
  store.addTimelineEntry({
    incidentId,
    entryType: 'status_change',
    content: 'インシデント解決',
    createdBy: userId,
  });

  // Post resolution to incident channel
  if (incident.incidentChannelId) {
    const timeline = store.getTimeline(incidentId);
    const timelineText = timeline.map(t => {
      const time = new Date(t.createdAt).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' });
      return `- [${time}] ${t.content}`;
    }).join('\n');

    await client.chat.postMessage({
      channel: incident.incidentChannelId,
      text: `:white_check_mark: *インシデント「${incident.title}」が解決されたわん！*\n\n*タイムライン:*\n${timelineText}`,
    });
  }

  return `インシデント「${incident.title}」を解決したわん！ :white_check_mark:`;
}

function handleList(store: IncidentStore): string {
  const incidents = store.getOpen();
  if (incidents.length === 0) {
    return 'オープンなインシデントはないわん :tada:';
  }
  const lines = ['*:rotating_light: オープンインシデント一覧わん！*', ''];
  for (const i of incidents) {
    const severityEmoji = i.severity === 'critical' ? ':rotating_light:' : i.severity === 'high' ? ':warning:' : ':information_source:';
    const chLink = i.incidentChannelId ? ` | <#${i.incidentChannelId}>` : '';
    lines.push(`${severityEmoji} *${i.title}* — ${i.status} [${i.severity}] (ID: \`${i.id}\`)${chLink}`);
  }
  return lines.join('\n');
}

function getIncidentHelp(): string {
  return `*:rotating_light: インシデントコマンドわん！*

\`/mugiclaw incident create <severity> <タイトル>\` - インシデント作成
\`/mugiclaw incident status <ID> <investigating|mitigated|resolved>\` - ステータス更新
\`/mugiclaw incident note <ID> <メモ>\` - メモ追加
\`/mugiclaw incident resolve <ID>\` - インシデント解決
\`/mugiclaw incident list\` - オープンインシデント一覧

_severity: critical, high, medium, low_`;
}
