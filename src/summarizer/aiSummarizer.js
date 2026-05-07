const { GoogleGenAI } = require('@google/genai');
require('dotenv').config();

// We will use gemini-2.5-flash as it's fast and has a huge context window
const MODEL_NAME = 'gemini-2.5-flash';

async function summarizeNews(articles) {
  if (!articles || articles.length === 0) {
    return "<p>No new updates found in the last 24 hours.</p>";
  }

  console.log('Sending data to Gemini API for summarization...');

  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is missing from environment variables.');
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  // Prepare the content for the prompt
  let promptText = `
You are an expert UPSC (Union Public Service Commission) mentor and news analyst.
Your task is to analyze the following news articles, video descriptions, and newspaper extracts from the last 24 hours.

Please provide a highly structured, well-formatted HTML email newsletter summarizing the key events.
The summary should be targeted towards UPSC aspirants.

Requirements for the output:
1. Use clean HTML (headings <h2>, <h3>, <ul>, <li>, <strong>, etc.). Do not wrap the output in markdown code blocks like \`\`\`html.
2. Group the news by relevant UPSC categories (e.g., International Relations, Economy, Science & Tech, Environment, National News).
3. For each item, provide a concise 2-3 sentence summary.
4. Include the source link for each item if available (make it a clickable link).
5. Append relevant tags to each news item (e.g., #Geopolitics, #SciTech).
6. If the input contains a full newspaper text, extract ONLY the most critical headlines and editorials relevant for UPSC and summarize them.

Here is the raw data:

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

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: promptText,
    });

    let htmlOutput = response.text;
    
    // Clean up markdown block if Gemini accidentally adds it
    if (htmlOutput.startsWith('\`\`\`html')) {
        htmlOutput = htmlOutput.replace(/\`\`\`html/g, '').replace(/\`\`\`/g, '');
    }

    console.log('Successfully generated summary.');
    return htmlOutput.trim();

  } catch (error) {
    console.error('Error during AI summarization:', error);
    throw error;
  }
}

module.exports = { summarizeNews };
