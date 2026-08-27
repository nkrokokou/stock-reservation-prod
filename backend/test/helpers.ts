import Database from 'better-sqlite3';
import type { Express } from 'express';
import { createApp } from '../src/app';
import { resetDatabase } from '../src/db/connection';

/**
 * Factory de test : base SQLite en mémoire réinitialisée à chaque test.
 */
export function buildTestContext(): { app: Express } {
  const db = new Database(':memory:');
  resetDatabase(db);
  return { app: createApp(db) };
}
