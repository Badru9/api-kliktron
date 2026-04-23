/**
 * Sanitization Middleware — Express Request Pipeline
 * ══════════════════════════════════════════════════════
 *
 * Why a middleware instead of per-route checks?
 * ─────────────────────────────────────────────
 * SQL injection and XSS attacks can target ANY field in ANY route.
 * A global middleware guarantees coverage without developer discipline —
 * new routes get protection automatically.
 *
 * Pipeline order:
 * 1. Strip control chars / null bytes from all string fields
 * 2. Check body size (anti-DoS)
 * 3. Check field lengths
 * 4. Scan for SQL injection patterns
 * 5. If clean → next(). If dirty → 400 with descriptive error.
 */

import {
  sanitizeObject,
  scanObjectForInjection,
  checkFieldLengths,
} from '../utils/security.js';

/**
 * Global sanitization middleware.
 * Mount AFTER express.json() and BEFORE any route handlers.
 *
 * @example
 * app.use(express.json());
 * app.use(sanitizeRequest);
 * app.use('/api/v1/users', userRouter);
 */
export function sanitizeRequest(req, res, next) {
  // ── Step 1: Strip dangerous characters from all inputs ──────────────
  if (req.body && typeof req.body === 'object') {
    sanitizeObject(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    sanitizeObject(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    sanitizeObject(req.params);
  }

  // ── Step 2: Enforce field length limits ─────────────────────────────
  if (req.body) {
    const lengthError = checkFieldLengths(req.body);
    if (lengthError) {
      return res.status(400).json({
        message: lengthError,
        code: 'FIELD_TOO_LONG',
      });
    }
  }

  // ── Step 3: Scan for SQL injection in body ──────────────────────────
  if (req.body) {
    const bodyInjection = scanObjectForInjection(req.body);
    if (bodyInjection) {
      console.warn(
        `[SECURITY] SQL injection attempt blocked in body.${bodyInjection}`,
        { ip: req.ip, path: req.path, method: req.method }
      );
      return res.status(400).json({
        message: 'Request contains potentially dangerous content.',
        code: 'INJECTION_DETECTED',
      });
    }
  }

  // ── Step 4: Scan for SQL injection in query params ──────────────────
  if (req.query) {
    const queryInjection = scanObjectForInjection(req.query);
    if (queryInjection) {
      console.warn(
        `[SECURITY] SQL injection attempt blocked in query.${queryInjection}`,
        { ip: req.ip, path: req.path, method: req.method }
      );
      return res.status(400).json({
        message: 'Request contains potentially dangerous content.',
        code: 'INJECTION_DETECTED',
      });
    }
  }

  // ── Step 5: Scan URL params ─────────────────────────────────────────
  if (req.params) {
    const paramInjection = scanObjectForInjection(req.params);
    if (paramInjection) {
      console.warn(
        `[SECURITY] SQL injection attempt blocked in params.${paramInjection}`,
        { ip: req.ip, path: req.path, method: req.method }
      );
      return res.status(400).json({
        message: 'Request contains potentially dangerous content.',
        code: 'INJECTION_DETECTED',
      });
    }
  }

  next();
}

/**
 * Rate-limiter-style body size guard.
 * Rejects payloads larger than the specified limit (default 100KB).
 * Mount BEFORE express.json() for best effect, or as a second check.
 *
 * @param {number} [maxBytes=102400]
 */
export function limitBodySize(maxBytes = 102_400) {
  return (req, res, next) => {
    const contentLength = parseInt(req.headers['content-length'] || '0', 10);
    if (contentLength > maxBytes) {
      return res.status(413).json({
        message: `Request body too large. Maximum ${maxBytes} bytes allowed.`,
        code: 'BODY_TOO_LARGE',
      });
    }
    next();
  };
}
