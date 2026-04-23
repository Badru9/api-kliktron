import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

// ─── In-Memory Product Store ─────────────────────────────────────────────────
// Replace with a real database in production.
const mockProducts = [
  // ── Electronics (seller: Budi Santoso) ──────────────────────────────────────
  {
    id: 'p001-aaaa-bbbb-cccc-ddddeeee0001',
    name: 'Wireless Bluetooth Earbuds Pro',
    description: 'Premium ANC earbuds with 40-hour battery life, IPX5 water resistance, and crystal-clear sound. Comes with a sleek charging case.',
    price: 499000,
    stock: 150,
    category: 'Electronics',
    image: 'https://images.unsplash.com/photo-1590658268037-6bf12f032f55?w=600',
    rating: 4.7,
    reviewCount: 234,
    createdBy: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
    createdAt: '2026-02-15T10:00:00.000Z',
    updatedAt: '2026-04-20T08:00:00.000Z',
  },
  {
    id: 'p001-aaaa-bbbb-cccc-ddddeeee0002',
    name: 'Mechanical Gaming Keyboard RGB',
    description: 'Cherry MX Blue switches, per-key RGB lighting, aircraft-grade aluminum frame. Built for competitive gamers.',
    price: 1250000,
    stock: 45,
    category: 'Electronics',
    image: 'https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?w=600',
    rating: 4.9,
    reviewCount: 187,
    createdBy: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
    createdAt: '2026-02-20T14:30:00.000Z',
    updatedAt: '2026-04-18T12:00:00.000Z',
  },
  {
    id: 'p001-aaaa-bbbb-cccc-ddddeeee0003',
    name: 'Ultra-Slim Portable Monitor 15.6"',
    description: 'FHD IPS display, USB-C powered, 300 nits brightness. Perfect second screen for remote work.',
    price: 2750000,
    stock: 30,
    category: 'Electronics',
    image: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=600',
    rating: 4.5,
    reviewCount: 89,
    createdBy: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
    createdAt: '2026-03-01T09:00:00.000Z',
    updatedAt: '2026-04-15T10:30:00.000Z',
  },

  // ── Fashion & Accessories (seller: Rina Kartika) ───────────────────────────
  {
    id: 'p001-aaaa-bbbb-cccc-ddddeeee0004',
    name: 'Handwoven Rattan Crossbody Bag',
    description: 'Artisan-crafted from natural Bali rattan. Adjustable leather strap with brass hardware. Each piece is unique.',
    price: 385000,
    stock: 60,
    category: 'Fashion',
    image: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=600',
    rating: 4.8,
    reviewCount: 312,
    createdBy: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    createdAt: '2026-02-10T11:00:00.000Z',
    updatedAt: '2026-04-19T15:00:00.000Z',
  },
  {
    id: 'p001-aaaa-bbbb-cccc-ddddeeee0005',
    name: 'Minimalist Titanium Watch',
    description: 'Japanese quartz movement, sapphire crystal glass, 42mm case. Water resistant to 50m.',
    price: 1890000,
    stock: 25,
    category: 'Fashion',
    image: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=600',
    rating: 4.6,
    reviewCount: 156,
    createdBy: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    createdAt: '2026-03-05T08:00:00.000Z',
    updatedAt: '2026-04-20T09:30:00.000Z',
  },
  {
    id: 'p001-aaaa-bbbb-cccc-ddddeeee0006',
    name: 'Batik Silk Scarf — Parang Motif',
    description: 'Hand-dyed batik on pure silk. Traditional Parang pattern with modern color palette. 180cm × 50cm.',
    price: 275000,
    stock: 80,
    category: 'Fashion',
    image: 'https://images.unsplash.com/photo-1601924921557-45e8e0220532?w=600',
    rating: 4.4,
    reviewCount: 98,
    createdBy: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    createdAt: '2026-03-10T13:00:00.000Z',
    updatedAt: '2026-04-17T11:00:00.000Z',
  },

  // ── Outdoor & Adventure (seller: Arif Rahman) ──────────────────────────────
  {
    id: 'p001-aaaa-bbbb-cccc-ddddeeee0007',
    name: 'Ultralight Hiking Backpack 35L',
    description: 'Ripstop nylon, YKK zippers, rain cover included. Only 680g. Perfect for day hikes and fast-packing.',
    price: 895000,
    stock: 40,
    category: 'Outdoor',
    image: 'https://images.unsplash.com/photo-1622260614153-03223fb72052?w=600',
    rating: 4.8,
    reviewCount: 205,
    createdBy: 'd4e5f6a7-b8c9-0123-defa-234567890123',
    createdAt: '2026-03-08T07:00:00.000Z',
    updatedAt: '2026-04-21T14:00:00.000Z',
  },
  {
    id: 'p001-aaaa-bbbb-cccc-ddddeeee0008',
    name: 'Titanium Camping Cookset',
    description: 'Ultra-durable titanium pot (750ml) + pan + cup set. Nesting design weighs only 195g total.',
    price: 650000,
    stock: 55,
    category: 'Outdoor',
    image: 'https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=600',
    rating: 4.7,
    reviewCount: 143,
    createdBy: 'd4e5f6a7-b8c9-0123-defa-234567890123',
    createdAt: '2026-03-12T06:30:00.000Z',
    updatedAt: '2026-04-19T08:00:00.000Z',
  },
  {
    id: 'p001-aaaa-bbbb-cccc-ddddeeee0009',
    name: 'Insulated Water Bottle 750ml',
    description: 'Double-wall vacuum insulation keeps drinks cold 24h / hot 12h. BPA-free, powder-coated finish.',
    price: 245000,
    stock: 120,
    category: 'Outdoor',
    image: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=600',
    rating: 4.5,
    reviewCount: 320,
    createdBy: 'd4e5f6a7-b8c9-0123-defa-234567890123',
    createdAt: '2026-03-15T10:00:00.000Z',
    updatedAt: '2026-04-18T16:00:00.000Z',
  },

  // ── Home & Living (seller: Fajar Hidayat) ──────────────────────────────────
  {
    id: 'p001-aaaa-bbbb-cccc-ddddeeee0010',
    name: 'Artisan Ceramic Pour-Over Set',
    description: 'Hand-thrown ceramic dripper + carafe + 2 cups. Matte glaze finish. Includes 100 paper filters.',
    price: 520000,
    stock: 35,
    category: 'Home',
    image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600',
    rating: 4.9,
    reviewCount: 178,
    createdBy: 'f6a7b8c9-d0e1-2345-fabc-456789012345',
    createdAt: '2026-03-22T12:00:00.000Z',
    updatedAt: '2026-04-21T09:00:00.000Z',
  },
  {
    id: 'p001-aaaa-bbbb-cccc-ddddeeee0011',
    name: 'Teak Wood Desk Organizer',
    description: 'Sustainably sourced teak, 5-compartment design with phone stand slot. Oil-finished for longevity.',
    price: 345000,
    stock: 50,
    category: 'Home',
    image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=600',
    rating: 4.6,
    reviewCount: 92,
    createdBy: 'f6a7b8c9-d0e1-2345-fabc-456789012345',
    createdAt: '2026-03-25T08:00:00.000Z',
    updatedAt: '2026-04-20T14:00:00.000Z',
  },
  {
    id: 'p001-aaaa-bbbb-cccc-ddddeeee0012',
    name: 'Linen Throw Blanket — Sage',
    description: 'European flax linen, pre-washed for softness. OEKO-TEX certified. 150cm × 200cm.',
    price: 450000,
    stock: 70,
    category: 'Home',
    image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600',
    rating: 4.8,
    reviewCount: 210,
    createdBy: 'f6a7b8c9-d0e1-2345-fabc-456789012345',
    createdAt: '2026-04-01T11:00:00.000Z',
    updatedAt: '2026-04-22T07:00:00.000Z',
  },

  // ── Stationery & Books (various sellers) ───────────────────────────────────
  {
    id: 'p001-aaaa-bbbb-cccc-ddddeeee0013',
    name: 'Dotted Bullet Journal A5 — 160gsm',
    description: 'Tomoe River paper, lay-flat binding, numbered pages with index. Fountain pen friendly.',
    price: 185000,
    stock: 200,
    category: 'Stationery',
    image: 'https://images.unsplash.com/photo-1531346878377-a5be20888e57?w=600',
    rating: 4.9,
    reviewCount: 445,
    createdBy: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    createdAt: '2026-03-18T09:00:00.000Z',
    updatedAt: '2026-04-22T08:00:00.000Z',
  },
  {
    id: 'p001-aaaa-bbbb-cccc-ddddeeee0014',
    name: 'Brass Fountain Pen — Fine Nib',
    description: 'Solid brass body with Schmidt converter. Develops a unique patina over time. Fine nib (0.5mm).',
    price: 425000,
    stock: 30,
    category: 'Stationery',
    image: 'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?w=600',
    rating: 4.7,
    reviewCount: 167,
    createdBy: 'f6a7b8c9-d0e1-2345-fabc-456789012345',
    createdAt: '2026-04-05T15:00:00.000Z',
    updatedAt: '2026-04-21T10:00:00.000Z',
  },
  {
    id: 'p001-aaaa-bbbb-cccc-ddddeeee0015',
    name: 'Smart LED Desk Lamp',
    description: '5 color temperatures, touch dimming, wireless charging base. USB-C powered with memory function.',
    price: 375000,
    stock: 65,
    category: 'Electronics',
    image: 'https://images.unsplash.com/photo-1507473885765-e6ed057ab6fe?w=600',
    rating: 4.6,
    reviewCount: 128,
    createdBy: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
    createdAt: '2026-04-10T11:00:00.000Z',
    updatedAt: '2026-04-22T06:00:00.000Z',
  },
];

