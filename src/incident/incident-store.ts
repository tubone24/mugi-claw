import { nanoid } from 'nanoid';
import { getDb } from '../db/database.js';

export interface Incident {
  id: string;
  title: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  status: 'open' | 'investigating' | 'mitigated' | 'resolved';
  channelId?: string;
  incidentChannelId?: string;
  oncallGroup?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
}

export interface IncidentTimelineEntry {
  id: string;
  incidentId: string;
  entryType: 'status_change' | 'note' | 'action';
  content: string;
  createdBy: string;
  createdAt: string;
}

export class IncidentStore {
  // Incidents
  getAll(): Incident[] {
    const rows = getDb().prepare('SELECT * FROM incidents ORDER BY created_at DESC').all() as Record<string, unknown>[];
    return rows.map(this.rowToIncident);
  }

  get(id: string): Incident | null {
    const row = getDb().prepare('SELECT * FROM incidents WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return row ? this.rowToIncident(row) : null;
  }

  getOpen(): Incident[] {
    const rows = getDb().prepare(
      "SELECT * FROM incidents WHERE status != 'resolved' ORDER BY CASE severity WHEN 'critical' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END, created_at DESC"
    ).all() as Record<string, unknown>[];
    return rows.map(this.rowToIncident);
  }

  create(data: {
    title: string;
    severity: 'critical' | 'high' | 'medium' | 'low';
    channelId?: string;
    incidentChannelId?: string;
    oncallGroup?: string;
    createdBy: string;
  }): Incident {
    const id = nanoid();
    getDb().prepare(
      'INSERT INTO incidents (id, title, severity, status, channel_id, incident_channel_id, oncall_group, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(id, data.title, data.severity, 'open', data.channelId ?? null, data.incidentChannelId ?? null, data.oncallGroup ?? null, data.createdBy);
    return this.get(id)!;
  }

  update(id: string, data: Partial<{
    status: 'open' | 'investigating' | 'mitigated' | 'resolved';
    incidentChannelId: string;
    resolvedAt: string;
  }>): boolean {
    const fields: string[] = [];
    const values: unknown[] = [];
    if (data.status !== undefined) { fields.push('status = ?'); values.push(data.status); }
    if (data.incidentChannelId !== undefined) { fields.push('incident_channel_id = ?'); values.push(data.incidentChannelId); }
    if (data.resolvedAt !== undefined) { fields.push('resolved_at = ?'); values.push(data.resolvedAt); }
    if (fields.length === 0) return false;
    fields.push("updated_at = datetime('now')");
    values.push(id);
    const result = getDb().prepare(`UPDATE incidents SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    return result.changes > 0;
  }

  // Timeline
  getTimeline(incidentId: string): IncidentTimelineEntry[] {
    const rows = getDb().prepare(
      'SELECT * FROM incident_timeline WHERE incident_id = ? ORDER BY created_at ASC'
    ).all(incidentId) as Record<string, unknown>[];
    return rows.map(this.rowToTimeline);
  }

  addTimelineEntry(data: {
    incidentId: string;
    entryType: 'status_change' | 'note' | 'action';
    content: string;
    createdBy: string;
  }): IncidentTimelineEntry {
    const id = nanoid();
    getDb().prepare(
      'INSERT INTO incident_timeline (id, incident_id, entry_type, content, created_by) VALUES (?, ?, ?, ?, ?)'
    ).run(id, data.incidentId, data.entryType, data.content, data.createdBy);
    return this.getTimelineEntry(id)!;
  }

  private getTimelineEntry(id: string): IncidentTimelineEntry | null {
    const row = getDb().prepare('SELECT * FROM incident_timeline WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return row ? this.rowToTimeline(row) : null;
  }

  private rowToIncident(row: Record<string, unknown>): Incident {
    return {
      id: row['id'] as string,
      title: row['title'] as string,
      severity: row['severity'] as 'critical' | 'high' | 'medium' | 'low',
      status: row['status'] as 'open' | 'investigating' | 'mitigated' | 'resolved',
      channelId: row['channel_id'] as string | undefined,
      incidentChannelId: row['incident_channel_id'] as string | undefined,
      oncallGroup: row['oncall_group'] as string | undefined,
      createdBy: row['created_by'] as string,
      createdAt: row['created_at'] as string,
      updatedAt: row['updated_at'] as string,
      resolvedAt: row['resolved_at'] as string | undefined,
    };
  }

  private rowToTimeline(row: Record<string, unknown>): IncidentTimelineEntry {
    return {
      id: row['id'] as string,
      incidentId: row['incident_id'] as string,
      entryType: row['entry_type'] as 'status_change' | 'note' | 'action',
      content: row['content'] as string,
      createdBy: row['created_by'] as string,
      createdAt: row['created_at'] as string,
    };
  }
}
