import type { WebClient } from '@slack/web-api';

export async function handlePinCommand(
  args: string[],
  client: WebClient,
  channelId: string,
): Promise<string> {
  const action = args[0]?.toLowerCase() ?? 'help';

  switch (action) {
    case 'list':
      return handleList(client, channelId);
    case 'add':
      return handleAdd(args.slice(1), client, channelId);
    case 'remove':
    case 'unpin':
      return handleRemove(args.slice(1), client, channelId);
    case 'help':
    default:
      return getPinHelp();
  }
}

async function handleList(client: WebClient, channelId: string): Promise<string> {
  const result = await client.pins.list({ channel: channelId });
  const items = result.items ?? [];
  if (items.length === 0) {
    return 'ピン留めされたアイテムはないわん';
  }
  const lines = ['*:pushpin: ピン留め一覧わん！*', ''];
  for (const item of items) {
    const msg = (item as any).message;
    if (msg) {
      const text = (msg.text as string)?.slice(0, 80) ?? '(テキストなし)';
      const ts = msg.ts as string;
      lines.push(`:pushpin: ${text}${msg.text?.length > 80 ? '...' : ''} (ts: \`${ts}\`)`);
    }
  }
  return lines.join('\n');
}

async function handleAdd(args: string[], client: WebClient, channelId: string): Promise<string> {
  const timestamp = args[0];
  if (!timestamp) {
    return '使い方: `/mugiclaw pin add <メッセージのtimestamp>` わん\nメッセージのリンクからtimestampを取得してわん';
  }
  await client.pins.add({ channel: channelId, timestamp });
  return 'メッセージをピン留めしたわん！ :pushpin:';
}

async function handleRemove(args: string[], client: WebClient, channelId: string): Promise<string> {
  const timestamp = args[0];
  if (!timestamp) {
    return '使い方: `/mugiclaw pin remove <メッセージのtimestamp>` わん';
  }
  await client.pins.remove({ channel: channelId, timestamp });
  return 'ピン留めを解除したわん！';
}

function getPinHelp(): string {
  return `*:pushpin: ピンコマンドわん！*

\`/mugiclaw pin list\` - ピン留め一覧
\`/mugiclaw pin add <timestamp>\` - メッセージをピン留め
\`/mugiclaw pin remove <timestamp>\` - ピン留め解除`;
}
