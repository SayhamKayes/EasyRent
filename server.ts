import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  calculateTotalPrice,
  isSafeImageUrl,
  validateBookingRequest,
} from './src/services/bookingRules.ts';
import type {
  Booking,
  BookingStatus,
  Category,
  FuelType,
  TransmissionType,
  User,
  UserRole,
  Vehicle,
} from './src/services/types.ts';

interface StoredUser extends User {
  password_hash: string;
}

interface StoredVehicle {
  id: number;
  owner: number;
  category: number;
  title: string;
  make: string;
  model_name: string;
  year: number;
  daily_rate: number;
  location: string;
  seats: number;
  transmission: TransmissionType;
  fuel_type: FuelType;
  description: string;
  image_url: string;
  is_available: boolean;
  created_at: string;
}

interface StoredBooking {
  id: number;
  vehicle: number;
  client: number;
  start_date: string;
  end_date: string;
  total_price: number;
  status: BookingStatus;
  notes: string;
  created_at: string;
}

interface RentalStore {
  nextUserId: number;
  nextVehicleId: number;
  nextBookingId: number;
  users: StoredUser[];
  categories: Category[];
  vehicles: StoredVehicle[];
  bookings: StoredBooking[];
}

interface AuthRequest extends Request {
  authUser?: StoredUser;
}

const isProd =
  process.env.NODE_ENV === 'production' || process.argv.includes('--prod');
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve(process.cwd(), '.data');
const STORE_PATH = path.join(DATA_DIR, 'rental_store.json');
const ALLOWED_CORS_ORIGINS = new Set(
  (process.env.CORS_ALLOWED_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean)
);

function resolveSessionSecret(): string {
  const fromEnv = process.env.SESSION_SECRET?.trim();
  if (fromEnv && fromEnv.length >= 16) {
    return fromEnv;
  }

  const secretPath = path.join(DATA_DIR, '.session_secret');
  try {
    if (fs.existsSync(secretPath)) {
      const persisted = fs.readFileSync(secretPath, 'utf8').trim();
      if (persisted.length >= 32) {
        return persisted;
      }
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(secretPath, generated, { encoding: 'utf8', mode: 0o600 });
    if (isProd) {
      console.warn(
        '[EasyRent] SESSION_SECRET is not set. Using a generated secret stored in DATA_DIR. Set SESSION_SECRET in your server environment for multi-instance deployments.'
      );
    }
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

const SESSION_SECRET = resolveSessionSecret();

const VALID_ROLES = new Set<UserRole>(['owner', 'client']);
const VALID_TRANSMISSIONS = new Set<TransmissionType>(['Automatic', 'Manual']);
const VALID_FUELS = new Set<FuelType>(['Electric', 'Hybrid', 'Petrol', 'Diesel']);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function signToken(user: StoredUser): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      role: user.role,
      exp: Date.now() + 12 * 60 * 60 * 1000,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): { sub: number; role: UserRole } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof parsed.sub !== 'number' || typeof parsed.exp !== 'number') return null;
    if (parsed.exp < Date.now()) return null;
    return { sub: parsed.sub, role: parsed.role };
  } catch {
    return null;
  }
}

