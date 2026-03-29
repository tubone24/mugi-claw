import type { WebClient } from '@slack/web-api';

export async function handleSlackListCommand(
  args: string[],
  client: WebClient,
  userId: string,
  channelId: string,
): Promise<string> {
  const action = args[0]?.toLowerCase() ?? 'help';

  switch (action) {
    case 'create':
      return handleCreate(args.slice(1), client, userId, channelId);
    case 'help':
    default:
      return getSlackListHelp();
  }
}

async function handleCreate(args: string[], client: WebClient, userId: string, channelId: string): Promise<string> {
  const title = args.join(' ');
  if (!title) {
    return '使い方: `/mugiclaw slack-list create <タイトル>` わん';
  }
  try {
    const result = await client.apiCall('slackLists.create', {
      name: title,
    }) as { ok: boolean; list_id?: string; error?: string };

    if (!result.ok || !result.list_id) {
      return `リストの作成に失敗したわん: ${result.error ?? '不明なエラー'}`;
    }

    const listId = result.list_id;
    const shareResults: string[] = [];

    // 1. 作成者にオーナー権限を付与
    try {
      await client.apiCall('slackLists.access.set', {
        list_id: listId,
        user_ids: [userId],
        access_level: 'owner',
      });
      shareResults.push(':white_check_mark: あなたにオーナー権限を付与');
    } catch (err) {
      try {
        await client.apiCall('slackLists.access.set', {
          list_id: listId,
          user_ids: [userId],
          access_level: 'write',
        });
        shareResults.push(':white_check_mark: あなたに書き込み権限を付与');
      } catch {
        shareResults.push(`:warning: あなたへの権限付与に失敗: ${(err as Error).message}`);
      }
    }

    // 2. 実行チャンネルに書き込み権限を付与（チャンネルメンバー全員が見れる）
    try {
      await client.apiCall('slackLists.access.set', {
        list_id: listId,
        channel_ids: [channelId],
        access_level: 'write',
      });
      shareResults.push(`:white_check_mark: <#${channelId}> のメンバー全員に書き込み権限を付与`);
    } catch (err) {
      shareResults.push(`:warning: チャンネル共有に失敗: ${(err as Error).message}`);
    }

    // 3. チャンネルにリスト作成を通知
    try {
      await client.chat.postMessage({
        channel: channelId,
        text: `:clipboard: Slackリスト「${title}」を作成したわん！チャンネルメンバー全員が編集できるわん！`,
      });
    } catch {
      // 通知失敗は非致命的
    }

    return `Slackリスト「${title}」を作成したわん！ :clipboard:\nID: \`${listId}\`\n\n*共有状況:*\n${shareResults.join('\n')}`;
  } catch (err) {
    return `リストの作成に失敗したわん: ${(err as Error).message}`;
  }
}

function getSlackListHelp(): string {
  return `*:clipboard: Slackリストコマンドわん！*

\`/mugiclaw slack-list create <タイトル>\` - Slackネイティブリスト作成
_作成者にオーナー権限、実行チャンネルのメンバー全員に書き込み権限を自動付与するわん_

_Slack Lists APIは有料プラン限定の機能わん_`;
}
