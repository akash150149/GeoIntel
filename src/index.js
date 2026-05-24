const cron = require('node-cron');
const { fetchRSS } = require('./fetchers/rssFetcher');
const { fetchYouTubeVideos } = require('./fetchers/youtubeFetcher');
const { fetchLocalFiles } = require('./fetchers/localFileFetcher');
const { summarizeNews } = require('./summarizer/aiSummarizer');
const { generateMindMapImage } = require('./mindmap/mindmapGenerator');
const { sendEmail } = require('./mailer/emailSender');
const { archiveDailyBrief } = require('./archiver');
require('dotenv').config();

async function runPipeline() {
  console.log('--- Starting Daily GeoPolitics Sentinel Pipeline ---');

  try {
    // 1. Ingest Data (run concurrently for speed)
    const [rssData, youtubeData, localData] = await Promise.all([
      fetchRSS(),
      fetchYouTubeVideos(),
      fetchLocalFiles()
    ]);

    // Combine all data sources
    const allData = [...rssData, ...youtubeData, ...localData];

    if (allData.length === 0) {
      console.log('No new data found today. Skipping email.');
      return;
    }

    // 2. AI Summarization — now returns both HTML summary AND mermaid diagram code
    const { htmlOutput, mermaidCode } = await summarizeNews(allData);

    // 3. Mind Map Generation — convert Mermaid syntax to a real image URL
    let mindMapImageUrl = null;
    if (mermaidCode) {
      mindMapImageUrl = await generateMindMapImage(mermaidCode);
    }

    // Archive the daily brief to SQLite database
    await archiveDailyBrief({ htmlOutput, mermaidCode, mindMapImageUrl });

    // 4. Email Delivery — send the rich newsletter with embedded mind map
    await sendEmail(htmlOutput, mindMapImageUrl);

    console.log('--- Pipeline Completed Successfully ---');
  } catch (error) {
    console.error('Pipeline failed:', error);
  }
}

// Check if running directly (manual test) or via scheduled cron
const isManualRun = process.argv.includes('--run');

if (isManualRun) {
  // Run immediately for testing
  runPipeline();
} else {
  // Schedule to run every day at 7:00 AM
  // Format: "minute hour * * *"
  console.log('⏰ GeoPolitics Sentinel is live. Script will run daily at 7:00 AM.');
  cron.schedule('0 7 * * *', () => {
    runPipeline();
  });
}