function buildInitialStore(): RentalStore {
  const nowIso = new Date().toISOString();
  const categories: Category[] = [
    {
      id: 1,
      name: 'Electric',
      slug: 'electric',
      description: 'Zero-emission performance sedans and long-range EVs.',
    },
    {
      id: 2,
      name: 'SUV',
      slug: 'suv',
      description: 'All-wheel-drive utility and refined touring versatility.',
    },
    {
      id: 3,
      name: 'Sports',
      slug: 'sports',
      description: 'Lightweight driver-focused coupes and grand tourers.',
    },
    {
      id: 4,
      name: 'Sedan',
      slug: 'sedan',
      description: 'Balanced executive and urban four-door comfort.',
    },
    {
      id: 5,
      name: 'Luxury',
      slug: 'luxury',
      description: 'Flagship craftsmanship with whisper-quiet cabin refinement.',
    },
    {
      id: 6,
      name: 'Van',
      slug: 'van',
      description: 'Spacious multi-passenger touring vans for group travel.',
    },
  ];

  const users: StoredUser[] = [
    {
      id: 1,
      email: 'owner@easyrent.app',
      full_name: 'Elena Vance',
      phone: '+1 (415) 555-0148',
      role: 'owner',
      date_joined: nowIso,
      password_hash: hashPassword('OwnerPass123!'),
    },
    {
      id: 2,
      email: 'client@easyrent.app',
      full_name: 'Marcus Chen',
      phone: '+1 (415) 555-0192',
      role: 'client',
      date_joined: nowIso,
      password_hash: hashPassword('ClientPass123!'),
    },
  ];

  const vehicles: StoredVehicle[] = [
    {
      id: 1,
      owner: 1,
      category: 1,
      title: 'Tesla Model S Dual Motor',
      make: 'Tesla',
      model_name: 'Model S',
      year: 2026,
      daily_rate: 165,
      location: 'San Francisco, CA',
      seats: 5,
      transmission: 'Automatic',
      fuel_type: 'Electric',
      description:
        'Pearl-white dual-motor fastback with 402-mile EPA range, panoramic glass roof, adaptive air suspension, and Supercharger network access.',
      image_url: 'https://res.cloudinary.com/dhxmgl25b/image/upload/v1796156308/car_electric_sedan_1796148460285_nvww8w.jpg',
      is_available: true,
      created_at: nowIso,
    },
    {
      id: 2,
      owner: 1,
      category: 2,
      title: 'Audi Q8 e-tron Quattro',
      make: 'Audi',
      model_name: 'Q8 e-tron',
      year: 2026,
      daily_rate: 148,
      location: 'Seattle, WA',
      seats: 5,
      transmission: 'Automatic',
      fuel_type: 'Electric',
      description:
        'Graphite-metallic all-wheel-drive luxury SUV built for Pacific Northwest roads, complete with acoustic glass, heated leather seats, and generous luggage capacity.',
      image_url: 'https://res.cloudinary.com/dhxmgl25b/image/upload/v1796156308/car_luxury_suv_1796148458327_h0zpsk.jpg',
      is_available: true,
      created_at: nowIso,
    },
    {
      id: 3,
      owner: 1,
      category: 3,
      title: 'Alpine A110 GT Coupe',
      make: 'Alpine',
      model_name: 'A110 GT',
      year: 2025,
      daily_rate: 210,
      location: 'Los Angeles, CA',
      seats: 2,
      transmission: 'Automatic',
      fuel_type: 'Petrol',
      description:
        'Featherweight mid-engine grand touring coupe finished in deep cobalt blue. Razor-sharp steering and dual-clutch paddles tailored for coastal canyon drives.',
      image_url: 'https://res.cloudinary.com/dhxmgl25b/image/upload/v1796156308/car_sports_coupe_1796148460714_y5epih.jpg',
      is_available: true,
      created_at: nowIso,
    },
    {
      id: 4,
      owner: 1,
      category: 4,
      title: 'BMW 540i xDrive Executive',
      make: 'BMW',
      model_name: '540i xDrive',
      year: 2026,
      daily_rate: 128,
      location: 'Chicago, IL',
      seats: 5,
      transmission: 'Automatic',
      fuel_type: 'Hybrid',
      description:
        'Obsidian-black mild-hybrid inline-six executive sedan pairing effortless highway composure with wireless CarPlay, surround cameras, and driver assistance.',
      image_url: 'https://res.cloudinary.com/dhxmgl25b/image/upload/v1796156308/car_executive_sedan_1796148460468_u5zalb.jpg',
      is_available: true,
      created_at: nowIso,
    },
    {
      id: 5,
      owner: 1,
      category: 5,
      title: 'Mercedes-Benz EQS 580 4MATIC',
      make: 'Mercedes-Benz',
      model_name: 'EQS 580',
      year: 2026,
      daily_rate: 245,
      location: 'Miami, FL',
      seats: 5,
      transmission: 'Automatic',
      fuel_type: 'Electric',
      description:
        'Flagship silver grand tourer featuring rear-axle steering, Burmester 3D surround sound, multicontour lounge seating, and whisper-silent cabin isolation.',
      image_url: 'https://res.cloudinary.com/dhxmgl25b/image/upload/v1796156310/hero_modern_fleet_1796148457674_lgyvlw.jpg',
      is_available: true,
      created_at: nowIso,
    },
    {
      id: 6,
      owner: 1,
      category: 6,
      title: 'Mercedes-Benz V-Class Tourer',
      make: 'Mercedes-Benz',
      model_name: 'V-Class',
      year: 2025,
      daily_rate: 135,
      location: 'Denver, CO',
      seats: 7,
      transmission: 'Automatic',
      fuel_type: 'Diesel',
      description:
        'Satin-silver seven-passenger luxury tourer with dual power sliding doors, modular captain chairs, tri-zone climate control, and ample ski or luggage storage.',
      image_url: 'https://res.cloudinary.com/dhxmgl25b/image/upload/v1796156308/car_adventure_van_1796148464688_fzyyph.jpg',
      is_available: true,
      created_at: nowIso,
    },
  ];

  const offsetIsoDate = (daysFromToday: number): string => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + daysFromToday);
    return d.toISOString().slice(0, 10);
  };

  const bookings: StoredBooking[] = [
    {
      id: 1,
      vehicle: 1,
      client: 2,
      start_date: offsetIsoDate(8),
      end_date: offsetIsoDate(10),
      total_price: 495,
      status: 'confirmed',
      notes: 'Airport pickup at SFO Terminal 2.',
      created_at: nowIso,
    },
    {
      id: 2,
      vehicle: 2,
      client: 2,
      start_date: offsetIsoDate(18),
      end_date: offsetIsoDate(20),
      total_price: 444,
      status: 'confirmed',
      notes: 'Weekend trip to Snoqualmie.',
      created_at: nowIso,
    },
  ];

  return {
    nextUserId: 3,
    nextVehicleId: 7,
    nextBookingId: 3,
    users,
    categories,
    vehicles,
    bookings,
  };
}

