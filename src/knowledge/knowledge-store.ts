import { nanoid } from 'nanoid';
import { getDb } from '../db/database.js';

export interface KnowledgeBase {
  id: string;
  name: string;
  description?: string;
  channelId: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeEntry {
  id: string;
  kbId: string;
  question: string;
  answer: string;
  source?: string;
  createdAt: string;
  updatedAt: string;
}

export class KnowledgeStore {
  // Knowledge Bases
  getAllBases(): KnowledgeBase[] {
    const rows = getDb().prepare('SELECT * FROM knowledge_bases ORDER BY created_at DESC').all() as Record<string, unknown>[];
    return rows.map(this.rowToBase);
  }

  getBase(id: string): KnowledgeBase | null {
    const row = getDb().prepare('SELECT * FROM knowledge_bases WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return row ? this.rowToBase(row) : null;
  }

  getBaseByName(name: string): KnowledgeBase | null {
    const row = getDb().prepare('SELECT * FROM knowledge_bases WHERE name = ?').get(name) as Record<string, unknown> | undefined;
    return row ? this.rowToBase(row) : null;
  }

  createBase(data: { name: string; description?: string; channelId: string; createdBy: string }): KnowledgeBase {
    const id = nanoid();
    getDb().prepare(
      'INSERT INTO knowledge_bases (id, name, description, channel_id, created_by) VALUES (?, ?, ?, ?, ?)'
    ).run(id, data.name, data.description ?? null, data.channelId, data.createdBy);
    return this.getBase(id)!;
  }

  deleteBase(id: string): boolean {
    const result = getDb().prepare('DELETE FROM knowledge_bases WHERE id = ?').run(id);
    return result.changes > 0;
  }

  // Knowledge Entries
  getEntries(kbId: string): KnowledgeEntry[] {
    const rows = getDb().prepare(
      'SELECT * FROM knowledge_entries WHERE kb_id = ? ORDER BY created_at DESC'
    ).all(kbId) as Record<string, unknown>[];
    return rows.map(this.rowToEntry);
  }

  getEntry(id: string): KnowledgeEntry | null {
    const row = getDb().prepare('SELECT * FROM knowledge_entries WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return row ? this.rowToEntry(row) : null;
  }

  searchEntries(kbId: string, query: string): KnowledgeEntry[] {
    const rows = getDb().prepare(
      'SELECT * FROM knowledge_entries WHERE kb_id = ? AND (question LIKE ? OR answer LIKE ?) ORDER BY created_at DESC'
    ).all(kbId, `%${query}%`, `%${query}%`) as Record<string, unknown>[];
    return rows.map(this.rowToEntry);
  }

  createEntry(data: { kbId: string; question: string; answer: string; source?: string }): KnowledgeEntry {
    const id = nanoid();
    getDb().prepare(
      'INSERT INTO knowledge_entries (id, kb_id, question, answer, source) VALUES (?, ?, ?, ?, ?)'
    ).run(id, data.kbId, data.question, data.answer, data.source ?? null);
    return this.getEntry(id)!;
  }

  deleteEntry(id: string): boolean {
    const result = getDb().prepare('DELETE FROM knowledge_entries WHERE id = ?').run(id);
    return result.changes > 0;
  }

  private rowToBase(row: Record<string, unknown>): KnowledgeBase {
    return {
      id: row['id'] as string,
      name: row['name'] as string,
      description: row['description'] as string | undefined,
      channelId: row['channel_id'] as string,
      createdBy: row['created_by'] as string,
      createdAt: row['created_at'] as string,
      updatedAt: row['updated_at'] as string,
    };
  }

  private rowToEntry(row: Record<string, unknown>): KnowledgeEntry {
    return {
      id: row['id'] as string,
      kbId: row['kb_id'] as string,
      question: row['question'] as string,
      answer: row['answer'] as string,
      source: row['source'] as string | undefined,
      createdAt: row['created_at'] as string,
      updatedAt: row['updated_at'] as string,
    };
  }
}
