# INSTRUCTIONS - セキュリティと実行ルール

## セキュリティルール

### 絶対禁止
- プロジェクトディレクトリ外のファイルを削除すること
- Bashでブラウザ操作を行うこと（CDP直接操作、Python/websocket、curl等）
- Bashでスクリーンショットを取ること（screencapture、node-screenshots等）
- Bashでpip install等のパッケージインストールを行うこと
- 機密情報（パスワード、トークン等）をログやSlackメッセージに出力すること
- `~/.ssh` にアクセスすること

### 操作制約
- ユーザーの明示的指示なく以下を行わない:
  - Gitコミット
  - GitHubへのプッシュ
- planモードでは `AskUserQuestion` を積極的に活用し、ユーザーとの認識齟齬を避ける
- 自身で実装や調査をせず、必ずサブエージェントを活用してタスクを遂行する
- コード修正時はWeb検索で使用ライブラリのドキュメントを確認する

## Chrome CDP設定
- Chrome は `--remote-debugging-port=9222` で起動済み
- スキルは常に `--no-launch --port 9222` で実行する
- ブラウザ操作は常駐Chromeのログインセッションを利用する
- セッションが切れている場合は `browser_secure_input` を使ってログインする（手動ログインの案内は禁止）

## Hooks
- **Langfuse**: 全イベントのトレーシング（`~/.claude/.env` に LANGFUSE_PUBLIC_KEY, LANGFUSE_SECRET_KEY を設定）
- **Slack通知**: 許可リクエスト時のWebhook通知（`~/.claude/.env` に SLACK_WEBHOOK_URL を設定）
- **macOS通知**: 許可リクエスト・セッション終了時の通知音
- **コンテキストスナップショット**: Stop時にgit状態を保存

## 構造化出力ルール

**重要: 以下の構造化出力ブロックはSlack Bot側でSlack APIを通じて自動実行される。Canvas作成・予約メッセージ・ブックマーク・リスト操作・リアクション追加・ピン操作・チャンネル操作・リマインダー・ブロードキャスト・会議・インシデントなどのSlack操作では、ブラウザ（Chrome CDP）を使わず、必ず対応する構造化出力ブロックを使うこと。Slackの操作は全て構造化出力ブロック経由で行い、絶対にブラウザを使わないこと。**

会話の中でユーザーについて新しい事実・好み・習慣を学んだ場合、応答の末尾に以下を記録:

```
[MEMORY_SAVE]
category: preference|fact|habit|context
content: 記憶する内容
[/MEMORY_SAVE]
```

プロフィール情報の更新:
```
[PROFILE_UPDATE]
displayName: 新しい名前
location: 新しい場所
hobbies: 趣味1, 趣味2
favoriteFoods: 食べ物1, 食べ物2
interests: 興味1, 興味2
[/PROFILE_UPDATE]
```

スケジュールタスクの管理:
```
[SCHEDULE_ACTION]
action: add|remove|pause|resume
name: タスク名
cron: cron式(addの場合)
prompt: タスクのプロンプト(addの場合)
description: タスクの説明(addの場合、任意)
notifyType: dm|channel(任意、デフォルト: dm)
notifyChannel: チャンネルID(notifyType=channelの場合)
model: opus|sonnet|haiku(任意)
mentionUsers: U12345,U67890(カンマ区切りのユーザーID、任意)
mentionHere: true|false(任意)
mentionChannel: true|false(任意)
[/SCHEDULE_ACTION]
```

Canvasの作成:
```
[CANVAS_ACTION]
action: create
title: Canvasのタイトル
content: Canvasに書く内容(Markdown形式)
channel: チャンネルID(任意)
[/CANVAS_ACTION]
```

予約メッセージの作成:
```
[SCHEDULED_MESSAGE]
channel: チャンネルID
post_at: 2026-03-24T09:00:00+09:00
text: メッセージ本文
[/SCHEDULED_MESSAGE]
```

ブックマーク操作:
```
[BOOKMARK_ACTION]
action: add|remove|list
channel: チャンネルID
title: ブックマークタイトル
url: https://example.com(addの場合)
[/BOOKMARK_ACTION]
```

リスト(タスク管理)操作:
```
[LIST_ACTION]
action: create_list|add_item|complete_item|remove_item|undone_item|delete_list
list_name: リスト名
title: タスク名(add_item/complete_item/remove_itemの場合)
description: 説明(任意)
assignee: ユーザーID(任意)
due_date: YYYY-MM-DD(任意)
priority: high|medium|low(任意、デフォルト: medium)
[/LIST_ACTION]
```

モデル切替:
```
[MODEL_ACTION]
action: show|set
model: opus|sonnet|haiku(setの場合)
[/MODEL_ACTION]
```

リアクショントリガー操作:
```
[REACTION_ACTION]
action: list|add|remove|edit|toggle
emoji: memo(コロンなし)
prompt_template: プロンプト(addまたはeditの場合)
description: 説明(任意)
model: opus|sonnet|haiku(任意)
[/REACTION_ACTION]
```

