const fs = require('fs');
const path = require('path');
const pdf = require('pdf-parse');

const DATA_DIR = path.join(__dirname, '../../data/the_hindu');

/**
 * Extracts text from the files inside the data/the_hindu directory.
 * Assumes files drop in there are either PDFs or text files.
 */
async function fetchLocalFiles() {
  console.log('Checking for local newspaper files...');
  
  if (!fs.existsSync(DATA_DIR)) {
    console.log('Local directory not found, skipping local files.');
    return [];
  }

  const files = fs.readdirSync(DATA_DIR);
  const processedFiles = [];

  for (const file of files) {
    if (file === 'README.md') continue;

    const filePath = path.join(DATA_DIR, file);
    const stat = fs.statSync(filePath);

    // Skip directories
    if (stat.isDirectory()) continue;

    try {
      let content = '';

      if (file.toLowerCase().endsWith('.pdf')) {
        const dataBuffer = fs.readFileSync(filePath);
        const data = await pdf(dataBuffer);
        content = data.text;
      } else if (file.toLowerCase().endsWith('.txt')) {
        content = fs.readFileSync(filePath, 'utf8');
      } else {
        console.log(`Skipping unsupported file type: ${file}`);
        continue;
      }

      // Truncate if it's too massive, as Gemini has a large but finite context limit.
      // Usually, a full newspaper might be ~100k-200k tokens. 
      // We'll pass the full text, but let's keep track of it.
      processedFiles.push({
        source: `Local File: ${file}`,
        title: file,
        link: 'Local File',
        contentSnippet: content, // We will pass this to AI
        pubDate: new Date().toISOString()
      });
      
      console.log(`Successfully processed local file: ${file}`);
      
    } catch (error) {
      console.error(`Failed to process local file ${file}:`, error);
    }
  }

  return processedFiles;
}

module.exports = { fetchLocalFiles };
