import type { App } from '@slack/bolt';
import type { Logger } from 'pino';
import type { ProfileStore } from '../../profile/profile-store.js';
import type { TaskStore } from '../../scheduler/task-store.js';
import type { Scheduler } from '../../scheduler/scheduler.js';
import type { SettingsStore } from '../../db/settings-store.js';
import { handleProfileCommand } from './commands/profile-commands.js';
import { handleScheduleCommand } from './commands/schedule-commands.js';
import { handleMemoryCommand } from './commands/memory-commands.js';
import { handleModelCommand } from './commands/model-commands.js';
import { handleReactionCommand } from './commands/reaction-commands.js';
import { handleCanvasCommand } from './commands/canvas-commands.js';
import { handleScheduledMessageCommand } from './commands/scheduled-message-commands.js';
import { handleBookmarkCommand } from './commands/bookmark-commands.js';
import { handleListCommand } from './commands/list-commands.js';
import { handleDeployCommand } from './commands/deploy-commands.js';
import type { ReactionTriggerStore } from '../../reaction/reaction-trigger-store.js';
import type { ListStore } from '../list-store.js';
import { handleReminderCommand } from './commands/reminder-commands.js';
import { handlePinCommand } from './commands/pin-commands.js';
import { handleEmojiCommand } from './commands/emoji-commands.js';
import { handleDndCommand } from './commands/dnd-commands.js';
import { handleChannelCommand } from './commands/channel-commands.js';
import { handleBroadcastCommand } from './commands/broadcast-commands.js';
import { handleUnfurlCommand } from './commands/unfurl-commands.js';
import { handleSlackListCommand } from './commands/slack-list-commands.js';
import { handleMetadataCommand } from './commands/metadata-commands.js';
import { handleCallCommand } from './commands/call-commands.js';
import { handleMeetingCommand } from './commands/meeting-commands.js';
import { handleWorkflowCommand } from './commands/workflow-commands.js';
import { handleReportCommand } from './commands/report-commands.js';
import { handleKnowledgeCommand } from './commands/knowledge-commands.js';
import { handleIncidentCommand } from './commands/incident-commands.js';
import { handleSearchCommand } from './commands/search-commands.js';
import type { BroadcastStore } from '../../broadcast/broadcast-store.js';
import type { UnfurlStore } from '../../unfurl/unfurl-store.js';
import type { MeetingStore } from '../../meeting/meeting-store.js';
import type { ReportStore } from '../../report/report-store.js';
import type { KnowledgeStore } from '../../knowledge/knowledge-store.js';
import type { IncidentStore } from '../../incident/incident-store.js';

