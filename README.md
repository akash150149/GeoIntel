# GeoPolitics Sentinel 🌍🛰️

**GeoPolitics Sentinel** is an automated, AI-powered news aggregator and analyst specifically designed for **UPSC aspirants** and students of International Relations. 

It automatically crawls the web for geopolitical developments, summarizes long-form content using cutting-edge AI, and delivers a structured daily brief directly to your email inbox every morning at 7:00 AM.

## 🚀 Key Features

- **Multi-Source Ingestion**:
  - **YouTube Integration**: Fetches the latest video insights from **Study IQ IAS** and other relevant channels.
  - **RSS Feed Crawler**: Automatically monitors sources like **Indian Express** and the **Observer Research Foundation (ORF)**.
  - **Local Newspaper Processing**: Supports manual ingestion of **The Hindu** newspaper. Just drop the daily PDF or Text file into the `data/the_hindu/` folder, and the AI will read and summarize it for you.
- **🗺️ AI-Generated Geopolitical Mind Maps**:
  - After reading all the news, Gemini generates a **Mermaid.js diagram** mapping how the day's events are interconnected (cause, effect, global ripple).
  - The diagram is automatically converted to a **real image** using the [mermaid.ink](https://mermaid.ink) service and embedded directly inside your email.
- **AI-Powered Intelligence**:
  - Uses **Google Gemini 2.5 Flash** for high-speed, deep-context summarization.
  - Automatically categorizes news into UPSC-relevant topics (International Relations, Economy, Sci-Tech, etc.).
  - Assigns strategic tags (e.g., `#Geopolitics`, `#ConstitutionalLaw`) for quick scanning.
- **Automated Delivery**:
  - Built-in **Cron Scheduling** (7:00 AM daily).
  - Premium styled HTML email template via **Resend API**.
- **Stateful Archiving & Dashboard**: Saves daily briefings locally as JSON and provides a stunning Express.js web dashboard to browse, search, and review past insights.
- **Privacy Focused**: No external database required; it runs completely locally.

## 🛠️ Tech Stack

- **Runtime**: Node.js
- **Intelligence**: Google Gemini AI (`@google/genai`)
- **Data Parsing**: `rss-parser`, `pdf-parse`, `googleapis`
- **Email Service**: Resend SDK
- **Automation**: `node-cron`
- **Process Management**: `dotenv`, `pm2` (recommended)

## ⚙️ Setup Instructions

1. **Clone the Repository**:
   ```bash
   cd ai-news
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   Create a `.env` file in the root directory (using `.env.example` as a template) and add your API keys:
   ```env
   YOUTUBE_API_KEY=your_key
   GEMINI_API_KEY=your_key
   RESEND_API_KEY=your_key
   RECIPIENT_EMAIL=your_email@gmail.com
   TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here
   ALLOWED_TELEGRAM_USERS=your_telegram_user_id_here
   ```

4. **Add Daily Newspaper**:
   Drop your daily newspaper PDF into `data/the_hindu/` before the scheduled run time.

## 🏃 Usage

### Manual/Development Run
To fetch news and send an email immediately:
```bash
npm run dev
```

### Start Scheduled Service
To start the daily 7:00 AM scheduler (keep the terminal open):
```bash
npm start
```

### 📊 Local Web Dashboard
To view your historical archives in a beautiful UI, start the web dashboard:
```bash
npm run dashboard
```
Then visit `http://localhost:3000` in your browser.

### 🤖 Telegram Bot
To run the interactive Telegram Bot as a separate process:
```bash
npm run bot
```

### Run in Background (Permanent)
To keep the service running even if you close your terminal or work on other projects:
```bash
# Install PM2 globally
npm install -g pm2

# Start the service
pm2 start src/index.js --name "geopolitics-sentinel"

# Start the Telegram Bot
pm2 start src/telegram/bot.js --name "geopolitics-bot"

# Ensure it starts on system reboot (optional)
pm2 save
```

## 📬 Future Roadmap
- [ ] Daily Podcast Generation (Audio brief)
- [ ] AI-Generated UPSC Prelims MCQs based on daily news
- [x] ~~Telegram Bot integration for interactive queries~~ ✅ Implemented
- [x] ~~Mind-map generation for complex geopolitical connections~~ ✅ Implemented

---
*Created with ❤️ for UPSC Aspirants.*
