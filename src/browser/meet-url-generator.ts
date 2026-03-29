import { chromium, type Browser, type Page } from 'playwright';

/** Meet URL 生成時のエラー種別 */
export type MeetUrlErrorCode = 'CHROME_NOT_RUNNING' | 'NOT_LOGGED_IN' | 'TIMEOUT';

export class MeetUrlError extends Error {
  constructor(
    public readonly code: MeetUrlErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'MeetUrlError';
  }
}

const MEET_URL_PATTERN = /^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}/;

/**
 * CDP経由でChromeに接続し、Google Meet の新規会議URLを生成する。
 * Chromeは Googleアカウントにログイン済みである必要がある。
 */
export async function generateMeetUrl(options?: {
  cdpPort?: number;
  timeoutMs?: number;
}): Promise<string> {
  const port = options?.cdpPort ?? Number(process.env['CHROME_DEBUGGING_PORT'] ?? 9222);
  const timeoutMs = options?.timeoutMs ?? 15000;

  let browser: Browser | null = null;
  let page: Page | null = null;

  try {
    // CDP 接続
    let wsUrl: string;
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      const data = (await res.json()) as { webSocketDebuggerUrl: string };
      wsUrl = data.webSocketDebuggerUrl;
    } catch {
      throw new MeetUrlError('CHROME_NOT_RUNNING', 'Chrome が起動していないわん');
    }

    browser = await chromium.connectOverCDP(wsUrl);
    const contexts = browser.contexts();
    const context = contexts[0] ?? (await browser.newContext());
    page = await context.newPage();

    // meet.google.com/new にアクセス → リダイレクトを待つ
    await page.goto('https://meet.google.com/new', { waitUntil: 'commit', timeout: timeoutMs });

    // Google ログインページにリダイレクトされた場合
    const urlAfterGoto = page.url();
    if (urlAfterGoto.includes('accounts.google.com')) {
      throw new MeetUrlError('NOT_LOGGED_IN', 'Google にログインしていないわん');
    }

    // Meet URL パターンにマッチするまで待機
    await page.waitForURL(MEET_URL_PATTERN, { timeout: timeoutMs });

    const meetUrl = page.url();
    if (!MEET_URL_PATTERN.test(meetUrl)) {
      throw new MeetUrlError('TIMEOUT', 'Meet URL の取得に失敗したわん');
    }

    return meetUrl;
  } catch (err) {
    if (err instanceof MeetUrlError) throw err;
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes('Timeout') || message.includes('timeout')) {
      throw new MeetUrlError('TIMEOUT', `Meet URL 生成がタイムアウトしたわん: ${message}`);
    }
    throw err;
  } finally {
    if (page && !page.isClosed()) {
      await page.close().catch(() => {});
    }
    if (browser) {
      // connectOverCDP → close() で切断のみ（Chrome プロセスは終了しない）
      await browser.close().catch(() => {});
    }
  }
}
