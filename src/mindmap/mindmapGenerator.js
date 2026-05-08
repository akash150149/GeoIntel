const axios = require('axios');

/**
 * Takes a Mermaid diagram string and converts it to a publicly accessible PNG image URL
 * using the free mermaid.ink service. No extra dependencies needed.
 */
async function generateMindMapImage(mermaidCode) {
  if (!mermaidCode || mermaidCode.trim() === '') {
    console.log('No mermaid code provided, skipping mind map generation.');
    return null;
  }

  try {
    // mermaid.ink accepts base64-encoded mermaid syntax and returns a rendered image
    const encoded = Buffer.from(mermaidCode.trim()).toString('base64');
    const imageUrl = `https://mermaid.ink/img/${encoded}`;

    // Verify the URL is accessible before embedding in email
    await axios.get(imageUrl, { timeout: 15000 });

    console.log('Mind map image generated successfully.');
    return imageUrl;
  } catch (error) {
    console.error('Failed to generate mind map image:', error.message);
    return null;
  }
}

module.exports = { generateMindMapImage };
