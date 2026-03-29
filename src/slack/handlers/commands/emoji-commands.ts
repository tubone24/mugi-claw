import type { WebClient } from '@slack/web-api';

export async function handleEmojiCommand(
  args: string[],
  client: WebClient,
): Promise<string> {
  const action = args[0]?.toLowerCase() ?? 'help';

  switch (action) {
    case 'list':
      return handleList(client);
    case 'search':
      return handleSearch(args.slice(1), client);
    case 'help':
    default:
      return getEmojiHelp();
  }
}

async function handleList(client: WebClient): Promise<string> {
  const result = await client.apiCall('emoji.list') as { ok: boolean; emoji?: Record<string, string> };
  const emoji = result.emoji ?? {};
  const names = Object.keys(emoji);
  if (names.length === 0) {
    return 'カスタム絵文字はまだないわん';
  }
  const total = names.length;
  const sample = names.slice(0, 30);
  const lines = [`*:art: カスタム絵文字一覧わん！* (全${total}個)`, ''];
  lines.push(sample.map(n => `:${n}:`).join(' '));
  if (total > 30) {
    lines.push(`\n_...他${total - 30}個。\`/mugiclaw emoji search <キーワード>\` で検索してわん_`);
  }
  return lines.join('\n');
}

async function handleSearch(args: string[], client: WebClient): Promise<string> {
  const query = args.join(' ').toLowerCase();
  if (!query) {
    return '使い方: `/mugiclaw emoji search <キーワード>` わん';
  }
  const result = await client.apiCall('emoji.list') as { ok: boolean; emoji?: Record<string, string> };
  const emoji = result.emoji ?? {};
  const matches = Object.keys(emoji).filter(name => name.includes(query));
  if (matches.length === 0) {
    return `「${query}」に一致するカスタム絵文字は見つからなかったわん`;
  }
  const sample = matches.slice(0, 30);
  const lines = [`*:mag: 「${query}」の検索結果わん！* (${matches.length}件)`, ''];
  lines.push(sample.map(n => `:${n}: \`${n}\``).join('\n'));
  if (matches.length > 30) {
    lines.push(`\n_...他${matches.length - 30}件_`);
  }
  return lines.join('\n');
}

function getEmojiHelp(): string {
  return `*:art: 絵文字コマンドわん！*

\`/mugiclaw emoji list\` - カスタム絵文字一覧
\`/mugiclaw emoji search <キーワード>\` - 絵文字検索`;
}
