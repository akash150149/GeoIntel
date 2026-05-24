/**
 * One-time migration script: imports all existing JSON archive files into SQLite.
 * Run with: npm run migrate
 *
 * - Reads every brief-YYYY-MM-DD.json from data/archive/
 * - Inserts each as a row into the 'briefs' table (skipping duplicates)
 * - Moves processed JSON files to data/archive/legacy/ as a backup
 */

const fs = require('fs');
const path = require('path');
const { insertBrief } = require('./queries');

const ARCHIVE_DIR = path.join(__dirname, '../../data/archive');
const LEGACY_DIR = path.join(__dirname, '../../data/archive/legacy');

async function migrate() {
  console.log('🚀 Starting migration: JSON files → SQLite database\n');

  // Ensure legacy backup directory exists
  if (!fs.existsSync(LEGACY_DIR)) {
    fs.mkdirSync(LEGACY_DIR, { recursive: true });
    console.log(`📁 Created legacy backup directory: ${LEGACY_DIR}\n`);
  }

  if (!fs.existsSync(ARCHIVE_DIR)) {
    console.log('⚠️  No archive directory found. Nothing to migrate.');
    return;
  }

  const files = fs
    .readdirSync(ARCHIVE_DIR)
    .filter(f => f.endsWith('.json') && f.startsWith('brief-'));

  if (files.length === 0) {
    console.log('✅ No JSON files found to migrate. Database is already the source of truth.');
    return;
  }

  console.log(`📋 Found ${files.length} JSON file(s) to migrate:\n`);

  let successCount = 0;
  let skipCount = 0;
  let errorCount = 0;

  for (const file of files) {
    const filePath = path.join(ARCHIVE_DIR, file);

    try {
      const raw = fs.readFileSync(filePath, 'utf-8');
      const data = JSON.parse(raw);

      // Extract the YYYY-MM-DD portion from the stored ISO date
      const dateIso = data.date
        ? new Date(data.date).toISOString().split('T')[0]
        : file.replace('brief-', '').replace('.json', '');

      await insertBrief({
        date_iso: dateIso,
        display_date: data.displayDate || dateIso,
        html_output: data.htmlOutput || '',
        mermaid_code: data.mermaidCode || null,
        mind_map_url: data.mindMapImageUrl || null,
      });

      // Move the original JSON to legacy/ as a backup
      const legacyPath = path.join(LEGACY_DIR, file);
      fs.renameSync(filePath, legacyPath);

      console.log(`  ✅ Migrated: ${file} → legacy/${file}`);
      successCount++;
    } catch (err) {
      // If the error is a UNIQUE constraint violation, the brief is already in the DB
      if (err.message && err.message.includes('UNIQUE constraint failed')) {
        console.log(`  ⏭️  Skipped (already in DB): ${file}`);
        skipCount++;
      } else {
        console.error(`  ❌ Failed to migrate ${file}:`, err.message);
        errorCount++;
      }
    }
  }

  console.log('\n--- Migration Summary ---');
  console.log(`  ✅ Migrated : ${successCount}`);
  console.log(`  ⏭️  Skipped  : ${skipCount}`);
  console.log(`  ❌ Errors   : ${errorCount}`);
  console.log('\n🎉 Migration complete! The database is now the source of truth.');
  console.log(`   Old JSON files backed up to: ${LEGACY_DIR}`);

  process.exit(0);
}

migrate().catch(err => {
  console.error('💥 Migration crashed:', err);
  process.exit(1);
});
