const axios = require('axios');
const env = require('./env');
const { mapHdmError } = require('./hdmErrors');
const logger = require('../utils/logger');

const client = axios.create({
  baseURL: env.HDMAI_API_URL,
  timeout: 20000,
  headers: {
    Authorization: `Bearer ${env.HDMAI_API_KEY}`,
    'Content-Type': 'application/json',
  },
});

async function complete({ message, systemPrompt, temperature, maxTokens }) {
  if (!message || !systemPrompt) {
    throw new Error('message and systemPrompt are required');
  }
  const payload = { message, system_prompt: systemPrompt };
  if (temperature !== undefined) payload.temperature = temperature;
  if (maxTokens !== undefined) payload.max_tokens = maxTokens;

  try {
    const { data } = await client.post('/completion', payload);
    const d = data && data.data;
    if (!d) throw new Error('Malformed HDM AI response');
    logger.debug('HDM AI tokens', { tokensUsed: d.tokens_used });
    return {
      reply: d.reply,
      model: d.model,
      tokensUsed: d.tokens_used,
      provider: d.provider,
    };
  } catch (err) {
    logger.error('HDM AI failed', { err: err.message });
    throw mapHdmError('hdmai', err);
  }
}

async function suggestTags(text) {
  const systemPrompt =
    'Extract 3 to 5 concise lowercase tags describing the innovation below. ' +
    'Return only a comma-separated list, no extra text.';
  const { reply } = await complete({ message: text, systemPrompt });
  return reply
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
    .filter((t, i, a) => a.indexOf(t) === i)
    .slice(0, 5);
}

async function summarize(text) {
  const systemPrompt = 'Summarize the following in two sentences, plain text only.';
  const { reply } = await complete({ message: text, systemPrompt });
  return reply.trim();
}

async function answerAboutInnovation({ question, innovation, owner, siteName }) {
  const systemPrompt = [
    `You are the ${siteName} assistant.`,
    'Answer questions about this innovation using only the details provided.',
    `Title: ${innovation.title}`,
    `Field: ${innovation.fieldName || 'Unknown'}`,
    `Stage: ${innovation.stage}`,
    `Problem: ${innovation.problem || 'N/A'}`,
    `Solution: ${innovation.solution || 'N/A'}`,
    `Owner: ${owner ? owner.fullName : 'Unknown'}`,
  ].join('\n');

  const { reply } = await complete({ message: question, systemPrompt });
  return reply.trim();
}

module.exports = { complete, suggestTags, summarize, answerAboutInnovation };