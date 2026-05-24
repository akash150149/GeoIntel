const { getDb, persistToDisk } = require('./database');

/**
 * Insert a new daily brief into the database.
 * Skips gracefully if a brief for the same date already exists (UPSERT).
 *
 * @param {{ date_iso, display_date, html_output, mermaid_code, mind_map_url }} data
 */
async function insertBrief(data) {
  const db = await getDb();
  db.run(
    `INSERT OR REPLACE INTO briefs (date_iso, display_date, html_output, mermaid_code, mind_map_url)
     VALUES (?, ?, ?, ?, ?)`,
    [
      data.date_iso,
      data.display_date,
      data.html_output,
      data.mermaid_code || null,
      data.mind_map_url || null,
    ]
  );
  persistToDisk();
  console.log(`✅ Brief for ${data.date_iso} saved to database.`);
}

/**
 * Returns a lightweight list of all briefs (id, date_iso, display_date only)
 * ordered from newest to oldest — for the dashboard sidebar.
 */
async function getAllBriefs() {
  const db = await getDb();
  const result = db.exec(
    `SELECT id, date_iso, display_date, created_at
     FROM briefs
     ORDER BY date_iso DESC`
  );

  if (!result.length) return [];

  const { columns, values } = result[0];
  return values.map(row =>
    Object.fromEntries(columns.map((col, i) => [col, row[i]]))
  );
}

/**
 * Returns a single full brief by its YYYY-MM-DD date string.
 * Used by the dashboard to load a specific brief.
 *
 * @param {string} dateIso - e.g. "2026-05-23"
 */
async function getBriefByDate(dateIso) {
  const db = await getDb();
  const result = db.exec(
    `SELECT * FROM briefs WHERE date_iso = ?`,
    [dateIso]
  );

  if (!result.length || !result[0].values.length) return null;

  const { columns, values } = result[0];
  return Object.fromEntries(columns.map((col, i) => [col, values[0][i]]));
}

/**
 * Returns a single full brief by its integer ID.
 *
 * @param {number} id
 */
async function getBriefById(id) {
  const db = await getDb();
  const result = db.exec(
    `SELECT * FROM briefs WHERE id = ?`,
    [id]
  );

  if (!result.length || !result[0].values.length) return null;

  const { columns, values } = result[0];
  return Object.fromEntries(columns.map((col, i) => [col, values[0][i]]));
}

/**
 * Searches briefs by matching a text query against html_output using LIKE.
 * (sql.js doesn't support FTS5 natively, so we use case-insensitive LIKE.)
 *
 * @param {string} query
 */
async function searchBriefs(query) {
  const db = await getDb();
  const result = db.exec(
    `SELECT id, date_iso, display_date, created_at
     FROM briefs
     WHERE html_output LIKE ?
     ORDER BY date_iso DESC`,
    [`%${query}%`]
  );

  if (!result.length) return [];

  const { columns, values } = result[0];
  return values.map(row =>
    Object.fromEntries(columns.map((col, i) => [col, row[i]]))
  );
}

/**
 * Returns a paginated list of briefs for the dashboard sidebar.
 *
 * @param {number} page  - 1-indexed page number
 * @param {number} limit - items per page (default: 20)
 */
async function getPaginatedBriefs(page = 1, limit = 20) {
  const db = await getDb();
  const offset = (page - 1) * limit;

  const countResult = db.exec(`SELECT COUNT(*) FROM briefs`);
  const total = countResult[0]?.values[0][0] ?? 0;

  const result = db.exec(
    `SELECT id, date_iso, display_date, created_at
     FROM briefs
     ORDER BY date_iso DESC
     LIMIT ? OFFSET ?`,
    [limit, offset]
  );

  const briefs = result.length
    ? result[0].values.map(row =>
        Object.fromEntries(result[0].columns.map((col, i) => [col, row[i]]))
      )
    : [];

  return {
    briefs,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

module.exports = {
  insertBrief,
  getAllBriefs,
  getBriefByDate,
  getBriefById,
  searchBriefs,
  getPaginatedBriefs,
};
