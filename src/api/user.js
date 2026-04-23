import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { generateToken, authenticateToken } from '../middleware/auth.js';
import { validatePassword } from '../utils/security.js';

const router = Router();

// ─── In-Memory User Store ────────────────────────────────────────────────────
// Replace with a real database in production.
// All mock passwords are hashed from 'Admin#2026'
const HASHED_PASSWORD =
  '$2b$12$z7GOn3P4kj3TA1g5CNUOKOer4mwoRGK/Uwuf9rCnBBTw1.T/wfeFi';

const mockUsers = [
  {
    id: '483712a4-379b-4026-8b9b-0e20274566a3',
    name: 'Admin Super',
    email: 'adminsuper@test.com',
    password: HASHED_PASSWORD,
    role: 'admin',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Admin',
    bio: 'Platform administrator. Full system access.',
    createdAt: '2026-01-15T08:00:00.000Z',
    updatedAt: '2026-04-22T17:22:16.479Z',
  },
  {
    id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    name: 'Rina Kartika',
    email: 'rina.kartika@kliktron.id',
    password: HASHED_PASSWORD,
    role: 'seller',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Rina',
    bio: 'Independent seller specializing in handmade accessories.',
    createdAt: '2026-02-03T10:15:00.000Z',
    updatedAt: '2026-04-10T14:30:00.000Z',
  },
  {
    id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
    name: 'Budi Santoso',
    email: 'budi.santoso@kliktron.id',
    password: HASHED_PASSWORD,
    role: 'seller',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Budi',
    bio: 'Tech gadget enthusiast and reseller since 2024.',
    createdAt: '2026-02-10T09:00:00.000Z',
    updatedAt: '2026-04-18T11:45:00.000Z',
  },
  {
    id: 'c3d4e5f6-a7b8-9012-cdef-123456789012',
    name: 'Dewi Anggraini',
    email: 'dewi.anggraini@kliktron.id',
    password: HASHED_PASSWORD,
    role: 'buyer',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Dewi',
    bio: 'Avid online shopper and product reviewer.',
    createdAt: '2026-03-01T14:20:00.000Z',
    updatedAt: '2026-04-20T08:00:00.000Z',
  },
  {
    id: 'd4e5f6a7-b8c9-0123-defa-234567890123',
    name: 'Arif Rahman',
    email: 'arif.rahman@kliktron.id',
    password: HASHED_PASSWORD,
    role: 'seller',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Arif',
    bio: 'Outdoor gear specialist. Mountains are my office.',
    createdAt: '2026-03-05T07:45:00.000Z',
    updatedAt: '2026-04-19T16:00:00.000Z',
  },
  {
    id: 'e5f6a7b8-c9d0-1234-efab-345678901234',
    name: 'Siti Nurhaliza',
    email: 'siti.nurhaliza@kliktron.id',
    password: HASHED_PASSWORD,
    role: 'buyer',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Siti',
    bio: 'Fashion and beauty product lover.',
    createdAt: '2026-03-12T11:30:00.000Z',
    updatedAt: '2026-04-15T09:15:00.000Z',
  },
  {
    id: 'f6a7b8c9-d0e1-2345-fabc-456789012345',
    name: 'Fajar Hidayat',
    email: 'fajar.hidayat@kliktron.id',
    password: HASHED_PASSWORD,
    role: 'seller',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Fajar',
    bio: 'Home & living products curator. Quality over quantity.',
    createdAt: '2026-03-20T16:00:00.000Z',
    updatedAt: '2026-04-21T12:00:00.000Z',
  },
  {
    id: 'a7b8c9d0-e1f2-3456-abcd-567890123456',
    name: 'Maya Putri',
    email: 'maya.putri@kliktron.id',
    password: HASHED_PASSWORD,
    role: 'buyer',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Maya',
    bio: 'Book worm and stationery collector.',
    createdAt: '2026-04-01T13:00:00.000Z',
    updatedAt: '2026-04-22T10:00:00.000Z',
  },
];

const users = new Map(mockUsers.map((u) => [u.id, u]));

