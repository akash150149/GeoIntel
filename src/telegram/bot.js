require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');
const { GoogleGenAI } = require('@google/genai');
const { getAllBriefs, getBriefByDate, searchBriefs, getPaginatedBriefs } = require('../db/queries');

const token = process.env.TELEGRAM_BOT_TOKEN;

if (!token) {
  console.error('TELEGRAM_BOT_TOKEN is not set in the environment variables.');
  process.exit(1);
}

const bot = new TelegramBot(token, { polling: true });

// Optional Access Control
const allowedUsers = process.env.ALLOWED_TELEGRAM_USERS 
  ? process.env.ALLOWED_TELEGRAM_USERS.split(',').map(id => id.trim()) 
  : [];

// Middleware to check access
function isAllowed(msg) {
  if (allowedUsers.length === 0 || (allowedUsers.length === 1 && allowedUsers[0] === '')) {
    return true; // Open to everyone if not set
  }

  const chatId = msg.chat.id.toString();
  const username = msg.chat.username ? msg.chat.username.toLowerCase() : '';
  const fromUsername = msg.from && msg.from.username ? msg.from.username.toLowerCase() : '';

  return allowedUsers.some(user => {
    const cleanUser = user.toLowerCase().replace(/^@/, '');
    return user === chatId || cleanUser === username || cleanUser === fromUsername;
  });
}

bot.on('message', async (msg) => {
  if (!isAllowed(msg)) {
    return bot.sendMessage(msg.chat.id, "Sorry, you are not authorized to use this bot.");
  }
  
  // Skip if it's a command, handled by specific handlers
  if (msg.text && msg.text.startsWith('/')) {
    return;
  }

  // Interactive Query (Natural Language)
  const chatId = msg.chat.id;
  const userText = msg.text;

  if (!userText) return;

  bot.sendMessage(chatId, "🤔 Analyzing the archives to answer your question...");

  try {
    // Fetch latest 3 briefs as context
    const recentBriefs = await getPaginatedBriefs(1, 3);
    let contextText = "Recent Geopolitical News Context:\n\n";
    
    // We only have lightweight briefs from getPaginatedBriefs, we need full content for context
    for (const brief of recentBriefs.briefs) {
      const fullBrief = await getBriefByDate(brief.date_iso);
      if (fullBrief) {
         contextText += `--- Date: ${fullBrief.date_iso} ---\n`;
         // We strip HTML tags roughly for context to save tokens and prevent confusion
         contextText += fullBrief.html_output.replace(/<[^>]+>/g, ' ').substring(0, 3000) + '\n\n';
      }
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const prompt = `You are GeoPolitics Sentinel, an expert UPSC mentor and geopolitical analyst. 
Use the following recent news archives as context to answer the user's question. 
Keep your answer concise, analytical, and relevant to UPSC examination.

Context:
${contextText}

User Question: ${userText}`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    await bot.sendMessage(chatId, response.text, { parse_mode: 'Markdown' });
  } catch (error) {
    console.error('Interactive query error:', error);
    bot.sendMessage(chatId, "⚠️ Failed to process your query using the AI.");
  }
});

// /start command
bot.onText(/\/start/, (msg) => {
  if (!isAllowed(msg)) return;
  const chatId = msg.chat.id;
  const welcomeText = `🌍 Welcome to **GeoPolitics Sentinel Bot**!

I can help you review your daily geopolitical briefs and answer interactive questions.

**Commands:**
/today - Get today's daily brief
/date YYYY-MM-DD - Get brief for a specific date
/search <keyword> - Search the archives
/help - Show this message

Or just **type a question** (e.g., "What is the impact of recent US elections on India?") and I will analyze recent news to answer you!`;

  bot.sendMessage(chatId, welcomeText, { parse_mode: 'Markdown' });
});

bot.onText(/\/help/, (msg) => {
  if (!isAllowed(msg)) return;
  bot.sendMessage(msg.chat.id, "Use /today, /date YYYY-MM-DD, /search <keyword> or ask a natural language question.");
});

// /today command
bot.onText(/\/today/, async (msg) => {
  if (!isAllowed(msg)) return;
  const chatId = msg.chat.id;
  
  // Date formatted to YYYY-MM-DD local time
  const today = new Date();
  const dateIso = today.toISOString().split('T')[0];

  await sendBrief(chatId, dateIso);
});

// /date command
bot.onText(/\/date (.+)/, async (msg, match) => {
  if (!isAllowed(msg)) return;
  const chatId = msg.chat.id;
  const dateIso = match[1].trim();

  await sendBrief(chatId, dateIso);
});

// /search command
bot.onText(/\/search (.+)/, async (msg, match) => {
  if (!isAllowed(msg)) return;
  const chatId = msg.chat.id;
  const query = match[1].trim();

  try {
    const results = await searchBriefs(query);
    if (results.length === 0) {
      return bot.sendMessage(chatId, `No results found for "${query}".`);
    }

    let responseText = `🔍 Found ${results.length} result(s) for "${query}":\n\n`;
    // limit to top 10 results
    results.slice(0, 10).forEach(r => {
      responseText += `- **${r.date_iso}**: Use /date ${r.date_iso} to view.\n`;
    });

    bot.sendMessage(chatId, responseText, { parse_mode: 'Markdown' });
  } catch (error) {
    console.error('Search error:', error);
    bot.sendMessage(chatId, "⚠️ Error performing search.");
  }
});

/**
 * Helper to fetch and send a brief to Telegram
 */
async function sendBrief(chatId, dateIso) {
  try {
    const brief = await getBriefByDate(dateIso);
    if (!brief) {
      return bot.sendMessage(chatId, `No brief found for date: ${dateIso}`);
    }

    // Telegram has a 4096 char limit for messages. We strip HTML to markdown somewhat loosely.
    let textBody = brief.html_output
      .replace(/<h1>(.*?)<\/h1>/gi, '*$1*\n')
      .replace(/<h2>(.*?)<\/h2>/gi, '\n**$1**\n')
      .replace(/<h3>(.*?)<\/h3>/gi, '\n*$1*\n')
      .replace(/<li>(.*?)<\/li>/gi, '- $1\n')
      .replace(/<br\s*[\/]?>/gi, '\n')
      .replace(/<[^>]+>/g, '') // remove remaining HTML
      .trim();

    // Send the mind map first if it exists
    if (brief.mind_map_url) {
      await bot.sendPhoto(chatId, brief.mind_map_url, { caption: `Mind Map for ${dateIso}` });
    }

    // Send the text in chunks if it exceeds Telegram limits
    const MAX_LEN = 4000;
    for (let i = 0; i < textBody.length; i += MAX_LEN) {
      await bot.sendMessage(chatId, textBody.substring(i, i + MAX_LEN));
    }

  } catch (error) {
    console.error('Error sending brief:', error);
    bot.sendMessage(chatId, "⚠️ Failed to fetch the brief.");
  }
}

console.log('🤖 GeoPolitics Sentinel Telegram Bot is running...');
