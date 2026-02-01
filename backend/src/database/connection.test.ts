import { describe, test, expect, afterAll, beforeAll, afterEach } from "bun:test";
import {
  getDatabase,
  closeDatabase,
  initializeSchema,
  initializePool,
  getPool,
} from "./connection";

const TEST_DB_PATH = ":memory:";
const TEST_POOL_DB_PATH = "./test-pool.db";

describe("Database Connection", () => {
  beforeAll(() => {
    initializeSchema(TEST_DB_PATH);
  });

  afterAll(() => {
    closeDatabase();
  });

  test("should connect to database", () => {
    const db = getDatabase();
    expect(db).toBeDefined();
    const result = db.prepare("SELECT 1 as test").get() as { test: number };
    expect(result.test).toBe(1);
  });

  test("should have conversations table", () => {
    const db = getDatabase();
    const tableExists = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='conversations'"
      )
      .get();
    expect(tableExists).toBeDefined();
  });

  test("should have messages table", () => {
    const db = getDatabase();
    const tableExists = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='messages'"
      )
      .get();
    expect(tableExists).toBeDefined();
  });

  test("should have memory table", () => {
    const db = getDatabase();
    const tableExists = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='memory'"
      )
      .get();
    expect(tableExists).toBeDefined();
  });

  test("should have tasks table", () => {
    const db = getDatabase();
    const tableExists = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='tasks'"
      )
      .get();
    expect(tableExists).toBeDefined();
  });

  test("should enable foreign keys", () => {
    const db = getDatabase();
    const result = db.prepare("PRAGMA foreign_keys").get() as {
      foreign_keys: number;
    };
    expect(result.foreign_keys).toBe(1);
  });
});
