import type { ReportStore } from '../../../report/report-store.js';

export function handleReportCommand(
  args: string[],
  userId: string,
  channelId: string,
  reportStore: ReportStore,
): string {
  const action = args[0]?.toLowerCase() ?? 'help';

  switch (action) {
    case 'setup':
      return handleSetup(args.slice(1), userId, channelId, reportStore);
    case 'list':
      return handleList(reportStore);
    case 'delete':
    case 'remove':
      return handleDelete(args.slice(1), reportStore);
    case 'help':
    default:
      return getReportHelp();
  }
}

function handleSetup(args: string[], userId: string, channelId: string, store: ReportStore): string {
  // Expected: <name> <cron> -- <prompt>
  const separatorIdx = args.indexOf('--');
  if (separatorIdx < 2) {
    return '使い方: `/mugiclaw report setup <名前> <cron式> -- <レポートプロンプト>` わん\n例: `/mugiclaw report setup weekly-report 0 9 * * 1 -- 先週のチャンネル活動をまとめて`';
  }
  const name = args[0]!;
  const cronExpression = args.slice(1, separatorIdx).join(' ');
  const reportPrompt = args.slice(separatorIdx + 1).join(' ');

  if (!name || !cronExpression || !reportPrompt) {
    return '使い方: `/mugiclaw report setup <名前> <cron式> -- <レポートプロンプト>` わん';
  }

  if (store.getByName(name)) {
    return `レポート設定「${name}」は既に存在するわん`;
  }

  const config = store.create({ name, channelId, cronExpression, reportPrompt, createdBy: userId });
  return `レポート設定「${config.name}」を作成したわん！ :bar_chart:\ncron: \`${cronExpression}\``;
}

function handleList(store: ReportStore): string {
  const configs = store.getAll();
  if (configs.length === 0) {
    return 'レポート設定はまだないわん';
  }
  const lines = ['*:bar_chart: レポート設定一覧わん！*', ''];
  for (const c of configs) {
    const status = c.enabled ? '✅' : '⏸️';
    lines.push(`${status} *${c.name}* — \`${c.cronExpression}\` (ID: \`${c.id}\`)`);
  }
  return lines.join('\n');
}

function handleDelete(args: string[], store: ReportStore): string {
  const name = args.join(' ');
  if (!name) {
    return '使い方: `/mugiclaw report delete <名前>` わん';
  }
  const config = store.getByName(name);
  if (!config) {
    return `レポート設定「${name}」が見つからないわん`;
  }
  store.delete(config.id);
  return `レポート設定「${name}」を削除したわん`;
}

function getReportHelp(): string {
  return `*:bar_chart: レポートコマンドわん！*

\`/mugiclaw report setup <名前> <cron式> -- <プロンプト>\` - レポート設定作成
\`/mugiclaw report list\` - レポート設定一覧
\`/mugiclaw report delete <名前>\` - レポート設定削除

_例: \`/mugiclaw report setup weekly 0 9 * * 1 -- 先週の活動をまとめて\`_`;
}
