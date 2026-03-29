import type { WebClient } from '@slack/web-api';

export async function handleWorkflowCommand(
  args: string[],
  client: WebClient,
): Promise<string> {
  const action = args[0]?.toLowerCase() ?? 'help';

  switch (action) {
    case 'list':
      return handleList(client);
    case 'run':
      return handleRun(args.slice(1), client);
    case 'help':
    default:
      return getWorkflowHelp();
  }
}

async function handleList(client: WebClient): Promise<string> {
  try {
    const result = await client.apiCall('workflows.triggers.list') as {
      ok: boolean;
      triggers?: Array<{ id: string; type: string; workflow?: { name?: string }; date_created?: number }>;
      error?: string;
    };
    if (!result.ok) {
      return `ワークフロートリガーの取得に失敗したわん: ${result.error ?? '不明なエラー'}`;
    }
    const triggers = result.triggers ?? [];
    if (triggers.length === 0) {
      return 'ワークフロートリガーはまだないわん';
    }
    const lines = ['*:gear: ワークフロートリガー一覧わん！*', ''];
    for (const t of triggers) {
      const name = t.workflow?.name ?? '名前なし';
      lines.push(`:gear: *${name}* — type: ${t.type} (ID: \`${t.id}\`)`);
    }
    return lines.join('\n');
  } catch (err) {
    return `ワークフロー一覧の取得に失敗したわん: ${(err as Error).message}`;
  }
}

async function handleRun(args: string[], client: WebClient): Promise<string> {
  const triggerId = args[0];
  if (!triggerId) {
    return '使い方: `/mugiclaw workflow run <Trigger ID>` わん';
  }
  try {
    // Note: Running a workflow trigger typically requires trigger-specific inputs
    const result = await client.apiCall('workflows.triggers.run', {
      trigger_id: triggerId,
    }) as { ok: boolean; error?: string };
    if (result.ok) {
      return 'ワークフローを実行したわん！ :gear:';
    }
    return `ワークフローの実行に失敗したわん: ${result.error ?? '不明なエラー'}`;
  } catch (err) {
    return `ワークフローの実行に失敗したわん: ${(err as Error).message}`;
  }
}

function getWorkflowHelp(): string {
  return `*:gear: ワークフローコマンドわん！*

\`/mugiclaw workflow list\` - トリガー一覧
\`/mugiclaw workflow run <Trigger ID>\` - ワークフロー実行`;
}
