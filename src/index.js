const cron = require('node-cron');
const { fetchRSS } = require('./fetchers/rssFetcher');
const { fetchYouTubeVideos } = require('./fetchers/youtubeFetcher');
const { fetchLocalFiles } = require('./fetchers/localFileFetcher');
const { summarizeNews } = require('./summarizer/aiSummarizer');
const { sendEmail } = require('./mailer/emailSender');
require('dotenv').config();

async function runPipeline() {
  console.log('--- Starting Daily UPSC News Aggregation Pipeline ---');
  
  try {
    // 1. Ingest Data (run concurrently)
    const [rssData, youtubeData, localData] = await Promise.all([
      fetchRSS(),
      fetchYouTubeVideos(),
      fetchLocalFiles()
    ]);

    // Combine all data
    const allData = [...rssData, ...youtubeData, ...localData];
    
    if (allData.length === 0) {
      console.log('No new data found today.');
      return;
    }

    // 2. AI Summarization
    const htmlSummary = await summarizeNews(allData);

    // 3. Email Delivery
    await sendEmail(htmlSummary);

    console.log('--- Pipeline Completed Successfully ---');
  } catch (error) {
    console.error('Pipeline failed:', error);
  }
}

// Check if running directly or via cron
const isManualRun = process.argv.includes('--run');

if (isManualRun) {
  // Run immediately
  runPipeline();
} else {
  // Schedule to run every day at 7:00 AM
  // Format: "minute hour dayOfMonth month dayOfWeek"
  console.log('Cron job scheduled: Script will run daily at 7:00 AM.');
  cron.schedule('0 7 * * *', () => {
    runPipeline();
  });
}
