import type { WebClient } from '@slack/web-api';

export async function handleMetadataCommand(
  args: string[],
  client: WebClient,
  channelId: string,
): Promise<string> {
  const action = args[0]?.toLowerCase() ?? 'help';

  switch (action) {
    case 'read':
      return handleRead(args.slice(1), client, channelId);
    case 'help':
    default:
      return getMetadataHelp();
  }
}

async function handleRead(args: string[], client: WebClient, channelId: string): Promise<string> {
  const timestamp = args[0];
  const channel = args[1] ? parseChannelId(args[1]) : channelId;
  if (!timestamp) {
    return '使い方: `/mugiclaw metadata read <timestamp> [#channel]` わん';
  }

  try {
    const result = await client.apiCall('conversations.history', {
      channel,
      latest: timestamp,
      inclusive: true,
      limit: 1,
    }) as { ok: boolean; messages?: Array<{ metadata?: { event_type: string; event_payload: Record<string, unknown> } }>; error?: string };

    if (!result.ok || !result.messages?.length) {
      return 'メッセージが見つからないわん';
    }

    const msg = result.messages[0]!;
    if (!msg.metadata) {
      return 'このメッセージにメタデータは付いていないわん';
    }

    const lines = ['*:label: メッセージメタデータわん！*', ''];
    lines.push(`イベントタイプ: \`${msg.metadata.event_type}\``);
    lines.push(`ペイロード:\n\`\`\`${JSON.stringify(msg.metadata.event_payload, null, 2)}\`\`\``);
    return lines.join('\n');
  } catch (err) {
    return `メタデータの取得に失敗したわん: ${(err as Error).message}`;
  }
}

function parseChannelId(input: string): string {
  const match = input.match(/<#([A-Z0-9]+)\|?[^>]*>/);
  return match ? match[1]! : input;
}

function getMetadataHelp(): string {
  return `*:label: メタデータコマンドわん！*

\`/mugiclaw metadata read <timestamp> [#channel]\` - メッセージメタデータ読み取り`;
}
