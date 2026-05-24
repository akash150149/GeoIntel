const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');

const DB_DIR = path.join(__dirname, '../../data');
const DB_PATH = path.join(DB_DIR, 'sentinel.db');

// Ensure the data directory exists
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

let db = null;

/**
 * Run schema setup on first connection.
 * sql.js databases live in memory; we persist to disk after every write.
 */
function initializeSchema() {
  db.run(`
    CREATE TABLE IF NOT EXISTS briefs (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      date_iso      TEXT    NOT NULL UNIQUE,
      display_date  TEXT    NOT NULL,
      html_output   TEXT    NOT NULL,
      mermaid_code  TEXT,
      mind_map_url  TEXT,
      created_at    TEXT    DEFAULT (datetime('now'))
    );
  `);
  console.log('✅ Database schema initialized.');
}

/**
 * Persist the in-memory database to disk as a binary SQLite file.
 * Must be called after every write operation.
 */
function persistToDisk() {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

/**
 * Initializes the sql.js engine, loads the DB from disk if it exists,
 * and sets up the schema. Returns the ready db instance.
 */
async function getDb() {
  if (db) return db;

  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
    console.log('✅ Loaded existing database from:', DB_PATH);
  } else {
    db = new SQL.Database();
    console.log('✅ Created new in-memory database. Will persist to:', DB_PATH);
    initializeSchema();
    persistToDisk();
  }

  return db;
}

module.exports = { getDb, persistToDisk };
