import type { WebClient } from '@slack/web-api';

export async function handleSlackListCommand(
  args: string[],
  client: WebClient,
): Promise<string> {
  const action = args[0]?.toLowerCase() ?? 'help';

  switch (action) {
    case 'create':
      return handleCreate(args.slice(1), client);
    case 'help':
    default:
      return getSlackListHelp();
  }
}

async function handleCreate(args: string[], client: WebClient): Promise<string> {
  const title = args.join(' ');
  if (!title) {
    return '使い方: `/mugiclaw slack-list create <タイトル>` わん';
  }
  try {
    const result = await client.apiCall('slackLists.create', {
      name: title,
    }) as { ok: boolean; list_id?: string; error?: string };
    if (result.ok && result.list_id) {
      return `Slackリスト「${title}」を作成したわん！ (ID: ${result.list_id}) :clipboard:`;
    }
    return `リストの作成に失敗したわん: ${result.error ?? '不明なエラー'}`;
  } catch (err) {
    return `リストの作成に失敗したわん: ${(err as Error).message}`;
  }
}

function getSlackListHelp(): string {
  return `*:clipboard: Slackリストコマンドわん！*

\`/mugiclaw slack-list create <タイトル>\` - Slackネイティブリスト作成

_Slack Lists APIは現在限定的な機能のみ利用可能わん_`;
}
