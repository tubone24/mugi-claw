import { nanoid } from 'nanoid';
import { getDb } from '../db/database.js';

export interface UnfurlPattern {
  id: string;
  pattern: string;
  domain: string;
  template: string;
  enabled: boolean;
  createdBy: string;
  createdAt: string;
}

export class UnfurlStore {
  getAll(): UnfurlPattern[] {
    const rows = getDb().prepare('SELECT * FROM unfurl_patterns ORDER BY created_at DESC').all() as Record<string, unknown>[];
    return rows.map(this.rowToPattern);
  }

  getEnabled(): UnfurlPattern[] {
    const rows = getDb().prepare('SELECT * FROM unfurl_patterns WHERE enabled = 1 ORDER BY created_at DESC').all() as Record<string, unknown>[];
    return rows.map(this.rowToPattern);
  }

  getByDomain(domain: string): UnfurlPattern[] {
    const rows = getDb().prepare('SELECT * FROM unfurl_patterns WHERE domain = ? AND enabled = 1').all(domain) as Record<string, unknown>[];
    return rows.map(this.rowToPattern);
  }

  create(data: { pattern: string; domain: string; template: string; createdBy: string }): UnfurlPattern {
    const id = nanoid();
    getDb().prepare(
      'INSERT INTO unfurl_patterns (id, pattern, domain, template, enabled, created_by) VALUES (?, ?, ?, ?, 1, ?)'
    ).run(id, data.pattern, data.domain, data.template, data.createdBy);
    return this.get(id)!;
  }

  get(id: string): UnfurlPattern | null {
    const row = getDb().prepare('SELECT * FROM unfurl_patterns WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return row ? this.rowToPattern(row) : null;
  }

  delete(id: string): boolean {
    const result = getDb().prepare('DELETE FROM unfurl_patterns WHERE id = ?').run(id);
    return result.changes > 0;
  }

  deleteByDomain(domain: string): boolean {
    const result = getDb().prepare('DELETE FROM unfurl_patterns WHERE domain = ?').run(domain);
    return result.changes > 0;
  }

  private rowToPattern(row: Record<string, unknown>): UnfurlPattern {
    return {
      id: row['id'] as string,
      pattern: row['pattern'] as string,
      domain: row['domain'] as string,
      template: row['template'] as string,
      enabled: (row['enabled'] as number) === 1,
      createdBy: row['created_by'] as string,
      createdAt: row['created_at'] as string,
    };
  }
}
