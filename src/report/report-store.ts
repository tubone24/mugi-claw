import { nanoid } from 'nanoid';
import { getDb } from '../db/database.js';

export interface WeeklyReportConfig {
  id: string;
  name: string;
  channelId: string;
  cronExpression: string;
  reportPrompt: string;
  enabled: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export class ReportStore {
  getAll(): WeeklyReportConfig[] {
    const rows = getDb().prepare('SELECT * FROM weekly_report_configs ORDER BY created_at DESC').all() as Record<string, unknown>[];
    return rows.map(this.rowToConfig);
  }

  get(id: string): WeeklyReportConfig | null {
    const row = getDb().prepare('SELECT * FROM weekly_report_configs WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return row ? this.rowToConfig(row) : null;
  }

  getByName(name: string): WeeklyReportConfig | null {
    const row = getDb().prepare('SELECT * FROM weekly_report_configs WHERE name = ?').get(name) as Record<string, unknown> | undefined;
    return row ? this.rowToConfig(row) : null;
  }

  create(data: { name: string; channelId: string; cronExpression: string; reportPrompt: string; createdBy: string }): WeeklyReportConfig {
    const id = nanoid();
    getDb().prepare(
      'INSERT INTO weekly_report_configs (id, name, channel_id, cron_expression, report_prompt, enabled, created_by) VALUES (?, ?, ?, ?, ?, 1, ?)'
    ).run(id, data.name, data.channelId, data.cronExpression, data.reportPrompt, data.createdBy);
    return this.get(id)!;
  }

  update(id: string, data: Partial<{ name: string; cronExpression: string; reportPrompt: string; enabled: boolean }>): boolean {
    const fields: string[] = [];
    const values: unknown[] = [];
    if (data.name !== undefined) { fields.push('name = ?'); values.push(data.name); }
    if (data.cronExpression !== undefined) { fields.push('cron_expression = ?'); values.push(data.cronExpression); }
    if (data.reportPrompt !== undefined) { fields.push('report_prompt = ?'); values.push(data.reportPrompt); }
    if (data.enabled !== undefined) { fields.push('enabled = ?'); values.push(data.enabled ? 1 : 0); }
    if (fields.length === 0) return false;
    fields.push("updated_at = datetime('now')");
    values.push(id);
    const result = getDb().prepare(`UPDATE weekly_report_configs SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    return result.changes > 0;
  }

  delete(id: string): boolean {
    const result = getDb().prepare('DELETE FROM weekly_report_configs WHERE id = ?').run(id);
    return result.changes > 0;
  }

  private rowToConfig(row: Record<string, unknown>): WeeklyReportConfig {
    return {
      id: row['id'] as string,
      name: row['name'] as string,
      channelId: row['channel_id'] as string,
      cronExpression: row['cron_expression'] as string,
      reportPrompt: row['report_prompt'] as string,
      enabled: (row['enabled'] as number) === 1,
      createdBy: row['created_by'] as string,
      createdAt: row['created_at'] as string,
      updatedAt: row['updated_at'] as string,
    };
  }
}
