import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'kliktron-secret-key-change-in-production';
const JWT_EXPIRES_IN = '24h';

/**
 * Generates a JWT token for a given user payload.
 * @param {{ id: string, email: string }} payload
 * @returns {string} signed JWT
 */
export function generateToken(payload) {
  return jwt.sign({ id: payload.id, email: payload.email, role: payload.role }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
}

/**
 * Express middleware — verifies the Bearer token from the Authorization header.
 * Attaches decoded user to `req.user` on success.
 */
export function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // "Bearer <token>"

  if (!token) {
    return res.status(401).json({ message: 'Access denied. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(403).json({ message: 'Invalid or expired token.' });
  }
}
