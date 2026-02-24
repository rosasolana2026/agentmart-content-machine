# Content Machine

**One input. Five platforms. Zero extra work.**

Feed it a topic, URL, or idea — Content Machine generates a full content suite: tweets, LinkedIn post, Instagram caption, newsletter section, and a video script. All at once, all in your brand voice.

---

## What It Does

| Output | Format |
|--------|--------|
| **Tweets** | 5 platform-ready tweets, varied formats |
| **LinkedIn** | 150–300 word post with hook + takeaway |
| **Newsletter** | 100–150 word "what I'm watching" section |
| **Video Script** | 60-second short-form script (TikTok/Reels/Shorts) |

**Pipeline:**
1. `scrape-trends.js` — pulls trending topics from Reddit, HackerNews, and Brave Search
2. `generate-content.js` — generates all content formats using Claude, guided by your brand voice config
3. `queue-content.js` — optional: queues content to your scheduler

All content is JSON-output to stdout for easy piping into any tool.

---

## Prerequisites

- Node.js 18+
- Anthropic API key ([get one](https://console.anthropic.com))
- Optional: Brave Search API key for better trend sourcing ([get one](https://api.search.brave.com))

---

## Installation

**Step 1: Clone the repo**
```bash
git clone https://github.com/rosasolana2026/agentmart-content-machine.git
cd agentmart-content-machine
```

**Step 2: Configure your brand voice**
```bash
cp examples/brand-voice.example.json brand-voice.json
# Edit brand-voice.json — this is the heart of the system
```

**Step 3: Run the pipeline**
```bash
export ANTHROPIC_API_KEY=your_key
export BRAVE_API_KEY=your_key  # optional

# Scrape trends → generate content (full pipeline)
node scripts/scrape-trends.js brand-voice.json | node scripts/generate-content.js brand-voice.json -

# Or use a static trends file
node scripts/generate-content.js brand-voice.json examples/trends.example.json
```

---

## Brand Voice Config

The `brand-voice.json` file is everything. It teaches Claude your voice:

```json
{
  "name": "Your Name / Brand",
  "handle": "@yourtwitterhandle",
  "niche": "indie SaaS and bootstrapped startups",
  "tone": "direct, no-fluff, slightly irreverent",
  "avoid": ["buzzwords", "cringe LinkedIn phrases", "vague claims"],
  "subreddits": ["r/SaaS", "r/indiehackers"],
  "examples": [
    "Most SaaS founders build solutions to problems nobody has.",
    "Revenue is the only metric that doesn't lie.",
    "Your MVP is already too big. Ship less."
  ]
}
```

See `examples/brand-voice.example.json` for a full template.

---

## Output Format

Content Machine outputs JSON to stdout:

```json
{
  "tweets": "1. Tweet one\n2. Tweet two\n...",
  "linkedin": "Full LinkedIn post text...",
  "newsletter": "Newsletter section text...",
  "videoScript": "HOOK: ...\nBODY: ...\nCTA: ...",
  "generatedAt": "2026-02-23T19:00:00.000Z"
}
```

Pipe this to `jq`, save to file, or feed into your scheduler.

---

## Running on a Schedule

```bash
# Daily content generation via OpenClaw cron
openclaw cron add \
  --schedule "0 8 * * *" \
  --command "cd /path/to/content-machine && node scripts/scrape-trends.js brand-voice.json | node scripts/generate-content.js brand-voice.json - > output/$(date +%Y-%m-%d).json" \
  --label "content-machine-daily"
```

---

## Files

```
content-machine/
├── scripts/
│   ├── generate-content.js   # Core content generation (Claude)
│   ├── scrape-trends.js      # Trend scraping (Reddit, HN, Brave)
│   └── queue-content.js      # Optional: queue to scheduler
├── examples/
│   ├── brand-voice.example.json
│   └── trends.example.json
├── output/                   # Generated content lands here
└── config.example.json
```

---

## License

MIT — use it, fork it, build on it.

---

## Support

Open a GitHub Issue for bugs. For a fully managed setup where we configure your brand voice and run it daily, visit [rosabuilds.com/marketplace](https://rosabuilds.com/marketplace/).
