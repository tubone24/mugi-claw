export interface ParsedResult {
  cleanText: string;
  newMemories: Array<{ category: string; content: string }>;
  profileUpdates: Record<string, string>;
  scheduleActions: Array<{
    action: 'add' | 'remove' | 'pause' | 'resume';
    name: string;
    cron?: string;
    prompt?: string;
    description?: string;
    notifyType?: 'dm' | 'channel';
    notifyChannel?: string;
    model?: string;
    mentionUsers?: string[];
    mentionHere?: boolean;
    mentionChannel?: boolean;
  }>;
  canvasActions: Array<{
    action: 'create';
    title: string;
    content: string;
    channel?: string;
  }>;
  scheduledMessages: Array<{
    channel: string;
    postAt: string;
    text: string;
  }>;
  bookmarkActions: Array<{
    action: 'add' | 'remove' | 'list';
    channel: string;
    title?: string;
    url?: string;
  }>;
  listActions: Array<{
    action: 'create_list' | 'add_item' | 'complete_item' | 'remove_item' | 'undone_item' | 'delete_list';
    listName: string;
    title?: string;
    description?: string;
    assignee?: string;
    dueDate?: string;
    priority?: 'high' | 'medium' | 'low';
  }>;
  modelActions: Array<{
    action: 'show' | 'set';
    model?: 'opus' | 'sonnet' | 'haiku';
  }>;
  reactionActions: Array<{
    action: 'list' | 'add' | 'remove' | 'edit' | 'toggle';
    emoji?: string;
    promptTemplate?: string;
    description?: string;
    model?: string;
  }>;
  scheduledMessageActions: Array<{
    action: 'list' | 'cancel';
    channel?: string;
    messageId?: string;
  }>;
  reminderActions: Array<{
    action: 'add' | 'list' | 'delete';
    text?: string;
    time?: string;
    user?: string;
    reminderId?: string;
  }>;
  addReactions: Array<{
    emoji: string;
    channel: string;
    timestamp: string;
  }>;
  pinActions: Array<{
    action: 'pin' | 'unpin' | 'list';
    channel: string;
    timestamp?: string;
  }>;
  emojiActions: Array<{
    action: 'list' | 'search';
    query?: string;
  }>;
  channelActions: Array<{
    action: 'create' | 'archive' | 'unarchive' | 'rename' | 'invite' | 'kick' | 'topic' | 'purpose';
    name?: string;
    channel?: string;
    newName?: string;
    user?: string;
    text?: string;
    isPrivate?: boolean;
  }>;
  unfurlActions: Array<{
    action: 'add_pattern' | 'remove_pattern' | 'list_patterns';
    domain?: string;
    pattern?: string;
    template?: string;
  }>;
  broadcastActions: Array<{
    action: 'send' | 'create_group' | 'delete_group' | 'add_channel' | 'remove_channel' | 'list_groups';
    groupName?: string;
    channel?: string;
    text?: string;
  }>;
  slackListActions: Array<{
    action: 'create' | 'add_item' | 'update_item' | 'complete_item' | 'list';
    title?: string;
    listId?: string;
    itemId?: string;
    description?: string;
  }>;
  metadataActions: Array<{
    action: 'read';
    channel?: string;
    timestamp?: string;
  }>;
  callActions: Array<{
    action: 'create' | 'end' | 'info' | 'update';
    title?: string;
    channel?: string;
    callId?: string;
    joinUrl?: string;
  }>;
  meetingActions: Array<{
    action: 'create' | 'start' | 'end' | 'agenda' | 'minutes';
    title?: string;
    channel?: string;
    meetingId?: string;
    content?: string;
  }>;
  workflowActions: Array<{
    action: 'list' | 'create' | 'delete' | 'run';
    triggerId?: string;
    workflowId?: string;
    name?: string;
  }>;
  reportActions: Array<{
    action: 'setup' | 'list' | 'run' | 'delete';
    name?: string;
    channel?: string;
    cronExpression?: string;
    reportPrompt?: string;
  }>;
  knowledgeActions: Array<{
    action: 'create' | 'build' | 'search' | 'add_entry' | 'delete';
    kbName?: string;
    question?: string;
    answer?: string;
    query?: string;
  }>;
  incidentActions: Array<{
    action: 'create' | 'update_status' | 'add_note' | 'resolve' | 'list';
    title?: string;
    severity?: string;
    incidentId?: string;
    status?: string;
    content?: string;
    oncallGroup?: string;
  }>;
}

