import type { KnowledgeStore } from '../../../knowledge/knowledge-store.js';

export function handleKnowledgeCommand(
  args: string[],
  userId: string,
  channelId: string,
  knowledgeStore: KnowledgeStore,
): string {
  const action = args[0]?.toLowerCase() ?? 'help';

  switch (action) {
    case 'create':
      return handleCreate(args.slice(1), userId, channelId, knowledgeStore);
    case 'list':
      return handleList(knowledgeStore);
    case 'search':
      return handleSearch(args.slice(1), knowledgeStore);
    case 'add':
      return handleAddEntry(args.slice(1), knowledgeStore);
    case 'delete':
      return handleDelete(args.slice(1), knowledgeStore);
    case 'help':
    default:
      return getKnowledgeHelp();
  }
}

function handleCreate(args: string[], userId: string, channelId: string, store: KnowledgeStore): string {
  const separatorIdx = args.indexOf('--');
  let name: string;
  let description: string | undefined;

  if (separatorIdx > 0) {
    name = args.slice(0, separatorIdx).join(' ');
    description = args.slice(separatorIdx + 1).join(' ');
  } else {
    name = args.join(' ');
  }

  if (!name) {
    return '使い方: `/mugiclaw knowledge create <名前> [-- <説明>]` わん';
  }
  if (store.getBaseByName(name)) {
    return `ナレッジベース「${name}」は既に存在するわん`;
  }
  const kb = store.createBase({ name, description, channelId, createdBy: userId });
  return `ナレッジベース「${kb.name}」を作成したわん！ :books: (ID: \`${kb.id}\`)`;
}

function handleList(store: KnowledgeStore): string {
  const bases = store.getAllBases();
  if (bases.length === 0) {
    return 'ナレッジベースはまだないわん';
  }
  const lines = ['*:books: ナレッジベース一覧わん！*', ''];
  for (const kb of bases) {
    const entries = store.getEntries(kb.id);
    lines.push(`:books: *${kb.name}* — ${entries.length}件のエントリ (ID: \`${kb.id}\`)`);
    if (kb.description) lines.push(`  _${kb.description}_`);
  }
  return lines.join('\n');
}

function handleSearch(args: string[], store: KnowledgeStore): string {
  // Expected: <kb_name> <query>
  if (args.length < 2) {
    return '使い方: `/mugiclaw knowledge search <KB名> <キーワード>` わん';
  }
  const kbName = args[0]!;
  const query = args.slice(1).join(' ');

  const kb = store.getBaseByName(kbName);
  if (!kb) {
    return `ナレッジベース「${kbName}」が見つからないわん`;
  }

  const results = store.searchEntries(kb.id, query);
  if (results.length === 0) {
    return `「${query}」に一致するエントリは見つからなかったわん`;
  }

  const lines = [`*:mag: 検索結果わん！* (${results.length}件)`, ''];
  for (const entry of results.slice(0, 10)) {
    lines.push(`*Q:* ${entry.question}`);
    lines.push(`*A:* ${entry.answer.slice(0, 200)}${entry.answer.length > 200 ? '...' : ''}`);
    lines.push('');
  }
  return lines.join('\n');
}

function handleAddEntry(args: string[], store: KnowledgeStore): string {
  // Expected: <kb_name> <question> -- <answer>
  const separatorIdx = args.indexOf('--');
  if (separatorIdx < 2) {
    return '使い方: `/mugiclaw knowledge add <KB名> <質問> -- <回答>` わん';
  }
  const kbName = args[0]!;
  const question = args.slice(1, separatorIdx).join(' ');
  const answer = args.slice(separatorIdx + 1).join(' ');

  if (!kbName || !question || !answer) {
    return '使い方: `/mugiclaw knowledge add <KB名> <質問> -- <回答>` わん';
  }

  const kb = store.getBaseByName(kbName);
  if (!kb) {
    return `ナレッジベース「${kbName}」が見つからないわん`;
  }

  store.createEntry({ kbId: kb.id, question, answer });
  return `ナレッジエントリを追加したわん！ :bulb:`;
}

function handleDelete(args: string[], store: KnowledgeStore): string {
  const name = args.join(' ');
  if (!name) {
    return '使い方: `/mugiclaw knowledge delete <KB名>` わん';
  }
  const kb = store.getBaseByName(name);
  if (!kb) {
    return `ナレッジベース「${name}」が見つからないわん`;
  }
  store.deleteBase(kb.id);
  return `ナレッジベース「${name}」を削除したわん（エントリも全て削除されたわん）`;
}

function getKnowledgeHelp(): string {
  return `*:books: ナレッジコマンドわん！*

\`/mugiclaw knowledge create <名前> [-- <説明>]\` - KB作成
\`/mugiclaw knowledge list\` - KB一覧
\`/mugiclaw knowledge search <KB名> <キーワード>\` - 検索
\`/mugiclaw knowledge add <KB名> <質問> -- <回答>\` - エントリ追加
\`/mugiclaw knowledge delete <KB名>\` - KB削除`;
}
