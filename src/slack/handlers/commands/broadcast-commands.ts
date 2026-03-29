import type { WebClient } from '@slack/web-api';
import type { BroadcastStore } from '../../../broadcast/broadcast-store.js';

export async function handleBroadcastCommand(
  args: string[],
  client: WebClient,
  userId: string,
  broadcastStore: BroadcastStore,
): Promise<string> {
  const action = args[0]?.toLowerCase() ?? 'help';

  switch (action) {
    case 'send':
      return handleSend(args.slice(1), client, broadcastStore);
    case 'group':
      return handleGroup(args.slice(1), userId, broadcastStore);
    case 'list':
      return handleListGroups(broadcastStore);
    case 'help':
    default:
      return getBroadcastHelp();
  }
}

async function handleSend(args: string[], client: WebClient, store: BroadcastStore): Promise<string> {
  // Expected: <group_name> -- <message>
  const separatorIdx = args.indexOf('--');
  if (separatorIdx <= 0) {
    return '使い方: `/mugiclaw broadcast send <グループ名> -- <メッセージ>` わん';
  }
  const groupName = args.slice(0, separatorIdx).join(' ');
  const message = args.slice(separatorIdx + 1).join(' ');
  if (!groupName || !message) {
    return '使い方: `/mugiclaw broadcast send <グループ名> -- <メッセージ>` わん';
  }

  const group = store.getGroupByName(groupName);
  if (!group) {
    return `グループ「${groupName}」が見つからないわん`;
  }

  const channels = store.getChannels(group.id);
  if (channels.length === 0) {
    return `グループ「${groupName}」にチャンネルが登録されていないわん`;
  }

  let sent = 0;
  let failed = 0;
  for (const channelId of channels) {
    try {
      await client.chat.postMessage({ channel: channelId, text: message });
      sent++;
    } catch {
      failed++;
    }
  }

  return `${sent}チャンネルにブロードキャストしたわん！${failed > 0 ? ` (${failed}チャンネル失敗)` : ''} :mega:`;
}

function handleGroup(args: string[], userId: string, store: BroadcastStore): string {
  const subAction = args[0]?.toLowerCase();
  switch (subAction) {
    case 'create': {
      const name = args.slice(1).join(' ');
      if (!name) return '使い方: `/mugiclaw broadcast group create <グループ名>` わん';
      if (store.getGroupByName(name)) return `グループ「${name}」は既に存在するわん`;
      store.createGroup({ name, createdBy: userId });
      return `ブロードキャストグループ「${name}」を作成したわん！ :mega:`;
    }
    case 'delete': {
      const name = args.slice(1).join(' ');
      if (!name) return '使い方: `/mugiclaw broadcast group delete <グループ名>` わん';
      const group = store.getGroupByName(name);
      if (!group) return `グループ「${name}」が見つからないわん`;
      store.deleteGroup(group.id);
      return `グループ「${name}」を削除したわん`;
    }
    case 'add': {
      // add <group> <#channel>
      const groupName = args[1];
      const channelRaw = args[2];
      if (!groupName || !channelRaw) return '使い方: `/mugiclaw broadcast group add <グループ名> <#チャンネル>` わん';
      const group = store.getGroupByName(groupName);
      if (!group) return `グループ「${groupName}」が見つからないわん`;
      const channelMatch = channelRaw.match(/<#([A-Z0-9]+)\|?[^>]*>/);
      const channelId = channelMatch ? channelMatch[1]! : channelRaw;
      store.addChannel(group.id, channelId);
      return `グループ「${groupName}」にチャンネルを追加したわん！`;
    }
    case 'remove': {
      const groupName = args[1];
      const channelRaw = args[2];
      if (!groupName || !channelRaw) return '使い方: `/mugiclaw broadcast group remove <グループ名> <#チャンネル>` わん';
      const group = store.getGroupByName(groupName);
      if (!group) return `グループ「${groupName}」が見つからないわん`;
      const channelMatch = channelRaw.match(/<#([A-Z0-9]+)\|?[^>]*>/);
      const channelId = channelMatch ? channelMatch[1]! : channelRaw;
      store.removeChannel(group.id, channelId);
      return `グループ「${groupName}」からチャンネルを削除したわん`;
    }
    default:
      return '使い方: `/mugiclaw broadcast group create|delete|add|remove ...` わん';
  }
}

function handleListGroups(store: BroadcastStore): string {
  const groups = store.getAllGroups();
  if (groups.length === 0) {
    return 'ブロードキャストグループはまだないわん';
  }
  const lines = ['*:mega: ブロードキャストグループ一覧わん！*', ''];
  for (const g of groups) {
    const channels = store.getChannels(g.id);
    lines.push(`:mega: *${g.name}* — ${channels.length}チャンネル`);
  }
  return lines.join('\n');
}

function getBroadcastHelp(): string {
  return `*:mega: ブロードキャストコマンドわん！*

*送信*
\`/mugiclaw broadcast send <グループ名> -- <メッセージ>\` - 一斉送信

*グループ管理*
\`/mugiclaw broadcast list\` - グループ一覧
\`/mugiclaw broadcast group create <名前>\` - グループ作成
\`/mugiclaw broadcast group delete <名前>\` - グループ削除
\`/mugiclaw broadcast group add <名前> <#ch>\` - チャンネル追加
\`/mugiclaw broadcast group remove <名前> <#ch>\` - チャンネル削除`;
}
