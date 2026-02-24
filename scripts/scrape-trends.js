#!/usr/bin/env node
/**
 * scrape-trends.js
 * Finds trending topics in a niche using free public APIs
 * - Reddit (public JSON API, no auth needed)
 * - HackerNews (public Algolia API)
 * - Brave Search (optional, set BRAVE_API_KEY)
 * Usage: node scrape-trends.js <brand-voice.json>
 */

const fs = require('fs');

const BRAVE_API_KEY = process.env.BRAVE_API_KEY;

async function fetchJSON(url, headers = {}) {
  const res = await fetch(url, { headers: { 'User-Agent': 'ContentMachine/1.0', ...headers } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function getRedditTrends(subreddits, niche) {
  const results = [];
  const targets = subreddits.length > 0 ? subreddits : [`r/entrepreneur`];

  for (const sub of targets.slice(0, 2)) {
    const name = sub.replace('r/', '');
    try {
      const data = await fetchJSON(`https://www.reddit.com/r/${name}/hot.json?limit=5`, {
        'User-Agent': 'Mozilla/5.0 ContentMachine/1.0'
      });
      const posts = data?.data?.children || [];
      for (const p of posts) {
        const post = p.data;
        if (post.score > 10 && !post.stickied) {
          results.push({
            title: post.title,
            description: post.selftext?.slice(0, 200) || `${post.score} upvotes on r/${name}`,
            url: `https://reddit.com${post.permalink}`,
            source: `reddit.com/r/${name}`,
            score: post.score
          });
        }
      }
    } catch (err) {
      console.error(`Reddit r/${name} failed: ${err.message}`);
    }
  }
  return results;
}

async function getHackerNewsTrends(niche) {
  try {
    const query = encodeURIComponent(niche);
    const data = await fetchJSON(
      `https://hn.algolia.com/api/v1/search?query=${query}&tags=story&hitsPerPage=5&numericFilters=created_at_i>${Math.floor(Date.now()/1000) - 7*24*3600}`
    );
    return (data.hits || []).map(h => ({
      title: h.title,
      description: `${h.points} points on HackerNews`,
      url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
      source: 'news.ycombinator.com',
      score: h.points
    }));
  } catch (err) {
    console.error(`HackerNews failed: ${err.message}`);
    return [];
  }
}

async function getBraveResults(niche) {
  if (!BRAVE_API_KEY) return [];
  try {
    const url = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(niche + ' trending')}&count=5&freshness=pw`;
    const data = await fetchJSON(url, { 'X-Subscription-Token': BRAVE_API_KEY });
    return (data.web?.results || []).map(r => ({
      title: r.title,
      description: r.description,
      url: r.url,
      source: new URL(r.url).hostname,
      score: 0
    }));
  } catch (err) {
    console.error(`Brave Search failed: ${err.message}`);
    return [];
  }
}

async function getTrends(brandVoice) {
  const { niche, subreddits = [] } = brandVoice;

  const [reddit, hn, brave] = await Promise.all([
    getRedditTrends(subreddits, niche),
    getHackerNewsTrends(niche),
    getBraveResults(niche),
  ]);

  const all = [...brave, ...hn, ...reddit];

  // Deduplicate by URL
  const seen = new Set();
  const unique = all.filter(t => {
    if (seen.has(t.url)) return false;
    seen.add(t.url);
    return true;
  });

  // Sort by score descending
  return unique.sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, 10);
}

async function main() {
  const configPath = process.argv[2];
  if (!configPath) {
    console.error('Usage: node scrape-trends.js <brand-voice.json>');
    process.exit(1);
  }

  const brandVoice = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  console.error(`Scraping trends for: "${brandVoice.niche}"...`);

  const trends = await getTrends(brandVoice);
  console.error(`Found ${trends.length} trending topics.`);
  // Output JSON to stdout for piping
  console.log(JSON.stringify(trends, null, 2));
}

main().catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});

module.exports = { getTrends };
