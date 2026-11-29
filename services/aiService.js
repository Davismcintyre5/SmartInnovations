const hdmai = require('../config/hdmai');
const ApiError = require('../utils/apiError');
const logger = require('../utils/logger');
const { getSiteContext } = require('../utils/siteContext');

async function generateTags(text, max = 5) {
  if (!text || typeof text !== 'string') return [];
  try {
    const tags = await hdmai.suggestTags(text.slice(0, 4000));
    return tags.slice(0, max);
  } catch (err) {
    logger.warn('ai generateTags failed', { err: err.message });
    return [];
  }
}

async function summarize(text) {
  if (!text) return '';
  try {
    return await hdmai.summarize(text.slice(0, 6000));
  } catch (err) {
    logger.warn('ai summarize failed', { err: err.message });
    return '';
  }
}

async function askAboutInnovation({ question, innovation, owner }) {
  if (!question) throw ApiError.badRequest('question is required');
  const { siteName } = await getSiteContext();
  return hdmai.answerAboutInnovation({ question, innovation, owner, siteName });
}

module.exports = { generateTags, summarize, askAboutInnovation };