function loadStore(): RentalStore {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as RentalStore;
      if (parsed && Array.isArray(parsed.vehicles) && Array.isArray(parsed.users)) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Failed to read store, re-seeding:', err);
  }
  const fresh = buildInitialStore();
  saveStore(fresh);
  return fresh;
}

function saveStore(store: RentalStore): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tempPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tempPath, STORE_PATH);
}

const store = loadStore();

function toPublicUser(u: StoredUser): User {
  return {
    id: u.id,
    email: u.email,
    full_name: u.full_name,
    phone: u.phone,
    role: u.role,
    date_joined: u.date_joined,
  };
}

function hydrateVehicle(v: StoredVehicle): Vehicle {
  const owner = store.users.find((u) => u.id === v.owner);
  const category = store.categories.find((c) => c.id === v.category);
  const booked_dates = store.bookings
    .filter((b) => b.vehicle === v.id && b.status !== 'cancelled')
    .sort((a, b) => a.start_date.localeCompare(b.start_date))
    .map((b) => ({
      id: b.id,
      start_date: b.start_date,
      end_date: b.end_date,
      status: b.status,
    }));

  return {
    ...v,
    owner_name: owner?.full_name || 'Verified Owner',
    category_name: category?.name || 'Sedan',
    category_slug: category?.slug || 'sedan',
    booked_dates,
  };
}

function hydrateBooking(b: StoredBooking): Booking {
  const vehicle = store.vehicles.find((v) => v.id === b.vehicle);
  const category = vehicle
    ? store.categories.find((c) => c.id === vehicle.category)
    : undefined;
  const owner = vehicle
    ? store.users.find((u) => u.id === vehicle.owner)
    : undefined;
  const client = store.users.find((u) => u.id === b.client);

  return {
    ...b,
    vehicle_title: vehicle?.title || 'Vehicle',
    vehicle_category: category?.name || 'Vehicle',
    vehicle_image: vehicle?.image_url || '',
    client_name: client?.full_name || 'Client',
    client_email: client?.email || '',
    owner_name: owner?.full_name || 'Car Owner',
  };
}