const products = new Map(mockProducts.map((p) => [p.id, p]));

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/v1/products — Create a new product (protected)
// ─────────────────────────────────────────────────────────────────────────────
router.post('/', authenticateToken, (req, res, next) => {
  try {
    const { name, description, price, stock, category, image } = req.body;

    if (!name || price === undefined) {
      return res.status(400).json({ message: 'name and price are required.' });
    }

    if (typeof price !== 'number' || price < 0) {
      return res.status(400).json({ message: 'price must be a non-negative number.' });
    }

    const id = uuidv4();
    const now = new Date().toISOString();

    const product = {
      id,
      name,
      description: description || '',
      price,
      stock: typeof stock === 'number' ? stock : 0,
      category: category || 'Uncategorized',
      image: image || '',
      rating: 0,
      reviewCount: 0,
      createdBy: req.user.id,
      createdAt: now,
      updatedAt: now,
    };

    products.set(id, product);

    res.status(201).json({ message: 'Product created.', data: product });
  } catch (error) {
    next(error);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/v1/products — List all products (public)
// ─────────────────────────────────────────────────────────────────────────────
router.get('/', (req, res) => {
  const allProducts = [...products.values()];

  // Optional query filters
  const { search, minPrice, maxPrice } = req.query;

  let filtered = allProducts;

  if (search) {
    const q = search.toLowerCase();
    filtered = filtered.filter(
      (p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
    );
  }

  if (minPrice !== undefined) {
    filtered = filtered.filter((p) => p.price >= Number(minPrice));
  }

  if (maxPrice !== undefined) {
    filtered = filtered.filter((p) => p.price <= Number(maxPrice));
  }

  res.status(200).json({ data: filtered, total: filtered.length });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/v1/products/:id — Get product by ID (public)
// ─────────────────────────────────────────────────────────────────────────────
router.get('/:id', (req, res) => {
  const product = products.get(req.params.id);
  if (!product) {
    return res.status(404).json({ message: 'Product not found.' });
  }
  res.status(200).json({ data: product });
});

// ─────────────────────────────────────────────────────────────────────────────
// PUT /api/v1/products/:id — Update product (protected, owner-only)
// ─────────────────────────────────────────────────────────────────────────────
router.put('/:id', authenticateToken, (req, res, next) => {
  try {
    const product = products.get(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    // Only the creator can update
    if (product.createdBy !== req.user.id) {
      return res.status(403).json({ message: 'You can only update your own products.' });
    }

    const { name, description, price, stock, category, image } = req.body;

    if (name) product.name = name;
    if (description !== undefined) product.description = description;
    if (price !== undefined) {
      if (typeof price !== 'number' || price < 0) {
        return res.status(400).json({ message: 'price must be a non-negative number.' });
      }
      product.price = price;
    }
    if (stock !== undefined) {
      if (typeof stock !== 'number' || stock < 0) {
        return res.status(400).json({ message: 'stock must be a non-negative number.' });
      }
      product.stock = stock;
    }
    if (category !== undefined) product.category = category;
    if (image !== undefined) product.image = image;

    product.updatedAt = new Date().toISOString();
    products.set(product.id, product);

    res.status(200).json({ message: 'Product updated.', data: product });
  } catch (error) {
    next(error);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/v1/products/:id — Delete product (protected, owner-only)
// ─────────────────────────────────────────────────────────────────────────────
router.delete('/:id', authenticateToken, (req, res) => {
  const product = products.get(req.params.id);
  if (!product) {
    return res.status(404).json({ message: 'Product not found.' });
  }

  if (product.createdBy !== req.user.id) {
    return res.status(403).json({ message: 'You can only delete your own products.' });
  }

  products.delete(req.params.id);
  res.status(200).json({ message: 'Product deleted.' });
});

export default router;
