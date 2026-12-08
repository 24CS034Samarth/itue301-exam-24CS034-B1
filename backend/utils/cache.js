const NodeCache = require('node-cache');

const DOCTORS_CACHE_KEY = 'doctors:all';
const DOCTORS_CACHE_TTL_SECONDS = 60;

const cache = new NodeCache({ stdTTL: DOCTORS_CACHE_TTL_SECONDS });

module.exports = {
  cache,
  DOCTORS_CACHE_KEY,
  DOCTORS_CACHE_TTL_SECONDS,
};
