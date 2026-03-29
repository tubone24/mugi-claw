import type { WebClient } from '@slack/web-api';

export async function handleSearchCommand(
  args: string[],
  client: WebClient,
  _userId: string,
  userToken?: string,
): Promise<string> {
  if (!userToken) {
    return 'User Token が設定されていないわん :warning:\n検索機能を使うには `SLACK_USER_TOKEN` (xoxp-) を設定してほしいわん！';
  }

  const query = args.join(' ');
  if (!query) {
    return getSearchHelp();
  }

  try {
    const [msgResult, fileResult] = await Promise.all([
      client.search.messages({
        token: userToken,
        query,
        count: 10,
        sort: 'timestamp',
        sort_dir: 'desc',
      }),
      client.search.files({
        token: userToken,
        query,
        count: 10,
        sort: 'timestamp',
        sort_dir: 'desc',
      }),
    ]);

    const parts: string[] = [];
    parts.push(`:mag: *「${query}」の検索結果わん！*\n`);

    // メッセージ結果
    const messages = msgResult.messages?.matches ?? [];
    const msgTotal = msgResult.messages?.total ?? 0;
    parts.push(`*:speech_balloon: メッセージ (${msgTotal}件ヒット)*`);
    if (messages.length === 0) {
      parts.push('メッセージは見つからなかったわん');
    } else {
      for (const msg of messages.slice(0, 5)) {
        const text = (msg.text ?? '').slice(0, 100);
        const snippet = text.length >= 100 ? `${text}...` : text;
        const channelName = msg.channel?.name ?? 'unknown';
        const permalink = msg.permalink ?? '';
        parts.push(`> ${snippet}`);
        parts.push(`  <${permalink}|メッセージを見る> in #${channelName}`);
      }
      if (msgTotal > 5) {
        parts.push(`_...他 ${msgTotal - 5}件_`);
      }
    }

    // ファイル結果
    const files = fileResult.files?.matches ?? [];
    const fileTotal = fileResult.files?.total ?? 0;
    parts.push(`\n*:page_facing_up: ファイル (${fileTotal}件ヒット)*`);
    if (files.length === 0) {
      parts.push('ファイルは見つからなかったわん');
    } else {
      for (const file of files.slice(0, 5)) {
        const f = file as Record<string, unknown>;
        const title = (f.title as string) ?? (f.name as string) ?? 'Untitled';
        const prettyType = (f.pretty_type as string) ?? (f.filetype as string) ?? '';
        const size = f.size as number ?? 0;
        const permalink = (f.permalink as string) ?? '';
        const sizeStr = formatFileSize(size);
        parts.push(`> :file_folder: *${title}* (${prettyType}, ${sizeStr})`);
        parts.push(`  <${permalink}|ファイルを見る>`);
      }
      if (fileTotal > 5) {
        parts.push(`_...他 ${fileTotal - 5}件_`);
      }
    }

    if (messages.length === 0 && files.length === 0) {
      return `:mag: *「${query}」の検索結果わん！*\n\n何も見つからなかったわん :paw_prints: 別のキーワードで試してみてほしいわん！`;
    }

    return parts.join('\n');
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return `検索中にエラーが発生したわん :warning:\n\`${message}\``;
  }
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

function getSearchHelp(): string {
  return `*:mag: 検索コマンドの使い方わん！*

\`/mugiclaw search <キーワード>\` - メッセージとファイルを横断検索

*例:*
\`/mugiclaw search 会議\` - 「会議」に関するメッセージとファイルを検索
\`/mugiclaw search from:@user 報告書\` - 特定ユーザーの「報告書」を検索
\`/mugiclaw search in:#channel 予算\` - 特定チャンネルの「予算」を検索`;
}