/**
 * Parse structured sections from Claude's response.
 *
 * Expected format in Claude's output:
 *
 * [MEMORY_SAVE]
 * category: preference
 * content: ユーザーはコーヒーが好き
 * [/MEMORY_SAVE]
 *
 * [PROFILE_UPDATE]
 * displayName: たろう
 * location: 大阪
 * [/PROFILE_UPDATE]
 *
 * [SCHEDULE_ACTION]
 * action: add
 * name: gmail-check
 * cron: 0 9 * * *
 * prompt: Gmailを確認して未読メールの要約を送って
 * description: 毎朝9時のGmail確認
 * [/SCHEDULE_ACTION]
 */
export function parseClaudeResult(text: string): ParsedResult {
  let cleanText = text;
  const newMemories: ParsedResult['newMemories'] = [];
  const profileUpdates: ParsedResult['profileUpdates'] = {};
  const scheduleActions: ParsedResult['scheduleActions'] = [];
  const canvasActions: ParsedResult['canvasActions'] = [];
  const scheduledMessages: ParsedResult['scheduledMessages'] = [];
  const bookmarkActions: ParsedResult['bookmarkActions'] = [];
  const listActions: ParsedResult['listActions'] = [];
  const modelActions: ParsedResult['modelActions'] = [];
  const reactionActions: ParsedResult['reactionActions'] = [];
  const scheduledMessageActions: ParsedResult['scheduledMessageActions'] = [];
  const reminderActions: ParsedResult['reminderActions'] = [];
  const addReactions: ParsedResult['addReactions'] = [];
  const pinActions: ParsedResult['pinActions'] = [];
  const emojiActions: ParsedResult['emojiActions'] = [];
  const channelActions: ParsedResult['channelActions'] = [];
  const unfurlActions: ParsedResult['unfurlActions'] = [];
  const broadcastActions: ParsedResult['broadcastActions'] = [];
  const slackListActions: ParsedResult['slackListActions'] = [];
  const metadataActions: ParsedResult['metadataActions'] = [];
  const callActions: ParsedResult['callActions'] = [];
  const meetingActions: ParsedResult['meetingActions'] = [];
  const workflowActions: ParsedResult['workflowActions'] = [];
  const reportActions: ParsedResult['reportActions'] = [];
  const knowledgeActions: ParsedResult['knowledgeActions'] = [];
  const incidentActions: ParsedResult['incidentActions'] = [];

  // Parse MEMORY_SAVE blocks
  const memoryRegex = /\[MEMORY_SAVE\]\s*\n([\s\S]*?)\[\/MEMORY_SAVE\]/g;
  let match: RegExpExecArray | null;
  while ((match = memoryRegex.exec(text)) !== null) {
    const block = match[1] ?? '';
    const category = extractField(block, 'category') ?? 'fact';
    const content = extractField(block, 'content');
    if (content) {
      newMemories.push({ category, content });
    }
    cleanText = cleanText.replace(match[0], '');
  }

  // Parse PROFILE_UPDATE blocks
  const profileRegex = /\[PROFILE_UPDATE\]\s*\n([\s\S]*?)\[\/PROFILE_UPDATE\]/g;
  while ((match = profileRegex.exec(text)) !== null) {
    const block = match[1] ?? '';
    const lines = block.split('\n').filter(l => l.trim());
    for (const line of lines) {
      const colonIdx = line.indexOf(':');
      if (colonIdx > 0) {
        const key = line.slice(0, colonIdx).trim();
        const value = line.slice(colonIdx + 1).trim();
        if (key && value) {
          profileUpdates[key] = value;
        }
      }
    }
    cleanText = cleanText.replace(match[0], '');
  }

  // Parse SCHEDULE_ACTION blocks
  const scheduleRegex = /\[SCHEDULE_ACTION\]\s*\n([\s\S]*?)\[\/SCHEDULE_ACTION\]/g;
  while ((match = scheduleRegex.exec(text)) !== null) {
    const block = match[1] ?? '';
    const action = extractField(block, 'action') as 'add' | 'remove' | 'pause' | 'resume' | undefined;
    const name = extractField(block, 'name');
    if (action && name) {
      const mentionUsersRaw = extractField(block, 'mentionUsers');
      scheduleActions.push({
        action,
        name,
        cron: extractField(block, 'cron'),
        prompt: extractField(block, 'prompt'),
        description: extractField(block, 'description'),
        notifyType: extractField(block, 'notifyType') as 'dm' | 'channel' | undefined,
        notifyChannel: extractField(block, 'notifyChannel'),
        model: extractField(block, 'model'),
        mentionUsers: mentionUsersRaw ? mentionUsersRaw.split(/[,、\s]+/).filter(Boolean) : undefined,
        mentionHere: extractField(block, 'mentionHere') === 'true',
        mentionChannel: extractField(block, 'mentionChannel') === 'true',
      });
    }
    cleanText = cleanText.replace(match[0], '');
  }

  // Parse CANVAS_ACTION blocks
  const canvasRegex = /\[CANVAS_ACTION\]\s*\n([\s\S]*?)\[\/CANVAS_ACTION\]/g;
  while ((match = canvasRegex.exec(text)) !== null) {
    const block = match[1] ?? '';
    const action = extractField(block, 'action') as 'create' | undefined;
    const title = extractField(block, 'title');
    const content = extractField(block, 'content') ?? extractMultilineField(block, 'content');
    if (action && title && content) {
      canvasActions.push({
        action,
        title,
        content,
        channel: extractField(block, 'channel'),
      });
    }
    cleanText = cleanText.replace(match[0], '');
  }

  // Parse SCHEDULED_MESSAGE blocks
  const smRegex = /\[SCHEDULED_MESSAGE\]\s*\n([\s\S]*?)\[\/SCHEDULED_MESSAGE\]/g;
  while ((match = smRegex.exec(text)) !== null) {
    const block = match[1] ?? '';
    const channel = extractField(block, 'channel');
    const postAt = extractField(block, 'post_at');
    const msgText = extractField(block, 'text');
    if (channel && postAt && msgText) {
      scheduledMessages.push({ channel, postAt, text: msgText });
    }
    cleanText = cleanText.replace(match[0], '');
  }

  // Parse BOOKMARK_ACTION blocks
  const bmRegex = /\[BOOKMARK_ACTION\]\s*\n([\s\S]*?)\[\/BOOKMARK_ACTION\]/g;
  while ((match = bmRegex.exec(text)) !== null) {
    const block = match[1] ?? '';
    const action = extractField(block, 'action') as 'add' | 'remove' | 'list' | undefined;
    const channel = extractField(block, 'channel');
    if (action && channel) {
      bookmarkActions.push({
        action,
        channel,
        title: extractField(block, 'title'),
        url: extractField(block, 'url'),
      });
    }
    cleanText = cleanText.replace(match[0], '');
  }

  // Parse LIST_ACTION blocks
  const listRegex = /\[LIST_ACTION\]\s*\n([\s\S]*?)\[\/LIST_ACTION\]/g;
  while ((match = listRegex.exec(text)) !== null) {
    const block = match[1] ?? '';
    const action = extractField(block, 'action') as 'create_list' | 'add_item' | 'complete_item' | 'remove_item' | 'undone_item' | 'delete_list' | undefined;
    const listName = extractField(block, 'list_name');
    if (action && listName) {
      listActions.push({
        action,
        listName,
        title: extractField(block, 'title'),
        description: extractField(block, 'description'),
        assignee: extractField(block, 'assignee'),
        dueDate: extractField(block, 'due_date'),
        priority: extractField(block, 'priority') as 'high' | 'medium' | 'low' | undefined,
      });
    }
    cleanText = cleanText.replace(match[0], '');
  }

  // Parse MODEL_ACTION blocks
  const modelRegex = /\[MODEL_ACTION\]\s*\n([\s\S]*?)\[\/MODEL_ACTION\]/g;
  while ((match = modelRegex.exec(text)) !== null) {
    const block = match[1] ?? '';
    const action = extractField(block, 'action') as 'show' | 'set' | undefined;
    if (action) {
      modelActions.push({
        action,
        model: extractField(block, 'model') as 'opus' | 'sonnet' | 'haiku' | undefined,
      });
    }
    cleanText = cleanText.replace(match[0], '');
  }

  // Parse REACTION_ACTION blocks
  const reactionRegex = /\[REACTION_ACTION\]\s*\n([\s\S]*?)\[\/REACTION_ACTION\]/g;
  while ((match = reactionRegex.exec(text)) !== null) {
    const block = match[1] ?? '';
    const action = extractField(block, 'action') as 'list' | 'add' | 'remove' | 'edit' | 'toggle' | undefined;
    if (action) {
      reactionActions.push({
        action,
        emoji: extractField(block, 'emoji'),
        promptTemplate: extractField(block, 'prompt_template'),
        description: extractField(block, 'description'),
        model: extractField(block, 'model'),
      });
    }
    cleanText = cleanText.replace(match[0], '');
  }

  // Parse SCHEDULED_MESSAGE_ACTION blocks
  const smActionRegex = /\[SCHEDULED_MESSAGE_ACTION\]\s*\n([\s\S]*?)\[\/SCHEDULED_MESSAGE_ACTION\]/g;
  while ((match = smActionRegex.exec(text)) !== null) {
    const block = match[1] ?? '';
    const action = extractField(block, 'action') as 'list' | 'cancel' | undefined;
    if (action) {
      scheduledMessageActions.push({
        action,
        channel: extractField(block, 'channel'),
        messageId: extractField(block, 'message_id'),
      });
    }
    cleanText = cleanText.replace(match[0], '');
  }

  // Parse REMINDER_ACTION blocks
  const reminderRegex = /\[REMINDER_ACTION\]\s*\n([\s\S]*?)\[\/REMINDER_ACTION\]/g;
  while ((match = reminderRegex.exec(text)) !== null) {
    const block = match[1] ?? '';
    const action = extractField(block, 'action') as 'add' | 'list' | 'delete' | undefined;
    if (action) {
      reminderActions.push({
        action,
        text: extractField(block, 'text'),
        time: extractField(block, 'time'),
        user: extractField(block, 'user'),
        reminderId: extractField(block, 'reminder_id'),
      });
    }
    cleanText = cleanText.replace(match[0], '');
  }

  // Parse ADD_REACTION blocks
  const addReactionRegex = /\[ADD_REACTION\]\s*\n([\s\S]*?)\[\/ADD_REACTION\]/g;
  while ((match = addReactionRegex.exec(text)) !== null) {
    const block = match[1] ?? '';
    const emoji = extractField(block, 'emoji');
    const channel = extractField(block, 'channel');
    const timestamp = extractField(block, 'timestamp');
    if (emoji && channel && timestamp) {
      addReactions.push({ emoji, channel, timestamp });
    }
    cleanText = cleanText.replace(match[0], '');
  }

  // Parse PIN_ACTION blocks
  const pinRegex = /\[PIN_ACTION\]\s*\n([\s\S]*?)\[\/PIN_ACTION\]/g;
  while ((match = pinRegex.exec(text)) !== null) {
    const block = match[1] ?? '';
    const action = extractField(block, 'action') as 'pin' | 'unpin' | 'list' | undefined;
    const channel = extractField(block, 'channel');
    if (action && channel) {
      pinActions.push({
        action,
        channel,
        timestamp: extractField(block, 'timestamp'),
      });
    }
    cleanText = cleanText.replace(match[0], '');
  }

  // Parse EMOJI_ACTION blocks
  const emojiRegex = /\[EMOJI_ACTION\]\s*\n([\s\S]*?)\[\/EMOJI_ACTION\]/g;
  while ((match = emojiRegex.exec(text)) !== null) {
    const block = match[1] ?? '';
    const action = extractField(block, 'action') as 'list' | 'search' | undefined;
    if (action) {
      emojiActions.push({
        action,
        query: extractField(block, 'query'),
      });
    }
    cleanText = cleanText.replace(match[0], '');
  }

  // Parse CHANNEL_ACTION blocks
  const channelRegex = /\[CHANNEL_ACTION\]\s*\n([\s\S]*?)\[\/CHANNEL_ACTION\]/g;
  while ((match = channelRegex.exec(text)) !== null) {
    const block = match[1] ?? '';
    const action = extractField(block, 'action') as 'create' | 'archive' | 'unarchive' | 'rename' | 'invite' | 'kick' | 'topic' | 'purpose' | undefined;
    if (action) {
      channelActions.push({
        action,
        name: extractField(block, 'name'),
        channel: extractField(block, 'channel'),
        newName: extractField(block, 'new_name'),
        user: extractField(block, 'user'),
        text: extractField(block, 'text'),
        isPrivate: extractField(block, 'is_private') === 'true',
      });
    }
    cleanText = cleanText.replace(match[0], '');
  }

  // Parse UNFURL_ACTION blocks
  const unfurlRegex = /\[UNFURL_ACTION\]\s*\n([\s\S]*?)\[\/UNFURL_ACTION\]/g;
  while ((match = unfurlRegex.exec(text)) !== null) {
    const block = match[1] ?? '';
    const action = extractField(block, 'action') as 'add_pattern' | 'remove_pattern' | 'list_patterns' | undefined;
    if (action) {
      unfurlActions.push({
        action,
        domain: extractField(block, 'domain'),
        pattern: extractField(block, 'pattern'),
        template: extractField(block, 'template'),
      });
    }
    cleanText = cleanText.replace(match[0], '');
  }

  // Parse BROADCAST_ACTION blocks
  const broadcastRegex = /\[BROADCAST_ACTION\]\s*\n([\s\S]*?)\[\/BROADCAST_ACTION\]/g;
  while ((match = broadcastRegex.exec(text)) !== null) {
    const block = match[1] ?? '';
    const action = extractField(block, 'action') as 'send' | 'create_group' | 'delete_group' | 'add_channel' | 'remove_channel' | 'list_groups' | undefined;
    if (action) {
      broadcastActions.push({
        action,
        groupName: extractField(block, 'group_name'),
        channel: extractField(block, 'channel'),
        text: extractField(block, 'text'),
      });
    }
    cleanText = cleanText.replace(match[0], '');
  }

  // Parse SLACK_LIST_ACTION blocks
  const slackListRegex = /\[SLACK_LIST_ACTION\]\s*\n([\s\S]*?)\[\/SLACK_LIST_ACTION\]/g;
  while ((match = slackListRegex.exec(text)) !== null) {
    const block = match[1] ?? '';
    const action = extractField(block, 'action') as 'create' | 'add_item' | 'update_item' | 'complete_item' | 'list' | undefined;
    if (action) {
      slackListActions.push({
        action,
        title: extractField(block, 'title'),
        listId: extractField(block, 'list_id'),
        itemId: extractField(block, 'item_id'),
        description: extractField(block, 'description'),
      });
    }
    cleanText = cleanText.replace(match[0], '');
  }

  // Parse METADATA_ACTION blocks
  const metadataRegex = /\[METADATA_ACTION\]\s*\n([\s\S]*?)\[\/METADATA_ACTION\]/g;
  while ((match = metadataRegex.exec(text)) !== null) {
    const block = match[1] ?? '';
    const action = extractField(block, 'action') as 'read' | undefined;
    if (action) {
      metadataActions.push({
        action,
        channel: extractField(block, 'channel'),
        timestamp: extractField(block, 'timestamp'),
      });
    }
    cleanText = cleanText.replace(match[0], '');
  }

  // Parse CALL_ACTION blocks
  const callRegex = /\[CALL_ACTION\]\s*\n([\s\S]*?)\[\/CALL_ACTION\]/g;
  while ((match = callRegex.exec(text)) !== null) {
    const block = match[1] ?? '';
    const action = extractField(block, 'action') as 'create' | 'end' | 'info' | 'update' | undefined;
    if (action) {
      callActions.push({
        action,
        title: extractField(block, 'title'),
        channel: extractField(block, 'channel'),
        callId: extractField(block, 'call_id'),
        joinUrl: extractField(block, 'join_url'),
      });
    }
    cleanText = cleanText.replace(match[0], '');
  }

  // Parse MEETING_ACTION blocks
  const meetingRegex = /\[MEETING_ACTION\]\s*\n([\s\S]*?)\[\/MEETING_ACTION\]/g;
  while ((match = meetingRegex.exec(text)) !== null) {
    const block = match[1] ?? '';
    const action = extractField(block, 'action') as 'create' | 'start' | 'end' | 'agenda' | 'minutes' | undefined;
    if (action) {
      meetingActions.push({
        action,
        title: extractField(block, 'title'),
        channel: extractField(block, 'channel'),
        meetingId: extractField(block, 'meeting_id'),
        content: extractField(block, 'content'),
      });
    }
    cleanText = cleanText.replace(match[0], '');
  }

  // Parse WORKFLOW_ACTION blocks
  const workflowRegex = /\[WORKFLOW_ACTION\]\s*\n([\s\S]*?)\[\/WORKFLOW_ACTION\]/g;
  while ((match = workflowRegex.exec(text)) !== null) {
    const block = match[1] ?? '';
    const action = extractField(block, 'action') as 'list' | 'create' | 'delete' | 'run' | undefined;
    if (action) {
      workflowActions.push({
        action,
        triggerId: extractField(block, 'trigger_id'),
        workflowId: extractField(block, 'workflow_id'),
        name: extractField(block, 'name'),
      });
    }
    cleanText = cleanText.replace(match[0], '');
  }

  // Parse REPORT_ACTION blocks
  const reportRegex = /\[REPORT_ACTION\]\s*\n([\s\S]*?)\[\/REPORT_ACTION\]/g;
  while ((match = reportRegex.exec(text)) !== null) {
    const block = match[1] ?? '';
    const action = extractField(block, 'action') as 'setup' | 'list' | 'run' | 'delete' | undefined;
    if (action) {
      reportActions.push({
        action,
        name: extractField(block, 'name'),
        channel: extractField(block, 'channel'),
        cronExpression: extractField(block, 'cron_expression'),
        reportPrompt: extractField(block, 'report_prompt'),
      });
    }
    cleanText = cleanText.replace(match[0], '');
  }

  // Parse KNOWLEDGE_ACTION blocks
  const knowledgeRegex = /\[KNOWLEDGE_ACTION\]\s*\n([\s\S]*?)\[\/KNOWLEDGE_ACTION\]/g;
  while ((match = knowledgeRegex.exec(text)) !== null) {
    const block = match[1] ?? '';
    const action = extractField(block, 'action') as 'create' | 'build' | 'search' | 'add_entry' | 'delete' | undefined;
    if (action) {
      knowledgeActions.push({
        action,
        kbName: extractField(block, 'kb_name'),
        question: extractField(block, 'question'),
        answer: extractField(block, 'answer'),
        query: extractField(block, 'query'),
      });
    }
    cleanText = cleanText.replace(match[0], '');
  }

  // Parse INCIDENT_ACTION blocks
  const incidentRegex = /\[INCIDENT_ACTION\]\s*\n([\s\S]*?)\[\/INCIDENT_ACTION\]/g;
  while ((match = incidentRegex.exec(text)) !== null) {
    const block = match[1] ?? '';
    const action = extractField(block, 'action') as 'create' | 'update_status' | 'add_note' | 'resolve' | 'list' | undefined;
    if (action) {
      incidentActions.push({
        action,
        title: extractField(block, 'title'),
        severity: extractField(block, 'severity'),
        incidentId: extractField(block, 'incident_id'),
        status: extractField(block, 'status'),
        content: extractField(block, 'content'),
        oncallGroup: extractField(block, 'oncall_group'),
      });
    }
    cleanText = cleanText.replace(match[0], '');
  }

  // Clean up extra whitespace
  cleanText = cleanText.replace(/\n{3,}/g, '\n\n').trim();

  return { cleanText, newMemories, profileUpdates, scheduleActions, canvasActions, scheduledMessages, bookmarkActions, listActions, modelActions, reactionActions, scheduledMessageActions, reminderActions, addReactions, pinActions, emojiActions, channelActions, unfurlActions, broadcastActions, slackListActions, metadataActions, callActions, meetingActions, workflowActions, reportActions, knowledgeActions, incidentActions };
}

function extractField(block: string, fieldName: string): string | undefined {
  const regex = new RegExp(`^${fieldName}:\\s*(.+)$`, 'mi');
  const match = regex.exec(block);
  return match?.[1]?.trim() || undefined;
}

function extractMultilineField(block: string, fieldName: string): string | undefined {
  const regex = new RegExp(`^${fieldName}:\\s*(.+(?:\\n(?!\\w+:).+)*)`, 'mi');
  const match = regex.exec(block);
  return match?.[1]?.trim() || undefined;
}