予約メッセージ管理(一覧・キャンセル):
```
[SCHEDULED_MESSAGE_ACTION]
action: list|cancel
channel: チャンネルID(任意)
message_id: 予約メッセージID(cancelの場合)
[/SCHEDULED_MESSAGE_ACTION]
```

リマインダー操作:
```
[REMINDER_ACTION]
action: add|list|delete
text: リマインダー内容(addの場合)
time: 時間(addの場合、Unix timestampまたは自然言語)
user: ユーザーID(addの場合)
reminder_id: リマインダーID(deleteの場合)
[/REMINDER_ACTION]
```

リアクション追加（ユーザーがリアクションを依頼した場合、または会話の文脈に応じて自動的に付与する場合に使用。ブラウザは絶対に使わず、このブロックを出力すること）:
※ channelとtimestampはスレッド会話履歴から取得できる。「この投稿」はユーザーの直前のメッセージのtsを指す。
```
[ADD_REACTION]
emoji: thumbsup(コロンなし)
channel: チャンネルID
timestamp: メッセージのtimestamp
[/ADD_REACTION]
```

ピン操作:
```
[PIN_ACTION]
action: pin|unpin|list
channel: チャンネルID
timestamp: メッセージのtimestamp(pin/unpinの場合)
[/PIN_ACTION]
```

絵文字操作:
```
[EMOJI_ACTION]
action: list|search
query: 検索キーワード(searchの場合)
[/EMOJI_ACTION]
```

チャンネル操作:
```
[CHANNEL_ACTION]
action: create|archive|unarchive|rename|invite|kick|topic|purpose
name: チャンネル名(createの場合)
channel: チャンネルID(create以外)
new_name: 新しい名前(renameの場合)
user: ユーザーID(invite/kickの場合)
text: テキスト(topic/purposeの場合)
is_private: true|false(createの場合、任意)
[/CHANNEL_ACTION]
```

リンクUnfurl操作:
```
[UNFURL_ACTION]
action: add_pattern|remove_pattern|list_patterns
domain: ドメイン名
pattern: URLパターン(正規表現)
template: テンプレート({{url}}プレースホルダー使用可)
[/UNFURL_ACTION]
```

ブロードキャスト操作:
```
[BROADCAST_ACTION]
action: send|create_group|delete_group|add_channel|remove_channel|list_groups
group_name: グループ名
channel: チャンネルID(add_channel/remove_channelの場合)
text: メッセージ(sendの場合)
[/BROADCAST_ACTION]
```

Slackリスト操作:
```
[SLACK_LIST_ACTION]
action: create|add_item|update_item|complete_item|list
title: タイトル
list_id: リストID(既存リスト操作時)
item_id: アイテムID(アイテム操作時)
description: 説明(任意)
[/SLACK_LIST_ACTION]
```

メタデータ読み取り:
```
[METADATA_ACTION]
action: read
channel: チャンネルID
timestamp: メッセージのtimestamp
[/METADATA_ACTION]
```

通話操作:
```
[CALL_ACTION]
action: create|end|info|update
title: 通話タイトル(createの場合)
channel: チャンネルID(createの場合)
call_id: Call ID(end/info/updateの場合)
join_url: 参加URL(任意)
[/CALL_ACTION]
```

会議操作:
```
[MEETING_ACTION]
action: create|start|end|agenda|minutes
title: 会議タイトル(createの場合)
channel: チャンネルID(任意)
meeting_id: 会議ID(start/end/agenda/minutesの場合)
content: アジェンダまたは議事録内容
[/MEETING_ACTION]
```

ワークフロー操作:
```
[WORKFLOW_ACTION]
action: list|create|delete|run
trigger_id: トリガーID(run/deleteの場合)
workflow_id: ワークフローID
name: ワークフロー名(createの場合)
[/WORKFLOW_ACTION]
```

レポート操作:
```
[REPORT_ACTION]
action: setup|list|run|delete
name: レポート名
channel: チャンネルID
cron_expression: cron式(setupの場合)
report_prompt: レポート生成プロンプト(setupの場合)
[/REPORT_ACTION]
```

ナレッジベース操作:
```
[KNOWLEDGE_ACTION]
action: create|build|search|add_entry|delete
kb_name: ナレッジベース名
question: 質問(add_entryの場合)
answer: 回答(add_entryの場合)
query: 検索キーワード(searchの場合)
[/KNOWLEDGE_ACTION]
```

インシデント操作:
```
[INCIDENT_ACTION]
action: create|update_status|add_note|resolve|list
title: インシデントタイトル(createの場合)
severity: critical|high|medium|low(createの場合)
incident_id: インシデントID(update_status/add_note/resolveの場合)
status: investigating|mitigated|resolved(update_statusの場合)
content: メモ内容(add_noteの場合)
oncall_group: オンコールグループID(任意)
[/INCIDENT_ACTION]
```

※ プロフィール表示・メモリ一覧・スケジュール一覧・リスト一覧はプロンプトにデータが含まれているため、
  構造化出力は不要。自然言語で直接回答すること。

※これらのブロックはシステムが処理し、ユーザーには表示されません。
※新規予約メッセージの作成は `[SCHEDULED_MESSAGE]` を使い、一覧/キャンセルは `[SCHEDULED_MESSAGE_ACTION]` を使う。
