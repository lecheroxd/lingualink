/**
 * Basic HTTP security headers for every API response (a small subset of what
 * the "helmet" package does, without an extra dependency):
 * - X-Content-Type-Options: nosniff  -> the browser must trust our Content-Type
 * - X-Frame-Options: DENY            -> the API cannot be shown inside a frame
 * - Referrer-Policy: no-referrer     -> no URL is leaked to other sites
 * - Cache-Control: no-store (/api)   -> private data such as /api/auth/me is not cached
 */
function securityHeaders(req, res, next) {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('X-Frame-Options', 'DENY');
  res.set('Referrer-Policy', 'no-referrer');
  if (req.path.startsWith('/api/') && !req.path.startsWith('/api/docs')) {
    res.set('Cache-Control', 'no-store');
  }
  next();
}

module.exports = securityHeaders;