function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ detail: 'Authentication credentials were not provided.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ detail: 'Invalid or expired session token.' });
    return;
  }
  const user = store.users.find((u) => u.id === payload.sub);
  if (!user) {
    res.status(401).json({ detail: 'Account not found.' });
    return;
  }
  req.authUser = user;
  next();
}

function getTodayIsoServer(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // Optional CORS for split frontend/API hosting
  if (ALLOWED_CORS_ORIGINS.size > 0) {
    app.use('/api', (req, res, next) => {
      const origin = req.headers.origin;
      if (origin && ALLOWED_CORS_ORIGINS.has(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Authorization,Content-Type');
      }
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
      next();
    });
  }

  app.use(express.json({ limit: '1mb' }));

  // Health endpoints
  const healthPayload = { service: 'EasyRent REST API', status: 'ok' };
  app.get('/health', (_req, res) => {
    res.json(healthPayload);
  });
  app.get('/api/health/', (_req, res) => {
    res.json(healthPayload);
  });

  // Auth: Register Owner or Client
  app.post('/api/auth/register/', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const full_name = String(req.body?.full_name || '').trim();
    const phone = String(req.body?.phone || '').trim().slice(0, 32);
    const password = String(req.body?.password || '');
    const role = String(req.body?.role || 'client') as UserRole;

    if (!EMAIL_RE.test(email)) {
      res.status(400).json({ detail: 'Enter a valid email address.' });
      return;
    }
    if (full_name.length < 2 || full_name.length > 120) {
      res.status(400).json({ detail: 'Full name must be between 2 and 120 characters.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ detail: 'Password must be at least 8 characters long.' });
      return;
    }
    if (!VALID_ROLES.has(role)) {
      res.status(400).json({ detail: "Account type must be 'owner' or 'client'." });
      return;
    }
    if (store.users.some((u) => u.email === email)) {
      res.status(400).json({ detail: 'An account with this email already exists.' });
      return;
    }

    const newUser: StoredUser = {
      id: store.nextUserId++,
      email,
      full_name,
      phone,
      role,
      date_joined: new Date().toISOString(),
      password_hash: hashPassword(password),
    };
    store.users.push(newUser);
    saveStore(store);

    res.status(201).json({
      user: toPublicUser(newUser),
      access: signToken(newUser),
    });
  });

  // Auth: Login
  app.post('/api/auth/login/', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    const user = store.users.find((u) => u.email === email);
    if (!user || !verifyPassword(password, user.password_hash)) {
      res.status(401).json({ detail: 'Invalid email or password.' });
      return;
    }

    res.json({
      user: toPublicUser(user),
      access: signToken(user),
    });
  });

  // Auth: Current User
  app.get('/api/auth/me/', requireAuth, (req: AuthRequest, res) => {
    res.json(toPublicUser(req.authUser!));
  });

  // Categories list
  app.get('/api/categories/', (_req, res) => {
    const result = store.categories.map((cat) => ({
      ...cat,
      vehicle_count: store.vehicles.filter((v) => v.category === cat.id).length,
    }));
    res.json(result);
  });

  // Vehicles list (with category, search, owner_only filtering)
  app.get('/api/vehicles/', (req, res) => {
    const categorySlug = String(req.query.category || '').trim().toLowerCase();
    const search = String(req.query.search || '').trim().toLowerCase();
    const sort = String(req.query.sort || 'newest').trim();
    const ownerIdParam = req.query.owner ? Number(req.query.owner) : null;

    let list = store.vehicles.map(hydrateVehicle);

    if (categorySlug && categorySlug !== 'all') {
      list = list.filter((v) => v.category_slug === categorySlug);
    }
    if (ownerIdParam && Number.isFinite(ownerIdParam)) {
      list = list.filter((v) => v.owner === ownerIdParam);
    }
    if (search) {
      list = list.filter(
        (v) =>
          v.title.toLowerCase().includes(search) ||
          v.make.toLowerCase().includes(search) ||
          v.model_name.toLowerCase().includes(search) ||
          v.location.toLowerCase().includes(search) ||
          v.category_name.toLowerCase().includes(search)
      );
    }

    if (sort === 'price_asc') {
      list.sort((a, b) => a.daily_rate - b.daily_rate);
    } else if (sort === 'price_desc') {
      list.sort((a, b) => b.daily_rate - a.daily_rate);
    } else {
      list.sort((a, b) => b.id - a.id);
    }

    res.json(list);
  });

  // Vehicle detail
  app.get('/api/vehicles/:id/', (req, res) => {
    const id = Number(req.params.id);
    const vehicle = store.vehicles.find((v) => v.id === id);
    if (!vehicle) {
      res.status(404).json({ detail: 'Vehicle not found.' });
      return;
    }
    res.json(hydrateVehicle(vehicle));
  });

  // Create Vehicle (Car Owners only)
  app.post('/api/vehicles/', requireAuth, (req: AuthRequest, res) => {
    const user = req.authUser!;
    if (user.role !== 'owner') {
      res.status(403).json({ detail: 'Only car owner accounts can list vehicles.' });
      return;
    }

    const title = String(req.body?.title || '').trim();
    const make = String(req.body?.make || '').trim();
    const model_name = String(req.body?.model_name || '').trim();
    const location = String(req.body?.location || '').trim();
    const description = String(req.body?.description || '').trim();
    const year = Number(req.body?.year);
    const daily_rate = Number(req.body?.daily_rate);
    const seats = Number(req.body?.seats || 5);
    const categoryId = Number(req.body?.category);
    const transmission = String(req.body?.transmission || 'Automatic') as TransmissionType;
    const fuel_type = String(req.body?.fuel_type || 'Petrol') as FuelType;
    const image_url = String(req.body?.image_url || '').trim();

    if (title.length < 3 || title.length > 140) {
      res.status(400).json({ detail: 'Vehicle title must be between 3 and 140 characters.' });
      return;
    }
    if (!make || !model_name || !location) {
      res.status(400).json({ detail: 'Make, model, and pickup location are required.' });
      return;
    }
    const maxModelYear = new Date().getUTCFullYear() + 2;
    if (!Number.isInteger(year) || year < 1990 || year > maxModelYear) {
      res.status(400).json({ detail: `Enter a valid model year between 1990 and ${maxModelYear}.` });
      return;
    }
    if (!Number.isFinite(daily_rate) || daily_rate <= 0 || daily_rate > 10000) {
      res.status(400).json({ detail: 'Daily rate must be a positive amount.' });
      return;
    }
    if (!Number.isInteger(seats) || seats < 1 || seats > 15) {
      res.status(400).json({ detail: 'Seats must be between 1 and 15.' });
      return;
    }
    const category = store.categories.find((c) => c.id === categoryId);
    if (!category) {
      res.status(400).json({ detail: 'Select a valid vehicle category.' });
      return;
    }
    if (!VALID_TRANSMISSIONS.has(transmission) || !VALID_FUELS.has(fuel_type)) {
      res.status(400).json({ detail: 'Invalid transmission or fuel type.' });
      return;
    }
    if (!isSafeImageUrl(image_url)) {
      res.status(400).json({ detail: 'Image URL must be an https:// link or studio preset.' });
      return;
    }

    const defaultImagesBySlug: Record<string, string> = {
      electric: 'https://res.cloudinary.com/dhxmgl25b/image/upload/v1796156308/car_electric_sedan_1796148460285_nvww8w.jpg',
      suv: 'https://res.cloudinary.com/dhxmgl25b/image/upload/v1796156308/car_luxury_suv_1796148458327_h0zpsk.jpg',
      sports: 'https://res.cloudinary.com/dhxmgl25b/image/upload/v1796156308/car_sports_coupe_1796148460714_y5epih.jpg',
      sedan: 'https://res.cloudinary.com/dhxmgl25b/image/upload/v1796156308/car_executive_sedan_1796148460468_u5zalb.jpg',
      luxury: 'https://res.cloudinary.com/dhxmgl25b/image/upload/v1796156310/hero_modern_fleet_1796148457674_lgyvlw.jpg',
      van: 'https://res.cloudinary.com/dhxmgl25b/image/upload/v1796156308/car_adventure_van_1796148464688_fzyyph.jpg',
    };

    const newVehicle: StoredVehicle = {
      id: store.nextVehicleId++,
      owner: user.id,
      category: category.id,
      title,
      make,
      model_name,
      year,
      daily_rate: Math.round(daily_rate * 100) / 100,
      location,
      seats,
      transmission,
      fuel_type,
      description:
        description ||
        `Well-maintained ${year} ${make} ${model_name} available for flexible daily rentals in ${location}.`,
      image_url: image_url || defaultImagesBySlug[category.slug] || defaultImagesBySlug.sedan,
      is_available: true,
      created_at: new Date().toISOString(),
    };

    store.vehicles.push(newVehicle);
    saveStore(store);

    res.status(201).json(hydrateVehicle(newVehicle));
  });

  // Update Vehicle (Owning Car Owner only)
  app.patch('/api/vehicles/:id/', requireAuth, (req: AuthRequest, res) => {
    const user = req.authUser!;
    const id = Number(req.params.id);
    const vehicle = store.vehicles.find((v) => v.id === id);
    if (!vehicle) {
      res.status(404).json({ detail: 'Vehicle not found.' });
      return;
    }
    if (user.role !== 'owner' || vehicle.owner !== user.id) {
      res.status(403).json({ detail: 'You can only edit vehicles that you own.' });
      return;
    }

    if (typeof req.body?.is_available === 'boolean') {
      vehicle.is_available = req.body.is_available;
    }
    if (req.body?.daily_rate !== undefined) {
      const rate = Number(req.body.daily_rate);
      if (!Number.isFinite(rate) || rate <= 0 || rate > 10000) {
        res.status(400).json({ detail: 'Daily rate must be a positive amount.' });
        return;
      }
      vehicle.daily_rate = Math.round(rate * 100) / 100;
    }
    if (typeof req.body?.location === 'string' && req.body.location.trim()) {
      vehicle.location = req.body.location.trim();
    }
    if (typeof req.body?.title === 'string' && req.body.title.trim().length >= 3) {
      vehicle.title = req.body.title.trim();
    }

    saveStore(store);
    res.json(hydrateVehicle(vehicle));
  });

  // Delete Vehicle (Owning Car Owner only)
  app.delete('/api/vehicles/:id/', requireAuth, (req: AuthRequest, res) => {
    const user = req.authUser!;
    const id = Number(req.params.id);
    const idx = store.vehicles.findIndex((v) => v.id === id);
    if (idx === -1) {
      res.status(404).json({ detail: 'Vehicle not found.' });
      return;
    }
    if (user.role !== 'owner' || store.vehicles[idx].owner !== user.id) {
      res.status(403).json({ detail: 'You can only remove vehicles that you own.' });
      return;
    }

    store.vehicles.splice(idx, 1);
    store.bookings = store.bookings.filter((b) => b.vehicle !== id);
    saveStore(store);
    res.status(204).end();
  });

  // List Bookings (Client sees own bookings; Owner sees bookings on their vehicles)
  app.get('/api/bookings/', requireAuth, (req: AuthRequest, res) => {
    const user = req.authUser!;
    let list: StoredBooking[];
    if (user.role === 'owner') {
      const ownedVehicleIds = new Set(
        store.vehicles.filter((v) => v.owner === user.id).map((v) => v.id)
      );
      list = store.bookings.filter((b) => ownedVehicleIds.has(b.vehicle));
    } else {
      list = store.bookings.filter((b) => b.client === user.id);
    }

    list = [...list].sort((a, b) => b.id - a.id);
    res.json(list.map(hydrateBooking));
  });

  // Create Booking (Clients only, strict inclusive overlap rejection)
  app.post('/api/bookings/', requireAuth, (req: AuthRequest, res) => {
    const user = req.authUser!;
    if (user.role !== 'client') {
      res.status(403).json({
        detail: 'Car owner accounts cannot book vehicles. Sign in with a Client account to reserve a vehicle.',
      });
      return;
    }

    const vehicleId = Number(req.body?.vehicle);
    const start_date = String(req.body?.start_date || '').trim();
    const end_date = String(req.body?.end_date || '').trim();
    const notes = String(req.body?.notes || '').trim().slice(0, 500);

    const vehicle = store.vehicles.find((v) => v.id === vehicleId);
    if (!vehicle) {
      res.status(404).json({ detail: 'Vehicle not found.' });
      return;
    }
    if (!vehicle.is_available) {
      res.status(400).json({ detail: 'This vehicle is currently paused by its owner.' });
      return;
    }

    const existingRanges = store.bookings
      .filter((b) => b.vehicle === vehicle.id)
      .map((b) => ({
        id: b.id,
        start_date: b.start_date,
        end_date: b.end_date,
        status: b.status,
      }));

    const validation = validateBookingRequest({
      startDate: start_date,
      endDate: end_date,
      dailyRate: vehicle.daily_rate,
      existingBookings: existingRanges,
      todayIso: getTodayIsoServer(),
    });

    if (!validation.valid) {
      const statusCode = validation.conflict ? 409 : 400;
      res.status(statusCode).json({
        detail: validation.error,
        conflict: validation.conflict || null,
      });
      return;
    }

    const newBooking: StoredBooking = {
      id: store.nextBookingId++,
      vehicle: vehicle.id,
      client: user.id,
      start_date,
      end_date,
      total_price: calculateTotalPrice(vehicle.daily_rate, start_date, end_date),
      status: 'confirmed',
      notes,
      created_at: new Date().toISOString(),
    };

    store.bookings.push(newBooking);
    saveStore(store);

    res.status(201).json(hydrateBooking(newBooking));
  });

  // Update Booking Status (Owner can confirm/cancel on their vehicles; Client can cancel own booking)
  app.patch('/api/bookings/:id/status/', requireAuth, (req: AuthRequest, res) => {
    const user = req.authUser!;
    const id = Number(req.params.id);
    const booking = store.bookings.find((b) => b.id === id);
    if (!booking) {
      res.status(404).json({ detail: 'Booking not found.' });
      return;
    }

    const nextStatus = String(req.body?.status || '') as BookingStatus;
    if (nextStatus !== 'confirmed' && nextStatus !== 'cancelled') {
      res.status(400).json({ detail: "Status must be 'confirmed' or 'cancelled'." });
      return;
    }

    const vehicle = store.vehicles.find((v) => v.id === booking.vehicle);
    const isBookingClient = booking.client === user.id;
    const isVehicleOwner = vehicle && vehicle.owner === user.id;

    if (!isBookingClient && !isVehicleOwner) {
      res.status(403).json({ detail: 'You do not have permission to update this booking.' });
      return;
    }
    if (user.role === 'client' && nextStatus !== 'cancelled') {
      res.status(403).json({ detail: 'Clients may only cancel their own bookings.' });
      return;
    }

    booking.status = nextStatus;
    saveStore(store);
    res.json(hydrateBooking(booking));
  });

  // API 404 handler (prevent returning HTML for unknown API endpoints)
  app.use('/api', (_req, res) => {
    res.status(404).json({ detail: 'API endpoint not found.' });
  });

  // JSON syntax & unexpected error handler
  app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    if (err.type === 'entity.parse.failed') {
      res.status(400).json({ detail: 'Invalid JSON request body.' });
      return;
    }
    console.error('[EasyRent] Unhandled server error:', err);
    res.status(err.status || 500).json({ detail: 'Internal server error.' });
  });

  // Mount Vite middleware in dev or serve dist in production
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    if (fs.existsSync(indexHtml)) {
      app.use(
        '/assets',
        express.static(path.join(distDir, 'assets'), {
          maxAge: '1y',
          immutable: true,
        })
      );
      app.use(
        express.static(distDir, {
          index: false,
          maxAge: '1d',
        })
      );
      app.get('*', (_req, res) => {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(indexHtml);
      });
    } else {
      // API-only production mode (e.g. Render backend paired with Vercel frontend)
      app.get('/', (_req, res) => {
        res.json({
          service: 'EasyRent REST API',
          status: 'ok',
          health: '/api/health/',
        });
      });
    }
  }

  const PORT = Number(process.env.PORT) || 3000;
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `EasyRent server (${isProd ? 'production' : 'development'}) running on http://0.0.0.0:${PORT}`
    );
  });

  const shutdown = (signal: string) => {
    console.log(`[EasyRent] Received ${signal}, shutting down gracefully...`);
    server.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer();
