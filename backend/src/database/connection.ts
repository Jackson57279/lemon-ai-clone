import { Database } from "bun:sqlite";
import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

let db: Database | null = null;
let currentDbPath: string | null = null;

export function getDatabase(): Database {
  if (!db) {
    throw new Error("Database not initialized. Call initializeSchema() first.");
  }
  return db;
}

export function initializeSchema(dbPath: string = "lemon-ai.db"): void {
  if (db && currentDbPath === dbPath) {
    return;
  }

  if (db) {
    db.close();
  }

  db = new Database(dbPath);
  currentDbPath = dbPath;

  db.exec("PRAGMA foreign_keys = ON");

  const schemaPath = join(__dirname, "schema.sql");
  const schema = readFileSync(schemaPath, "utf-8");

  db.exec(schema);
}

export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
    currentDbPath = null;
  }
}

export function getDatabasePath(): string | null {
  return currentDbPath;
}
