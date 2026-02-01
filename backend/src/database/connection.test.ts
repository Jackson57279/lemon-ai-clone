import {
  describe,
  test,
  expect,
  afterAll,
  beforeAll,
  afterEach,
} from "bun:test";
import { unlinkSync } from "fs";
import {
  getDatabase,
  closeDatabase,
  initializeSchema,
  initializePool,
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

describe("Database Connection Pool", () => {
  afterEach(() => {
    closeDatabase();
    try {
      unlinkSync(TEST_POOL_DB_PATH);
    } catch {
      /* File doesn't exist, ignore */
    }
  });

  test("should initialize pool with default max connections", () => {
    const pool = initializePool(TEST_POOL_DB_PATH);
    expect(pool).toBeDefined();
    expect(pool.size).toBe(0);
  });

  test("should acquire and release connections", () => {
    const pool = initializePool(TEST_POOL_DB_PATH, 3);

    const conn1 = pool.acquire();
    expect(conn1).toBeDefined();
    expect(pool.size).toBe(1);
    expect(pool.availableCount).toBe(0);

    pool.release(conn1);
    expect(pool.availableCount).toBe(1);

    const conn2 = pool.acquire();
    expect(conn2).toBe(conn1);
    expect(pool.size).toBe(1);
  });

  test("should create multiple connections up to max", () => {
    const pool = initializePool(TEST_POOL_DB_PATH, 3);

    const conn1 = pool.acquire();
    const conn2 = pool.acquire();
    const conn3 = pool.acquire();

    expect(pool.size).toBe(3);
    expect(conn1).not.toBe(conn2);
    expect(conn2).not.toBe(conn3);
  });

  test("should throw error when pool exhausted", () => {
    const pool = initializePool(TEST_POOL_DB_PATH, 2);

    pool.acquire();
    pool.acquire();

    expect(() => pool.acquire()).toThrow("Connection pool exhausted");
  });

  test("should execute queries on pooled connections", () => {
    const pool = initializePool(TEST_POOL_DB_PATH, 2);

    const conn = pool.acquire();
    const result = conn.prepare("SELECT 1 as value").get() as { value: number };
    expect(result.value).toBe(1);

    pool.release(conn);
  });

  test("should have tables on pooled connections", () => {
    const pool = initializePool(TEST_POOL_DB_PATH, 2);

    const conn = pool.acquire();
    const tables = conn
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
      )
      .all() as { name: string }[];

    const tableNames = tables.map((t) => t.name);
    expect(tableNames).toContain("conversations");
    expect(tableNames).toContain("messages");
    expect(tableNames).toContain("memory");
    expect(tableNames).toContain("tasks");

    pool.release(conn);
  });
});
