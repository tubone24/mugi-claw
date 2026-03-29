import type { UnfurlStore } from '../../../unfurl/unfurl-store.js';

export function handleUnfurlCommand(
  args: string[],
  userId: string,
  unfurlStore: UnfurlStore,
): string {
  const action = args[0]?.toLowerCase() ?? 'help';

  switch (action) {
    case 'list':
      return handleList(unfurlStore);
    case 'add':
      return handleAdd(args.slice(1), userId, unfurlStore);
    case 'remove':
    case 'delete':
      return handleRemove(args.slice(1), unfurlStore);
    case 'help':
    default:
      return getUnfurlHelp();
  }
}

function handleList(store: UnfurlStore): string {
  const patterns = store.getAll();
  if (patterns.length === 0) {
    return 'Unfurlパターンはまだ登録されていないわん';
  }
  const lines = ['*:link: Unfurlパターン一覧わん！*', ''];
  for (const p of patterns) {
    const status = p.enabled ? '✅' : '⏸️';
    lines.push(`${status} \`${p.domain}\` — ${p.pattern} (ID: \`${p.id}\`)`);
  }
  return lines.join('\n');
}

function handleAdd(args: string[], userId: string, store: UnfurlStore): string {
  // Expected: <domain> <pattern> -- <template>
  const separatorIdx = args.indexOf('--');
  if (separatorIdx < 2) {
    return '使い方: `/mugiclaw unfurl add <ドメイン> <パターン> -- <テンプレート>` わん';
  }
  const domain = args[0]!;
  const pattern = args.slice(1, separatorIdx).join(' ');
  const template = args.slice(separatorIdx + 1).join(' ');
  if (!domain || !pattern || !template) {
    return '使い方: `/mugiclaw unfurl add <ドメイン> <パターン> -- <テンプレート>` わん';
  }
  store.create({ pattern, domain, template, createdBy: userId });
  return `ドメイン「${domain}」のUnfurlパターンを追加したわん！ :link:`;
}

function handleRemove(args: string[], store: UnfurlStore): string {
  const idOrDomain = args[0];
  if (!idOrDomain) {
    return '使い方: `/mugiclaw unfurl remove <ID or ドメイン>` わん';
  }
  // Try by ID first, then by domain
  if (store.get(idOrDomain)) {
    store.delete(idOrDomain);
    return 'Unfurlパターンを削除したわん！';
  }
  if (store.deleteByDomain(idOrDomain)) {
    return `ドメイン「${idOrDomain}」のUnfurlパターンを全て削除したわん！`;
  }
  return 'Unfurlパターンが見つからないわん';
}

function getUnfurlHelp(): string {
  return `*:link: Unfurlコマンドわん！*

\`/mugiclaw unfurl list\` - パターン一覧
\`/mugiclaw unfurl add <ドメイン> <パターン> -- <テンプレート>\` - パターン追加
\`/mugiclaw unfurl remove <ID or ドメイン>\` - パターン削除`;
}
