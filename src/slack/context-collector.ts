import type { WebClient } from '@slack/web-api';
import type { SlackContext, ThreadMessage, SearchResult, FileSearchResult } from '../types.js';

export async function collectContext(
  client: WebClient,
  channel: string,
  threadTs: string,
  userMessage: string,
  userId: string,
  userToken?: string,
): Promise<SlackContext> {
  // スレッドメッセージ取得
  const threadMessages = await getThreadMessages(client, channel, threadTs);

  // 横断検索（User Tokenがあれば search.messages / search.files を並列実行）
  const [searchResults, fileSearchResults] = await Promise.all([
    searchMessages(client, userMessage, userToken),
    searchFiles(client, userMessage, userToken),
  ]);

  return {
    channel,
    threadTs,
    userMessage,
    userId,
    threadMessages,
    searchResults,
    fileSearchResults,
  };
}

async function getThreadMessages(
  client: WebClient,
  channel: string,
  threadTs: string,
): Promise<ThreadMessage[]> {
  try {
    const result = await client.conversations.replies({
      channel,
      ts: threadTs,
      limit: 15, // 2025年以降のレート制限対応
    });

    return (result.messages ?? []).map((msg) => ({
      user: msg.user ?? 'unknown',
      text: msg.text ?? '',
      ts: msg.ts ?? '',
      botId: msg.bot_id ?? undefined,
    }));
  } catch {
    return [];
  }
}

async function searchMessages(
  client: WebClient,
  query: string,
  userToken?: string,
): Promise<SearchResult[]> {
  if (!userToken) {
    // User Token がないと search.messages は使えない
    return [];
  }

  try {
    // search.messages は User Token (xoxp-) が必要
    const result = await client.search.messages({
      token: userToken,
      query,
      count: 5,
      sort: 'timestamp',
      sort_dir: 'desc',
    });

    const matches = result.messages?.matches ?? [];
    return matches.map((match) => ({
      channel: match.channel?.id ?? '',
      text: match.text ?? '',
      ts: match.ts ?? '',
      permalink: match.permalink ?? '',
    }));
  } catch {
    // search.messages が使えない場合は空配列
    return [];
  }
}

async function searchFiles(
  client: WebClient,
  query: string,
  userToken?: string,
): Promise<FileSearchResult[]> {
  if (!userToken) {
    return [];
  }

  try {
    const result = await client.search.files({
      token: userToken,
      query,
      count: 5,
      sort: 'timestamp',
      sort_dir: 'desc',
    });

    const matches = result.files?.matches ?? [];
    return matches.map((match) => ({
      id: (match as Record<string, unknown>).id as string ?? '',
      name: (match as Record<string, unknown>).name as string ?? '',
      title: (match as Record<string, unknown>).title as string ?? '',
      filetype: (match as Record<string, unknown>).filetype as string ?? '',
      user: (match as Record<string, unknown>).user as string ?? '',
      permalink: (match as Record<string, unknown>).permalink as string ?? '',
      timestamp: (match as Record<string, unknown>).timestamp as number ?? 0,
      size: (match as Record<string, unknown>).size as number ?? 0,
      prettyType: (match as Record<string, unknown>).pretty_type as string ?? '',
    }));
  } catch {
    return [];
  }
}
