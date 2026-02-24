#!/usr/bin/env node
/**
 * generate-content.js
 * Generates content using Claude API based on trends and brand voice
 * Usage: node generate-content.js <brand-voice.json> <trends.json>
 */

const fs = require('fs');
const path = require('path');

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;

async function callClaude(prompt, system) {
  if (!ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY not set');
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5',
      max_tokens: 2048,
      system,
      messages: [{ role: 'user', content: prompt }]
    })
  });
  if (!res.ok) throw new Error(`Anthropic API error: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return data.content[0].text;
}

function buildSystem(brandVoice) {
  return `You are a content writer for ${brandVoice.name} (${brandVoice.handle}).

Niche: ${brandVoice.niche}
Tone: ${brandVoice.tone}
Avoid: ${brandVoice.avoid?.join(', ')}

Voice examples:
${brandVoice.examples?.map(e => `- "${e}"`).join('\n')}

Write content that sounds exactly like this person. No fluff. No generic AI-sounding phrases. Be direct.`;
}

async function generateTweets(brandVoice, trends) {
  const system = buildSystem(brandVoice);
  const trendSummary = trends.slice(0, 5).map(t => `- ${t.title}: ${t.description}`).join('\n');
  const prompt = `Based on these trending topics in ${brandVoice.niche}:
${trendSummary}

Write 5 tweets. Each tweet:
- Under 280 characters
- No hashtags unless they feel genuinely natural
- Each on its own line, prefixed with 1. 2. 3. etc.
- Varied formats: some take a stance, some share a fact, some tell a micro-story
- Sound like the voice described above, not like generic AI content`;

  return callClaude(prompt, system);
}

async function generateLinkedIn(brandVoice, trends) {
  const system = buildSystem(brandVoice);
  const topTrend = trends[0] || { title: `The state of ${brandVoice.niche}`, description: 'current trends' };
  const prompt = `Write a LinkedIn post about this topic in ${brandVoice.niche}:
"${topTrend.title} - ${topTrend.description}"

The post should:
- Be 150-300 words
- Start with a hook (not "I" as the first word)
- Share a specific insight or opinion
- End with one concrete takeaway
- Sound human, not like a LinkedIn influencer`;

  return callClaude(prompt, system);
}

async function generateNewsletter(brandVoice, trends) {
  const system = buildSystem(brandVoice);
  const trendSummary = trends.slice(0, 3).map(t => `- ${t.title}`).join('\n');
  const prompt = `Write a 100-150 word newsletter section covering the most interesting development this week in ${brandVoice.niche}. Topics to draw from:
${trendSummary}

Format: one paragraph, punchy, opinionated. This is the "what I'm watching" section of a weekly newsletter.`;

  return callClaude(prompt, system);
}

async function generateVideoScript(brandVoice, trends) {
  const system = buildSystem(brandVoice);
  const topTrend = trends[1] || trends[0] || { title: `The future of ${brandVoice.niche}` };
  const prompt = `Write a 60-second short-form video script about: "${topTrend.title}"

Format:
HOOK (0-3s): [opening line that stops the scroll]
BODY (3-50s): [3-4 key points, conversational]
CTA (50-60s): [one clear action]

Keep it punchy. This is for TikTok/Reels/YouTube Shorts. Write the actual words to say out loud.`;

  return callClaude(prompt, system);
}

async function main() {
  const configPath = process.argv[2];
  const trendsPath = process.argv[3];

  if (!configPath || !trendsPath) {
    console.error('Usage: node generate-content.js <brand-voice.json> <trends.json>');
    process.exit(1);
  }

  const brandVoice = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const trends = JSON.parse(fs.readFileSync(trendsPath, 'utf8'));

  console.error('Generating content...');

  const [tweets, linkedin, newsletter, videoScript] = await Promise.all([
    generateTweets(brandVoice, trends).catch(e => { console.error('tweets failed:', e.message); return null; }),
    generateLinkedIn(brandVoice, trends).catch(e => { console.error('linkedin failed:', e.message); return null; }),
    generateNewsletter(brandVoice, trends).catch(e => { console.error('newsletter failed:', e.message); return null; }),
    generateVideoScript(brandVoice, trends).catch(e => { console.error('video script failed:', e.message); return null; }),
  ]);

  const output = { tweets, linkedin, newsletter, videoScript, generatedAt: new Date().toISOString() };
  // Output JSON to stdout for piping
  console.log(JSON.stringify(output));
}

main().catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});

module.exports = { generateTweets, generateLinkedIn, generateNewsletter, generateVideoScript };
