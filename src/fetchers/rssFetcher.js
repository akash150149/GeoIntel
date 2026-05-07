const Parser = require('rss-parser');
const parser = new Parser();

const RSS_FEEDS = [
  { name: 'Indian Express', url: 'https://indianexpress.com/feed/' },
  // Observer Research Foundation RSS
  { name: 'Observer Research Foundation', url: 'https://www.orfonline.org/rss/' },
  // Add more feeds here
];

const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;

async function fetchRSS() {
  const recentArticles = [];
  const now = Date.now();

  console.log('Fetching RSS feeds...');

  for (const feed of RSS_FEEDS) {
    try {
      const feedData = await parser.parseURL(feed.url);
      
      for (const item of feedData.items) {
        const pubDate = new Date(item.pubDate).getTime();
        
        // Filter for articles published in the last 24 hours
        if (now - pubDate <= TWENTY_FOUR_HOURS) {
          recentArticles.push({
            source: feed.name,
            title: item.title,
            link: item.link,
            contentSnippet: item.contentSnippet || item.content || '',
            pubDate: item.pubDate,
          });
        }
      }
    } catch (error) {
      console.error(`Error fetching feed from ${feed.name}:`, error.message);
    }
  }

  console.log(`Found ${recentArticles.length} recent articles from RSS.`);
  return recentArticles;
}

module.exports = { fetchRSS };
