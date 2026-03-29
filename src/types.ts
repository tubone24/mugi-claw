// Slack関連
export interface SlackContext {
  channel: string;
  threadTs: string;
  userMessage: string;
  userId: string;
  threadMessages: ThreadMessage[];
  searchResults: SearchResult[];
  fileSearchResults: FileSearchResult[];
}

export interface ThreadMessage {
  user: string;
  text: string;
  ts: string;
  botId?: string;
}

export interface SearchResult {
  channel: string;
  text: string;
  ts: string;
  permalink: string;
}

export interface FileSearchResult {
  id: string;
  name: string;
  title: string;
  filetype: string;
  user: string;
  permalink: string;
  timestamp: number;
  size: number;
  prettyType: string;
}

// Claude CLI stream-json イベント型
export type ClaudeStreamEvent =
  | ClaudeSystemInit
  | ClaudeAssistantText
  | ClaudeAssistantToolUse
  | ClaudeAssistantToolResult
  | ClaudeResult;

export interface ClaudeSystemInit {
  type: 'system';
  subtype: 'init';
  session_id: string;
  tools: string[];
  mcp_servers: string[];
}

export interface ClaudeAssistantText {
  type: 'assistant';
  subtype: 'text';
  message: string;
}

export interface ClaudeAssistantToolUse {
  type: 'assistant';
  subtype: 'tool_use';
  tool: string;
  input: Record<string, unknown>;
}

export interface ClaudeAssistantToolResult {
  type: 'tool_result';
  subtype: 'success' | 'error';
  tool: string;
  output: string;
}

export interface ClaudeResult {
  type: 'result';
  subtype: 'success' | 'error';
  result: string;
  session_id: string;
  cost_usd: number;
  duration_ms: number;
  num_turns: number;
}

// プロセス管理
export interface ClaudeSession {
  sessionId: string;
  threadTs: string;
  channel: string;
  startedAt: Date;
  lastActiveAt: Date;
}

// Thread Manager
export interface ProgressUpdate {
  type: 'thinking' | 'tool_use' | 'text' | 'result' | 'error';
  content: string;
  toolName?: string;
}

// パーソナライズ
export interface UserProfile {
  slackUserId: string;
  displayName?: string;
  location?: string;
  timezone: string;
  hobbies: string[];
  favoriteFoods: string[];
  interests: string[];
  customData: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface UserMemory {
  id: number;
  slackUserId: string;
  category: 'preference' | 'fact' | 'habit' | 'context';
  content: string;
  source: 'conversation' | 'profile_setup' | 'explicit';
  createdAt: string;
  updatedAt: string;
}

// スケジュールタスク
export interface ScheduledTask {
  id: string;
  name: string;
  description?: string;
  cronExpression: string;
  taskPrompt: string;
  enabled: boolean;
  notifyChannel?: string;
  notifyType: 'dm' | 'channel';
  model?: string;
  mentionUsers: string[];    // ['U12345', 'U67890']
  mentionHere: boolean;      // <!here>
  mentionChannel: boolean;   // <!channel>
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
  lastRunAt?: string;
  lastStatus?: string;
  lastError?: string;
}

export interface TaskRun {
  id: number;
  taskId: string;
  startedAt: string;
  finishedAt?: string;
  status: 'running' | 'success' | 'error';
  resultSummary?: string;
  errorMessage?: string;
  costUsd?: number;
  durationMs?: number;
}

// リアクショントリガー
export interface ReactionTrigger {
  id: string;
  emojiName: string;        // "memo", "thinking_face" (コロンなし)
  promptTemplate: string;
  description?: string;
  enabled: boolean;
  model?: string;           // opus | sonnet | haiku
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

// リスト（タスク管理）
export interface UserList {
  id: string;
  name: string;
  channelId?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ListItem {
  id: string;
  listId: string;
  title: string;
  description?: string;
  status: 'open' | 'done';
  assignee?: string;
  dueDate?: string;
  priority: 'high' | 'medium' | 'low';
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

// Config
export interface AppConfig {
  slack: {
    botToken: string;
    appToken: string;
    signingSecret: string;
    userToken?: string;
  };
  claude: {
    cliPath: string;
    maxConcurrent: number;
    maxTurns: number;
    maxRetries: number;
  };
  browser: {
    debuggingPort: number;
    userDataDir: string;
  };
  db: {
    path: string;
  };
  approval: {
    port: number;
  };
  credential: {
    port: number;
  };
  network: {
    proxyPort: number;
    defaultWhitelist: string[];
  };
  sandbox: {
    enabled: boolean;
    profile: string;
  };
  owner: {
    slackUserId: string;
  };
  logLevel: string;
}

// Network whitelist
export interface WhitelistEntry {
  id?: number;
  hostname: string;
  port?: number;
  isPermanent: boolean;
  approvedBy?: string;
  purpose?: string;
  createdAt: string;
  expiresAt?: string;
}

// 構造化出力アクション型（Phase 1-4 追加分）

export interface ReminderAction {
  action: 'add' | 'list' | 'delete';
  text?: string;
  time?: string;
  user?: string;
  reminderId?: string;
}

export interface AddReactionAction {
  emoji: string;
  channel: string;
  timestamp: string;
}

export interface PinAction {
  action: 'pin' | 'unpin' | 'list';
  channel: string;
  timestamp?: string;
}

export interface EmojiAction {
  action: 'list' | 'search';
  query?: string;
}

export interface ChannelAction {
  action: 'create' | 'archive' | 'unarchive' | 'rename' | 'invite' | 'kick' | 'topic' | 'purpose';
  name?: string;
  channel?: string;
  newName?: string;
  user?: string;
  text?: string;
  isPrivate?: boolean;
}

export interface UnfurlAction {
  action: 'add_pattern' | 'remove_pattern' | 'list_patterns';
  domain?: string;
  pattern?: string;
  template?: string;
}

export interface BroadcastAction {
  action: 'send' | 'create_group' | 'delete_group' | 'add_channel' | 'remove_channel' | 'list_groups';
  groupName?: string;
  channel?: string;
  text?: string;
}

export interface SlackListAction {
  action: 'create' | 'add_item' | 'update_item' | 'complete_item' | 'list';
  title?: string;
  listId?: string;
  itemId?: string;
  description?: string;
}

export interface MetadataAction {
  action: 'read';
  channel?: string;
  timestamp?: string;
}

export interface CallAction {
  action: 'create' | 'end' | 'info' | 'update';
  title?: string;
  channel?: string;
  callId?: string;
  joinUrl?: string;
}

export interface MeetingAction {
  action: 'create' | 'start' | 'end' | 'agenda' | 'minutes';
  title?: string;
  channel?: string;
  meetingId?: string;
  content?: string;
}

export interface WorkflowAction {
  action: 'list' | 'create' | 'delete' | 'run';
  triggerId?: string;
  workflowId?: string;
  name?: string;
}

export interface ReportAction {
  action: 'setup' | 'list' | 'run' | 'delete';
  name?: string;
  channel?: string;
  cronExpression?: string;
  reportPrompt?: string;
}

export interface KnowledgeAction {
  action: 'create' | 'build' | 'search' | 'add_entry' | 'delete';
  kbName?: string;
  question?: string;
  answer?: string;
  query?: string;
}

export interface IncidentAction {
  action: 'create' | 'update_status' | 'add_note' | 'resolve' | 'list';
  title?: string;
  severity?: 'critical' | 'high' | 'medium' | 'low';
  incidentId?: string;
  status?: string;
  content?: string;
  oncallGroup?: string;
}