export function registerCommandHandler(
  app: App,
  profileStore: ProfileStore,
  taskStore: TaskStore,
  scheduler: Scheduler,
  reactionTriggerStore: ReactionTriggerStore,
  settingsStore: SettingsStore,
  listStore: ListStore,
  broadcastStore: BroadcastStore,
  unfurlStore: UnfurlStore,
  meetingStore: MeetingStore,
  reportStore: ReportStore,
  knowledgeStore: KnowledgeStore,
  incidentStore: IncidentStore,
  logger: Logger,
  ownerSlackUserId: string,
  userToken?: string,
): void {
  app.command('/mugiclaw', async ({ command, ack, respond, client }) => {
    await ack();

    const args = command.text.trim().split(/\s+/);
    const subcommand = args[0]?.toLowerCase() ?? 'help';
    const subArgs = args.slice(1);

    try {
      switch (subcommand) {
        case 'profile':
          await respond(handleProfileCommand(subArgs, command.user_id, profileStore));
          break;
        case 'schedule': {
          const result = await handleScheduleCommand(subArgs, taskStore, scheduler, settingsStore, {
            triggerId: command.trigger_id,
            client,
            userId: command.user_id,
          });
          if (result) {
            await respond(result);
          }
          break;
        }
        case 'run': {
          const taskName = subArgs.join(' ');
          if (!taskName) {
            await respond('使い方: `/mugiclaw run <タスク名>` わん');
            break;
          }
          const task = taskStore.getTaskByName(taskName);
          if (!task) {
            await respond(`タスク「${taskName}」が見つからないわん`);
            break;
          }
          await respond(`タスク「${taskName}」を実行するわん！`);
          void scheduler.runNow(task.id);
          break;
        }
        case 'memories':
        case 'memory':
          await respond(handleMemoryCommand(subArgs, command.user_id, profileStore));
          break;
        case 'model':
          await respond(handleModelCommand(subArgs, settingsStore));
          break;
        case 'reaction':
          await respond(handleReactionCommand(subArgs, command.user_id, reactionTriggerStore));
          break;
        case 'canvas': {
          const result = await handleCanvasCommand(subArgs, client, command.channel_id, command.user_id);
          if (result) {
            await respond(result);
          }
          break;
        }
        case 'msg':
        case 'message': {
          const result = await handleScheduledMessageCommand(subArgs, client, {
            triggerId: command.trigger_id,
            userId: command.user_id,
            channelId: command.channel_id,
          });
          if (result) {
            await respond(result);
          }
          break;
        }
        case 'bookmark':
        case 'bm': {
          const result = await handleBookmarkCommand(subArgs, client, command.channel_id);
          if (result) {
            await respond(result);
          }
          break;
        }
        case 'list': {
          await respond(handleListCommand(subArgs, command.user_id, listStore));
          break;
        }
        case 'reminder': {
          const result = await handleReminderCommand(subArgs, client, command.user_id, userToken);
          await respond(result);
          break;
        }
        case 'pin': {
          const result = await handlePinCommand(subArgs, client, command.channel_id);
          await respond(result);
          break;
        }
        case 'emoji': {
          const result = await handleEmojiCommand(subArgs, client);
          await respond(result);
          break;
        }
        case 'dnd': {
          const result = await handleDndCommand(subArgs, client, command.user_id);
          await respond(result);
          break;
        }
        case 'channel': {
          const result = await handleChannelCommand(subArgs, client, command.user_id);
          await respond(result);
          break;
        }
        case 'broadcast': {
          const result = await handleBroadcastCommand(subArgs, client, command.user_id, broadcastStore);
          await respond(result);
          break;
        }
        case 'unfurl': {
          await respond(handleUnfurlCommand(subArgs, command.user_id, unfurlStore));
          break;
        }
        case 'slack-list': {
          const result = await handleSlackListCommand(subArgs, client, command.user_id, command.channel_id);
          await respond(result);
          break;
        }
        case 'metadata': {
          const result = await handleMetadataCommand(subArgs, client, command.channel_id);
          await respond(result);
          break;
        }
        case 'call': {
          const result = await handleCallCommand(subArgs, client, command.user_id);
          await respond(result);
          break;
        }
        case 'meeting': {
          const result = await handleMeetingCommand(subArgs, client, command.channel_id, command.user_id, meetingStore);
          await respond(result);
          break;
        }
        case 'workflow': {
          const result = await handleWorkflowCommand(subArgs, client);
          await respond(result);
          break;
        }
        case 'report': {
          await respond(handleReportCommand(subArgs, command.user_id, command.channel_id, reportStore));
          break;
        }
        case 'knowledge': {
          await respond(handleKnowledgeCommand(subArgs, command.user_id, command.channel_id, knowledgeStore));
          break;
        }
        case 'incident': {
          const result = await handleIncidentCommand(subArgs, client, command.channel_id, command.user_id, incidentStore);
          await respond(result);
          break;
        }
        case 'search': {
          const result = await handleSearchCommand(subArgs, client, command.user_id, userToken);
          await respond(result);
          break;
        }
        case 'deploy': {
          await respond(handleDeployCommand(command.user_id, ownerSlackUserId, client, logger));
          break;
        }
        case 'help':
        default:
          await respond(getHelpText());
          break;
      }
    } catch (err) {
      logger.error({ err, command: command.text }, 'コマンド実行エラー');
      await respond('エラーが発生したわん... もう一度試してほしいわん');
    }
  });
}

