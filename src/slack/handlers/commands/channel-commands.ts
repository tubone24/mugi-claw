import type { WebClient } from '@slack/web-api';

export async function handleChannelCommand(
  args: string[],
  client: WebClient,
  _userId: string,
): Promise<string> {
  const action = args[0]?.toLowerCase() ?? 'help';

  switch (action) {
    case 'create':
      return handleCreate(args.slice(1), client);
    case 'archive':
      return handleArchive(args.slice(1), client);
    case 'unarchive':
      return handleUnarchive(args.slice(1), client);
    case 'rename':
      return handleRename(args.slice(1), client);
    case 'topic':
      return handleTopic(args.slice(1), client);
    case 'purpose':
      return handlePurpose(args.slice(1), client);
    case 'invite':
      return handleInvite(args.slice(1), client);
    case 'kick':
      return handleKick(args.slice(1), client);
    case 'help':
    default:
      return getChannelHelp();
  }
}

async function handleCreate(args: string[], client: WebClient): Promise<string> {
  const isPrivateIdx = args.indexOf('--private');
  const isPrivate = isPrivateIdx >= 0;
  const nameArgs = isPrivate ? [...args.slice(0, isPrivateIdx), ...args.slice(isPrivateIdx + 1)] : args;
  const name = nameArgs.join('-').toLowerCase().replace(/[^a-z0-9-_]/g, '');
  if (!name) {
    return '使い方: `/mugiclaw channel create <チャンネル名> [--private]` わん';
  }
  const result = await client.conversations.create({ name, is_private: isPrivate });
  if (result.ok && result.channel) {
    return `チャンネル <#${result.channel.id}> を作成したわん！ :tada:`;
  }
  return 'チャンネルの作成に失敗したわん';
}

async function handleArchive(args: string[], client: WebClient): Promise<string> {
  const channelId = parseChannelId(args[0]);
  if (!channelId) {
    return '使い方: `/mugiclaw channel archive <#チャンネル>` わん';
  }
  await client.conversations.archive({ channel: channelId });
  return 'チャンネルをアーカイブしたわん！';
}

async function handleUnarchive(args: string[], client: WebClient): Promise<string> {
  const channelId = parseChannelId(args[0]);
  if (!channelId) {
    return '使い方: `/mugiclaw channel unarchive <#チャンネル>` わん';
  }
  await client.conversations.unarchive({ channel: channelId });
  return 'チャンネルをアーカイブ解除したわん！';
}

async function handleRename(args: string[], client: WebClient): Promise<string> {
  const channelId = parseChannelId(args[0]);
  const newName = args.slice(1).join('-').toLowerCase().replace(/[^a-z0-9-_]/g, '');
  if (!channelId || !newName) {
    return '使い方: `/mugiclaw channel rename <#チャンネル> <新しい名前>` わん';
  }
  await client.conversations.rename({ channel: channelId, name: newName });
  return `チャンネルを「${newName}」にリネームしたわん！`;
}

async function handleTopic(args: string[], client: WebClient): Promise<string> {
  const channelId = parseChannelId(args[0]);
  const topic = args.slice(1).join(' ');
  if (!channelId || !topic) {
    return '使い方: `/mugiclaw channel topic <#チャンネル> <トピック>` わん';
  }
  await client.conversations.setTopic({ channel: channelId, topic });
  return 'チャンネルトピックを更新したわん！';
}

async function handlePurpose(args: string[], client: WebClient): Promise<string> {
  const channelId = parseChannelId(args[0]);
  const purpose = args.slice(1).join(' ');
  if (!channelId || !purpose) {
    return '使い方: `/mugiclaw channel purpose <#チャンネル> <目的>` わん';
  }
  await client.conversations.setPurpose({ channel: channelId, purpose });
  return 'チャンネルの目的を更新したわん！';
}

async function handleInvite(args: string[], client: WebClient): Promise<string> {
  const channelId = parseChannelId(args[0]);
  const userIds = args.slice(1).map(u => {
    const match = u.match(/<@([A-Z0-9]+)>/);
    return match ? match[1]! : u;
  }).filter(Boolean);
  if (!channelId || userIds.length === 0) {
    return '使い方: `/mugiclaw channel invite <#チャンネル> <@user1> <@user2>` わん';
  }
  for (const uid of userIds) {
    await client.conversations.invite({ channel: channelId, users: uid });
  }
  return `${userIds.length}人をチャンネルに招待したわん！`;
}

async function handleKick(args: string[], client: WebClient): Promise<string> {
  const channelId = parseChannelId(args[0]);
  const userId = args[1] ? parseUserId(args[1]) : undefined;
  if (!channelId || !userId) {
    return '使い方: `/mugiclaw channel kick <#チャンネル> <@user>` わん';
  }
  await client.conversations.kick({ channel: channelId, user: userId });
  return 'ユーザーをチャンネルから退出させたわん';
}

function parseChannelId(input?: string): string | undefined {
  if (!input) return undefined;
  const match = input.match(/<#([A-Z0-9]+)\|?[^>]*>/);
  return match ? match[1] : input;
}

function parseUserId(input: string): string {
  const match = input.match(/<@([A-Z0-9]+)>/);
  return match ? match[1]! : input;
}

function getChannelHelp(): string {
  return `*:hash: チャンネルコマンドわん！*

\`/mugiclaw channel create <名前> [--private]\` - チャンネル作成
\`/mugiclaw channel archive <#ch>\` - アーカイブ
\`/mugiclaw channel unarchive <#ch>\` - アーカイブ解除
\`/mugiclaw channel rename <#ch> <新名前>\` - リネーム
\`/mugiclaw channel topic <#ch> <トピック>\` - トピック設定
\`/mugiclaw channel purpose <#ch> <目的>\` - 目的設定
\`/mugiclaw channel invite <#ch> <@user>\` - ユーザー招待
\`/mugiclaw channel kick <#ch> <@user>\` - ユーザー退出`;
}
