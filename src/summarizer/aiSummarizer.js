const { GoogleGenAI } = require('@google/genai');
require('dotenv').config();

// We will use gemini-2.5-flash as it's fast and has a huge context window
const MODEL_NAME = 'gemini-2.5-flash';
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 10000; // Wait 10 seconds before retrying

/**
 * Utility: waits for a given number of milliseconds.
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Parses the raw Gemini output which contains two clearly marked sections:
 * 1. The HTML newsletter summary
 * 2. The Mermaid diagram code
 */
function parseGeminiOutput(rawText) {
  const htmlMatch = rawText.match(/###HTML_START###([\s\S]*?)###HTML_END###/);
  const mermaidMatch = rawText.match(/###MERMAID_START###([\s\S]*?)###MERMAID_END###/);

  let htmlOutput = htmlMatch ? htmlMatch[1].trim() : rawText.trim();
  let mermaidCode = mermaidMatch ? mermaidMatch[1].trim() : null;

  // Clean up markdown code fences if Gemini wraps them
  htmlOutput = htmlOutput.replace(/```html/g, '').replace(/```/g, '').trim();
  if (mermaidCode) {
    mermaidCode = mermaidCode.replace(/```mermaid/g, '').replace(/```/g, '').trim();
  }

  return { htmlOutput, mermaidCode };
}

async function summarizeNews(articles) {
  if (!articles || articles.length === 0) {
    return { htmlOutput: '<p>No new updates found in the last 24 hours.</p>', mermaidCode: null };
  }

  console.log('Sending data to Gemini API for summarization...');

  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is missing from environment variables.');
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  // Prepare the content for the prompt
  let promptText = `
You are an expert UPSC (Union Public Service Commission) mentor, news analyst, and geopolitical strategist.
Your task is to analyze the following news articles, video descriptions, and newspaper extracts from the last 24 hours.

You MUST produce TWO clearly separate sections in your response, marked exactly as shown below.

=== SECTION 1: HTML NEWSLETTER ===
###HTML_START###
Provide a highly structured, well-formatted HTML email newsletter. Requirements:
1. Use clean HTML (h2, h3, ul, li, strong, a tags etc.). Do NOT wrap in markdown code blocks.
2. Group news by UPSC categories: International Relations, Economy, Science & Tech, Environment, National News.
3. For each item, write a concise 2-3 sentence summary.
4. Include the source link as a clickable anchor tag.
5. Append relevant tags to each item (e.g., #Geopolitics, #SciTech, #Economy, #CurrentAffairs).
6. If a full newspaper text is provided, extract ONLY the most critical UPSC-relevant headlines and editorials.
###HTML_END###

=== SECTION 2: GEOPOLITICAL MIND MAP ===
###MERMAID_START###
Analyze the top 5-7 most significant geopolitical or economic events from today's news.
Create a Mermaid.js mind map diagram that visually shows HOW these events are interconnected.
Show cause-and-effect, regional impacts, and global ripple effects.
Use the "graph TD" (top-down) format. Label nodes clearly and concisely.
IMPORTANT: Output ONLY valid Mermaid syntax. Do NOT include any explanation text or markdown fences.
Example format:
graph TD
    A[Event: China Tensions] --> B[Impact: Indian Trade]
    A --> C[Impact: Global Oil Prices]
    B --> D[Effect: Rupee Depreciation]
###MERMAID_END###

Here is the raw news data:

`;

  articles.forEach((item, index) => {
    // We truncate contentSnippet slightly if it's not a local file to save some tokens,
    // though Gemini 2.5 Flash can handle a lot. Local files (like PDFs) are passed fully.
    const snippet = item.source.startsWith('Local File')
      ? item.contentSnippet
      : item.contentSnippet.substring(0, 5000);

    promptText += `
--- Item ${index + 1} ---
Source: ${item.source}
Title: ${item.title}
Link: ${item.link}
Content: ${snippet}
`;
  });

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: promptText,
      });

      const rawText = response.text;
      const { htmlOutput, mermaidCode } = parseGeminiOutput(rawText);

      console.log('Successfully generated summary and mind map diagram code.');
      return { htmlOutput, mermaidCode };

    } catch (error) {
      const is503 = error?.status === 503 || error?.message?.includes('503');

      if (is503 && attempt < MAX_RETRIES) {
        const waitSeconds = (RETRY_DELAY_MS * attempt) / 1000;
        console.warn(`Gemini API overloaded (503). Retrying in ${waitSeconds}s... (Attempt ${attempt}/${MAX_RETRIES})`);
        await sleep(RETRY_DELAY_MS * attempt); // Exponential backoff: 10s, 20s, 30s
      } else {
        console.error(`AI summarization failed after ${attempt} attempt(s):`, error.message);
        throw error;
      }
    }
  }
}

module.exports = { summarizeNews };
