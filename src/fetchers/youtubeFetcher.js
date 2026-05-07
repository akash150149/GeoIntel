const { google } = require('googleapis');
require('dotenv').config();

const youtube = google.youtube({
  version: 'v3',
  auth: process.env.YOUTUBE_API_KEY
});

// Add relevant UPSC/Geopolitics YouTube channel IDs here
const CHANNELS = [
  { name: 'StudyIQ IAS', id: 'UCrC8mOqJQpoB7NuIM83ROgw' }, // Study IQ IAS Channel ID
  // { name: 'Sansad TV', id: 'UCm7lCqXmQ3fT8h8zVnZqH8A' }, // Example for later
];

const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;

async function fetchYouTubeVideos() {
  const recentVideos = [];
  const publishedAfter = new Date(Date.now() - TWENTY_FOUR_HOURS).toISOString();

  console.log('Fetching YouTube videos...');

  if (!process.env.YOUTUBE_API_KEY) {
    console.warn('No YOUTUBE_API_KEY found, skipping YouTube fetch.');
    return [];
  }

  for (const channel of CHANNELS) {
    try {
      const response = await youtube.search.list({
        part: 'snippet',
        channelId: channel.id,
        order: 'date',
        publishedAfter: publishedAfter,
        maxResults: 10,
        type: 'video'
      });

      const videos = response.data.items || [];

      for (const video of videos) {
        recentVideos.push({
          source: channel.name,
          title: video.snippet.title,
          link: `https://www.youtube.com/watch?v=${video.id.videoId}`,
          contentSnippet: video.snippet.description,
          pubDate: video.snippet.publishedAt
        });
      }
    } catch (error) {
      console.error(`Error fetching videos from ${channel.name}:`, error.message);
    }
  }

  console.log(`Found ${recentVideos.length} recent videos from YouTube.`);
  return recentVideos;
}

module.exports = { fetchYouTubeVideos };
