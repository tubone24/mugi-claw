import { nanoid } from 'nanoid';
import { getDb } from '../db/database.js';

export interface Meeting {
  id: string;
  title: string;
  channelId: string;
  status: 'created' | 'active' | 'ended';
  callId?: string;
  agenda?: string;
  minutes?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  startedAt?: string;
  endedAt?: string;
}

export class MeetingStore {
  getAll(): Meeting[] {
    const rows = getDb().prepare('SELECT * FROM meetings ORDER BY created_at DESC').all() as Record<string, unknown>[];
    return rows.map(this.rowToMeeting);
  }

  get(id: string): Meeting | null {
    const row = getDb().prepare('SELECT * FROM meetings WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return row ? this.rowToMeeting(row) : null;
  }

  getByChannel(channelId: string): Meeting[] {
    const rows = getDb().prepare(
      'SELECT * FROM meetings WHERE channel_id = ? ORDER BY created_at DESC'
    ).all(channelId) as Record<string, unknown>[];
    return rows.map(this.rowToMeeting);
  }

  getActive(): Meeting[] {
    const rows = getDb().prepare(
      "SELECT * FROM meetings WHERE status = 'active' ORDER BY created_at DESC"
    ).all() as Record<string, unknown>[];
    return rows.map(this.rowToMeeting);
  }

  create(data: { title: string; channelId: string; agenda?: string; createdBy: string }): Meeting {
    const id = nanoid();
    getDb().prepare(
      'INSERT INTO meetings (id, title, channel_id, status, agenda, created_by) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(id, data.title, data.channelId, 'created', data.agenda ?? null, data.createdBy);
    return this.get(id)!;
  }

  update(id: string, data: Partial<{
    status: 'created' | 'active' | 'ended';
    callId: string;
    agenda: string;
    minutes: string;
    startedAt: string;
    endedAt: string;
  }>): boolean {
    const fields: string[] = [];
    const values: unknown[] = [];
    if (data.status !== undefined) { fields.push('status = ?'); values.push(data.status); }
    if (data.callId !== undefined) { fields.push('call_id = ?'); values.push(data.callId); }
    if (data.agenda !== undefined) { fields.push('agenda = ?'); values.push(data.agenda); }
    if (data.minutes !== undefined) { fields.push('minutes = ?'); values.push(data.minutes); }
    if (data.startedAt !== undefined) { fields.push('started_at = ?'); values.push(data.startedAt); }
    if (data.endedAt !== undefined) { fields.push('ended_at = ?'); values.push(data.endedAt); }
    if (fields.length === 0) return false;
    fields.push("updated_at = datetime('now')");
    values.push(id);
    const result = getDb().prepare(`UPDATE meetings SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    return result.changes > 0;
  }

  delete(id: string): boolean {
    const result = getDb().prepare('DELETE FROM meetings WHERE id = ?').run(id);
    return result.changes > 0;
  }

  private rowToMeeting(row: Record<string, unknown>): Meeting {
    return {
      id: row['id'] as string,
      title: row['title'] as string,
      channelId: row['channel_id'] as string,
      status: row['status'] as 'created' | 'active' | 'ended',
      callId: row['call_id'] as string | undefined,
      agenda: row['agenda'] as string | undefined,
      minutes: row['minutes'] as string | undefined,
      createdBy: row['created_by'] as string,
      createdAt: row['created_at'] as string,
      updatedAt: row['updated_at'] as string,
      startedAt: row['started_at'] as string | undefined,
      endedAt: row['ended_at'] as string | undefined,
    };
  }
}
