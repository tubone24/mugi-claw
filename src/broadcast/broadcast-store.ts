import { nanoid } from 'nanoid';
import { getDb } from '../db/database.js';

export interface BroadcastGroup {
  id: string;
  name: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface BroadcastGroupChannel {
  id: string;
  groupId: string;
  channelId: string;
  createdAt: string;
}

export class BroadcastStore {
  getAllGroups(): BroadcastGroup[] {
    const rows = getDb().prepare('SELECT * FROM broadcast_groups ORDER BY created_at DESC').all() as Record<string, unknown>[];
    return rows.map(this.rowToGroup);
  }

  getGroup(id: string): BroadcastGroup | null {
    const row = getDb().prepare('SELECT * FROM broadcast_groups WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return row ? this.rowToGroup(row) : null;
  }

  getGroupByName(name: string): BroadcastGroup | null {
    const row = getDb().prepare('SELECT * FROM broadcast_groups WHERE name = ?').get(name) as Record<string, unknown> | undefined;
    return row ? this.rowToGroup(row) : null;
  }

  createGroup(data: { name: string; createdBy: string }): BroadcastGroup {
    const id = nanoid();
    getDb().prepare(
      'INSERT INTO broadcast_groups (id, name, created_by) VALUES (?, ?, ?)'
    ).run(id, data.name, data.createdBy);
    return this.getGroup(id)!;
  }

  deleteGroup(id: string): boolean {
    const result = getDb().prepare('DELETE FROM broadcast_groups WHERE id = ?').run(id);
    return result.changes > 0;
  }

  getChannels(groupId: string): string[] {
    const rows = getDb().prepare(
      'SELECT channel_id FROM broadcast_group_channels WHERE group_id = ? ORDER BY created_at ASC'
    ).all(groupId) as Record<string, unknown>[];
    return rows.map(r => r['channel_id'] as string);
  }

  addChannel(groupId: string, channelId: string): void {
    const id = nanoid();
    getDb().prepare(
      'INSERT OR IGNORE INTO broadcast_group_channels (id, group_id, channel_id) VALUES (?, ?, ?)'
    ).run(id, groupId, channelId);
  }

  removeChannel(groupId: string, channelId: string): boolean {
    const result = getDb().prepare(
      'DELETE FROM broadcast_group_channels WHERE group_id = ? AND channel_id = ?'
    ).run(groupId, channelId);
    return result.changes > 0;
  }

  private rowToGroup(row: Record<string, unknown>): BroadcastGroup {
    return {
      id: row['id'] as string,
      name: row['name'] as string,
      createdBy: row['created_by'] as string,
      createdAt: row['created_at'] as string,
      updatedAt: row['updated_at'] as string,
    };
  }
}
