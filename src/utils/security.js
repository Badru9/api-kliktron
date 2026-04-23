/**
 * Security Utilities — Server-Side Defense Layer
 * ════════════════════════════════════════════════
 *
 * Why this design?
 * ────────────────
 * The server is the LAST line of defense. Even if the client is compromised
 * (or bypassed entirely via cURL/Postman), these checks will catch:
 *
 * 1. SQL injection patterns — critical for when this app migrates from
 *    in-memory Maps to MySQL/PostgreSQL/SQLite
 * 2. XSS payloads — prevents stored XSS via user-submitted content
 * 3. Password policy enforcement — ensures minimum entropy server-side
 * 4. Input length/type validation — prevents buffer overflow & DoS
 *
 * All functions are pure, stateless, and dependency-free.
 */

// ─── SQL Injection Detection ────────────────────────────────────────────────

/**
 * Comprehensive SQL injection patterns.
 * Broader than the client-side version — this is the authoritative check.
 */
const SQL_INJECTION_PATTERNS = [
  // Union-based
  /(\b(UNION)\b\s+(ALL\s+)?SELECT)/i,

  // Comment injection
  /(--|#|\/\*|\*\/)/,

  // Tautology (OR 1=1, OR 'x'='x', etc.)
  /(\bOR\b\s+[\d'"].+=.+[\d'"])/i,

  // DDL/DML statements
  /(\b(DROP|ALTER|TRUNCATE|INSERT\s+INTO|DELETE\s+FROM|UPDATE\s+.+\s+SET)\b)/i,

  // Stored procedure execution
  /(\b(EXEC|EXECUTE)\b\s*\()/i,

  // SQL Server extended procedures
  /(\bxp_\w+)/i,

  // Encoding bypass attempts
  /(\bCHAR\s*\(\s*\d+\s*\))/i,

  // Information extraction functions
  /(\b(CONCAT|SUBSTRING|ASCII|BENCHMARK|SLEEP|WAITFOR\s+DELAY|LOAD_FILE|INTO\s+OUTFILE|INTO\s+DUMPFILE)\b\s*\()/i,

  // Hex-encoded strings
  /(0x[0-9a-fA-F]{8,})/,

  // Stacked queries (semicolon + SQL keyword)
  /(;\s*(DROP|ALTER|DELETE|INSERT|UPDATE|SELECT|EXEC))/i,

  // HAVING/GROUP BY injection
  /(\bHAVING\b\s+\d+\s*=\s*\d+)/i,

  // INFORMATION_SCHEMA probe
  /(\bINFORMATION_SCHEMA\b)/i,

  // Blind injection timing
  /(\b(SLEEP|BENCHMARK|WAITFOR\s+DELAY|pg_sleep)\b)/i,

  // LIKE-based injection with wildcards abuse
  /(\bLIKE\b\s+['"]%)/i,
];

/**
 * Returns true if the input contains SQL injection patterns.
 * @param {string} input
 * @returns {boolean}
 */
export function containsSqlInjection(input) {
  if (!input || typeof input !== 'string') return false;
  return SQL_INJECTION_PATTERNS.some((pattern) => pattern.test(input));
}

/**
 * Recursively scans an object (req.body, req.query, req.params) for
 * SQL injection patterns. Returns the first offending key found, or null.
 *
 * @param {object} obj
 * @param {string} [prefix='']
 * @param {Set<string>} [skipKeys] — field names to exclude from scanning
 *   (e.g. 'password' — always bcrypt-hashed, never interpolated into SQL)
 * @returns {string|null} — the field path that contains injection, or null
 */
export function scanObjectForInjection(obj, prefix = '', skipKeys = new Set(['password'])) {
  if (!obj || typeof obj !== 'object') return null;

  for (const [key, value] of Object.entries(obj)) {
    // Skip fields that are never used in SQL (e.g. password → always hashed)
    if (skipKeys.has(key)) continue;

    const path = prefix ? `${prefix}.${key}` : key;

    if (typeof value === 'string' && containsSqlInjection(value)) {
      return path;
    }

    if (typeof value === 'object' && value !== null) {
      const found = scanObjectForInjection(value, path, skipKeys);
      if (found) return found;
    }
  }

  return null;
}

// ─── XSS Sanitization ──────────────────────────────────────────────────────

/**
 * Escapes HTML entities in a string to prevent stored XSS.
 * @param {string} input
 * @returns {string}
 */
export function escapeHtml(input) {
  if (!input || typeof input !== 'string') return '';
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}

/**
 * Strips null bytes and control characters from input.
 * @param {string} input
 * @returns {string}
 */
export function stripDangerousChars(input) {
  if (!input || typeof input !== 'string') return '';
  return input
    .replace(/\0/g, '')           // null bytes
    .replace(/[\x01-\x08]/g, '')  // control chars (SOH through BS)
    .replace(/[\x0B\x0C]/g, '')   // vertical tab, form feed
    .replace(/[\x0E-\x1F]/g, '')  // shift out through unit separator
    .replace(/[\x7F]/g, '');      // DEL
}

/**
 * Deep-sanitizes all string values in an object (mutates in-place).
 * Strips control chars + null bytes. Does NOT escape HTML here —
 * that should happen at the output layer, not input layer.
 * @param {object} obj
 */
export function sanitizeObject(obj) {
  if (!obj || typeof obj !== 'object') return;

  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      obj[key] = stripDangerousChars(value);
    } else if (typeof value === 'object' && value !== null) {
      sanitizeObject(value);
    }
  }
}

// ─── Password Validation ────────────────────────────────────────────────────

/**
 * Server-side password policy enforcement.
 * Returns null if valid, or a descriptive error string.
 * @param {string} password
 * @returns {string|null}
 */
export function validatePassword(password) {
  if (!password || typeof password !== 'string') {
    return 'Password is required';
  }
  if (password.length < 8) {
    return 'Password must be at least 8 characters';
  }
  if (password.length > 128) {
    return 'Password must not exceed 128 characters';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must contain at least one uppercase letter';
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must contain at least one lowercase letter';
  }
  if (!/\d/.test(password)) {
    return 'Password must contain at least one number';
  }

  return null; // all good
}

// ─── Input Length Guards ────────────────────────────────────────────────────

/** Maximum allowed lengths for common fields */
export const MAX_LENGTHS = {
  name: 100,
  email: 254,
  password: 128,
  description: 2000,
  generic: 500,
};

/**
 * Checks if any string values in an object exceed the max length.
 * Returns the first offending field, or null.
 * @param {object} obj
 * @param {Record<string, number>} [limits]
 * @returns {string|null}
 */
export function checkFieldLengths(obj, limits = MAX_LENGTHS) {
  if (!obj || typeof obj !== 'object') return null;

  for (const [key, value] of Object.entries(obj)) {
    if (typeof value !== 'string') continue;

    const maxLen = limits[key] ?? limits.generic ?? 500;
    if (value.length > maxLen) {
      return `Field '${key}' exceeds maximum length of ${maxLen} characters`;
    }
  }

  return null;
}
