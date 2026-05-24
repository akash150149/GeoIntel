const express = require('express');
const cors = require('cors');
const path = require('path');
const {
  getAllBriefs,
  getBriefByDate,
  getPaginatedBriefs,
  searchBriefs,
} = require('../db/queries');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

/**
 * GET /api/briefs
 * Returns a lightweight list of all briefs, sorted newest first.
 * Supports optional query params:
 *   ?page=1&limit=20  → paginated list
 *   ?q=India          → full-text search
 */
app.get('/api/briefs', async (req, res) => {
  try {
    const { page, limit, q } = req.query;

    // Full-text search mode
    if (q && q.trim()) {
      const results = await searchBriefs(q.trim());
      return res.json(results);
    }

    // Paginated mode
    if (page) {
      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
      const result = await getPaginatedBriefs(pageNum, limitNum);
      return res.json(result);
    }

    // Default: return all (lightweight fields)
    const briefs = await getAllBriefs();
    res.json(briefs);
  } catch (error) {
    console.error('Error fetching briefs:', error);
    res.status(500).json({ error: 'Failed to fetch briefs' });
  }
});

/**
 * GET /api/briefs/:dateIso
 * Returns the full content of a single brief by its YYYY-MM-DD date string.
 * e.g. GET /api/briefs/2026-05-23
 */
app.get('/api/briefs/:dateIso', async (req, res) => {
  try {
    const { dateIso } = req.params;
    const brief = await getBriefByDate(dateIso);

    if (!brief) {
      return res.status(404).json({ error: 'Brief not found' });
    }

    res.json(brief);
  } catch (error) {
    console.error('Error fetching brief:', error);
    res.status(500).json({ error: 'Failed to fetch brief' });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Dashboard server running at http://localhost:${PORT}`);
});