// ─── Helper: strip password from user object before sending to client ────────
function sanitizeUser(user) {
  const { password, ...safe } = user;
  return safe;
}

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/v1/users/register — Register a new user
// ─────────────────────────────────────────────────────────────────────────────
router.post('/register', async (req, res, next) => {
  try {
    const { username, name, email, password, role, avatar, bio } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: 'name, email, and password are required.' });
    }

    // Server-side password strength enforcement
    const passwordError = validatePassword(password);
    if (passwordError) {
      return res.status(400).json({ message: passwordError });
    }

    // Check for duplicate email
    const existing = [...users.values()].find((u) => u.email === email);
    if (existing) {
      return res.status(409).json({ message: 'Email already registered.' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const id = uuidv4();
    const now = new Date().toISOString();

    const user = {
      id,
      username: username || email.split('@')[0],
      name,
      email,
      password: hashedPassword,
      role: role || 'buyer',
      avatar:
        avatar ||
        `https://api.dicebear.com/9.x/avataaars/svg?seed=${name.replace(/\s+/g, '')}`,
      bio: bio || '',
      createdAt: now,
      updatedAt: now,
    };
    users.set(id, user);

    const token = generateToken(user);

    res.status(201).json({
      message: 'User registered successfully.',
      data: sanitizeUser(user),
      token,
    });
  } catch (error) {
    next(error);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/v1/users/login — Authenticate & receive JWT
// ─────────────────────────────────────────────────────────────────────────────
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: 'Email and password are required.' });
    }

    const user = [...users.values()].find((u) => u.email === email);
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = generateToken(user);

    res.status(200).json({
      message: 'Login successful.',
      data: sanitizeUser(user),
      token,
    });
  } catch (error) {
    next(error);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/v1/users — List all users (protected)
// ─────────────────────────────────────────────────────────────────────────────
router.get('/', authenticateToken, (req, res) => {
  const allUsers = [...users.values()].map(sanitizeUser);
  res.status(200).json({ data: allUsers });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/v1/users/:id — Get user by ID (protected)
// ─────────────────────────────────────────────────────────────────────────────
router.get('/:id', authenticateToken, (req, res) => {
  const user = users.get(req.params.id);
  if (!user) {
    return res.status(404).json({ message: 'User not found.' });
  }
  res.status(200).json({ data: sanitizeUser(user) });
});

// ─────────────────────────────────────────────────────────────────────────────
// PUT /api/v1/users/:id — Update user (protected)
// Admin: can update any user and any field.
// Non-admin: can only update own account, cannot change `role`.
// ─────────────────────────────────────────────────────────────────────────────
router.put('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    const isAdmin = req.user.role === 'admin';

    // Non-admin users can only update their own account
    if (!isAdmin && req.user.id !== id) {
      return res
        .status(403)
        .json({ message: 'You can only update your own account.' });
    }

    const user = users.get(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const { username, name, email, password, role, avatar, bio } = req.body;

    // Non-admin users cannot change roles (prevent privilege escalation)
    if (role && !isAdmin) {
      return res
        .status(403)
        .json({ message: 'Only admins can change user roles.' });
    }

    if (email && email !== user.email) {
      const dup = [...users.values()].find((u) => u.email === email);
      if (dup) {
        return res.status(409).json({ message: 'Email already in use.' });
      }
      user.email = email;
    }

    if (username) user.username = username;
    if (name) user.name = name;
    if (role) user.role = role;
    if (avatar) user.avatar = avatar;
    if (bio !== undefined) user.bio = bio;
    if (password) {
      const passwordError = validatePassword(password);
      if (passwordError) {
        return res.status(400).json({ message: passwordError });
      }
      user.password = await bcrypt.hash(password, 12);
    }

    user.updatedAt = new Date().toISOString();
    users.set(id, user);

    res
      .status(200)
      .json({ message: 'User updated.', data: sanitizeUser(user) });
  } catch (error) {
    next(error);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/v1/users/:id — Delete user (protected)
// Admin: can delete any user.
// Non-admin: can only delete own account.
// ─────────────────────────────────────────────────────────────────────────────
router.delete('/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const isAdmin = req.user.role === 'admin';

  if (!isAdmin && req.user.id !== id) {
    return res
      .status(403)
      .json({ message: 'You can only delete your own account.' });
  }

  if (!users.has(id)) {
    return res.status(404).json({ message: 'User not found.' });
  }

  users.delete(id);
  res.status(200).json({ message: 'User deleted.' });
});

export default router;