function getHelpText(): string {
  return `*:dog: むぎぼーコマンド一覧わん！*

*プロフィール*
\`/mugiclaw profile\` - プロフィール表示
\`/mugiclaw profile set <field> <value>\` - プロフィール更新

*スケジュール*
\`/mugiclaw schedule list\` - スケジュール一覧
\`/mugiclaw schedule add\` - スケジュール追加（モーダル）
\`/mugiclaw schedule add <名前> <cron式> <プロンプト>\` - テキストで追加
\`/mugiclaw schedule edit <名前>\` - スケジュール編集
\`/mugiclaw schedule remove <名前>\` - スケジュール削除
\`/mugiclaw schedule pause <名前>\` - 一時停止/再開

*タスク実行*
\`/mugiclaw run <名前>\` - タスク即時実行

*メモリ*
\`/mugiclaw memories\` - 記憶一覧
\`/mugiclaw memory add <テキスト>\` - 記憶追加
\`/mugiclaw memory forget <ID>\` - 記憶削除

*モデル*
\`/mugiclaw model\` - 現在のモデル表示
\`/mugiclaw model <opus|sonnet|haiku>\` - モデル切替

*リアクショントリガー*
\`/mugiclaw reaction list\` - トリガー一覧
\`/mugiclaw reaction add :emoji: <プロンプト>\` - トリガー追加
\`/mugiclaw reaction remove :emoji:\` - トリガー削除
\`/mugiclaw reaction edit :emoji: <新プロンプト>\` - プロンプト編集
\`/mugiclaw reaction toggle :emoji:\` - 有効/無効切替

*Canvas*
\`/mugiclaw canvas create <タイトル>\` - チャンネルの会話をCanvasにまとめる

*予約メッセージ*
\`/mugiclaw msg list\` - 予約メッセージ一覧
\`/mugiclaw msg add\` - モーダルで予約作成
\`/mugiclaw msg cancel <ID>\` - 予約キャンセル

*ブックマーク*
\`/mugiclaw bookmark list\` - ブックマーク一覧
\`/mugiclaw bookmark add <タイトル> <URL>\` - ブックマーク追加
\`/mugiclaw bookmark remove <タイトル>\` - ブックマーク削除

*リスト（タスク管理）*
\`/mugiclaw list create <名前>\` - リスト作成
\`/mugiclaw list list\` - リスト一覧
\`/mugiclaw list show <名前>\` - タスク表示
\`/mugiclaw list add <リスト名> <タスク名>\` - タスク追加
\`/mugiclaw list done <リスト名> <タスク名>\` - タスク完了

*リマインダー*
\`/mugiclaw reminder list\` - リマインダー一覧
\`/mugiclaw reminder add <時間> -- <内容>\` - リマインダー追加
\`/mugiclaw reminder delete <ID>\` - リマインダー削除

*ピン留め*
\`/mugiclaw pin list\` - ピン留め一覧
\`/mugiclaw pin add <timestamp>\` - ピン留め
\`/mugiclaw pin remove <timestamp>\` - ピン解除

*絵文字*
\`/mugiclaw emoji list\` - カスタム絵文字一覧
\`/mugiclaw emoji search <キーワード>\` - 絵文字検索

*DND*
\`/mugiclaw dnd check [@user]\` - DNDステータス確認

*チャンネル管理*
\`/mugiclaw channel create|archive|rename|topic|purpose\` - チャンネル操作

*ブロードキャスト*
\`/mugiclaw broadcast send|list|group\` - マルチチャンネル一斉送信

*Unfurl*
\`/mugiclaw unfurl list|add|remove\` - リンクプレビュー管理

*Slackリスト*
\`/mugiclaw slack-list create\` - Slackネイティブリスト作成

*メタデータ*
\`/mugiclaw metadata read <timestamp>\` - メッセージメタデータ

*通話*
\`/mugiclaw call create|end|info\` - 通話管理

*会議*
\`/mugiclaw meeting create|start|end|list\` - 会議管理

*ワークフロー*
\`/mugiclaw workflow list|run\` - ワークフロー操作

*レポート*
\`/mugiclaw report setup|list|delete\` - 週次レポート設定

*ナレッジ*
\`/mugiclaw knowledge create|list|search|add|delete\` - ナレッジベース

*インシデント*
\`/mugiclaw incident create|status|note|resolve|list\` - インシデント対応

*検索*
\`/mugiclaw search <キーワード>\` - メッセージ＋ファイル横断検索

*デプロイ（オーナー専用）*
\`/mugiclaw deploy\` - git pull → ビルド → 再起動`;
}
