const { insertBrief } = require('./db/queries');

/**
 * Saves the daily brief into the SQLite database.
 * Replaces the old flat-file JSON approach.
 * (Old JSON files have been backed up to data/archive/legacy/)
 */
async function archiveDailyBrief({ htmlOutput, mermaidCode, mindMapImageUrl }) {
  const today = new Date();
  const dateIso = today.toISOString().split('T')[0]; // YYYY-MM-DD
  const displayDate = today.toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  try {
    await insertBrief({
      date_iso: dateIso,
      display_date: displayDate,
      html_output: htmlOutput,
      mermaid_code: mermaidCode || null,
      mind_map_url: mindMapImageUrl || null,
    });
    console.log(`✅ Daily brief for ${dateIso} archived to database.`);
  } catch (error) {
    console.error('❌ Failed to archive daily brief to database:', error.message);
  }
}

module.exports = { archiveDailyBrief };
