import { Database } from "bun:sqlite";
import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

interface PoolConfig {
  maxConnections: number;
  dbPath: string;
}

class DatabasePool {
  private connections: Database[] = [];
  private available: Database[] = [];
  private config: PoolConfig;
  private schemaInitialized = false;

  constructor(config: PoolConfig) {
    this.config = config;
  }

  private createConnection(): Database {
    const db = new Database(this.config.dbPath);
    db.exec("PRAGMA foreign_keys = ON");

    if (!this.schemaInitialized) {
      const schemaPath = join(__dirname, "schema.sql");
      const schema = readFileSync(schemaPath, "utf-8");
      db.exec(schema);
      this.schemaInitialized = true;
    }

    return db;
  }

  acquire(): Database {
    if (this.available.length > 0) {
      return this.available.pop()!;
    }

    if (this.connections.length < this.config.maxConnections) {
      const conn = this.createConnection();
      this.connections.push(conn);
      return conn;
    }

    throw new Error(
      `Connection pool exhausted. Max connections: ${this.config.maxConnections}`
    );
  }

  release(conn: Database): void {
    if (this.connections.includes(conn)) {
      this.available.push(conn);
    }
  }

  closeAll(): void {
    for (const conn of this.connections) {
      conn.close();
    }
    this.connections = [];
    this.available = [];
    this.schemaInitialized = false;
  }

  get size(): number {
    return this.connections.length;
  }

  get availableCount(): number {
    return this.available.length;
  }
}

let pool: DatabasePool | null = null;
let singleDb: Database | null = null;
let currentDbPath: string | null = null;

export function initializePool(
  dbPath: string = "lemon-ai.db",
  maxConnections: number = 5
): DatabasePool {
  if (pool && currentDbPath === dbPath) {
    return pool;
  }

  if (pool) {
    pool.closeAll();
  }

  pool = new DatabasePool({ dbPath, maxConnections });
  currentDbPath = dbPath;
  return pool;
}

export function getPool(): DatabasePool {
  if (!pool) {
    throw new Error("Pool not initialized. Call initializePool() first.");
  }
  return pool;
}

export function getDatabase(): Database {
  if (!singleDb) {
    throw new Error(
      "Database not initialized. Call initializeSchema() first."
    );
  }
  return singleDb;
}

export function initializeSchema(dbPath: string = "lemon-ai.db"): void {
  if (singleDb && currentDbPath === dbPath) {
    return;
  }

  if (singleDb) {
    singleDb.close();
  }

  singleDb = new Database(dbPath);
  currentDbPath = dbPath;

  singleDb.exec("PRAGMA foreign_keys = ON");

  const schemaPath = join(__dirname, "schema.sql");
  const schema = readFileSync(schemaPath, "utf-8");

  singleDb.exec(schema);
}

export function closeDatabase(): void {
  if (singleDb) {
    singleDb.close();
    singleDb = null;
  }
  if (pool) {
    pool.closeAll();
    pool = null;
  }
  currentDbPath = null;
}

export function getDatabasePath(): string | null {
  return currentDbPath;
}

export { DatabasePool };
