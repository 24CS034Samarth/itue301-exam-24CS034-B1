/**
 * Global request logger middleware.
 * Logs every completed HTTP request in the format:
 * [METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]
 */
function requestLogger(req, res, next) {
  const startTime = process.hrtime.bigint();

  res.on('finish', () => {
    const elapsedMs = Math.round(Number(process.hrtime.bigint() - startTime) / 1e6);
    console.log(`[${req.method}] [${req.originalUrl}] [${res.statusCode}] [${elapsedMs} ms]`);
  });

  next();
}

module.exports = requestLogger;
