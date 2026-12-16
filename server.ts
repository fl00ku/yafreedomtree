import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildOrderWhatsAppUrl,
  deepFreeze,
  formatPrice,
  isValidCurrency,
  isValidLanguage,
  validateCheckoutRequest,
} from './src/utils/storeLogic.ts';
import type {
  CurrencyCode,
  LanguageCode,
  ProductItem,
  PublicStorefrontData,
} from './src/types/store.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STORE_DATA_PATH = path.resolve(__dirname, 'data', 'store.json');

interface RawStoreFile extends PublicStorefrontData {
  pricingSettings?: {
    localAddonBrl?: {
      amount: number;
      currency: string;
      enabled: boolean;
      purpose: string;
    };
  };
}

// Blocked internal files & config segments so neither static servers nor dev middleware expose them
const BLOCKED_EXACT_PATHS = new Set([
  '/server.ts',
  '/package.json',
  '/package-lock.json',
  '/bun.lock',
  '/tsconfig.json',
  '/vite.config.ts',
  '/metadata.json',
  '/walkthrough.md',
  '/index.html',
]);

const BLOCKED_PREFIXES = ['/data', '/.git', '/.env', '/.aistudio', '/.playwright-cli'];

function loadStoreConfig(): RawStoreFile {
  const raw = fs.readFileSync(STORE_DATA_PATH, 'utf-8');
  return deepFreeze(JSON.parse(raw) as RawStoreFile);
}

function sanitizePublicStorefront(raw: RawStoreFile): PublicStorefrontData {
  // Expose internal localAddonBrl only once its purpose is explicitly enabled
  const activeProducts: ProductItem[] = raw.products
    .filter((p) => p.active !== false)
    .map((p) => ({
      id: p.id,
      slug: p.slug,
      category: p.category,
      ...(p.title ? { title: p.title } : {}),
      ...(p.description ? { description: p.description } : {}),
      ...(p.size ? { size: p.size } : {}),
      ...(p.sizeNote ? { sizeNote: p.sizeNote } : {}),
      ...(p.conditionNote ? { conditionNote: p.conditionNote } : {}),
      image: p.image,
      ...(Array.isArray(p.gallery) && p.gallery.length > 0 ? { gallery: p.gallery } : {}),
      alt: p.alt,
      prices: {
        USD: p.prices.USD,
        EUR: p.prices.EUR,
        BRL: p.prices.BRL,
      },
      stock: Math.max(0, Math.floor(p.stock)),
      active: Boolean(p.active),
    }));

  const localAddon = raw.pricingSettings?.localAddonBrl;
  const localPickup =
    localAddon && localAddon.enabled && localAddon.purpose === 'local_pickup'
      ? {
          amount: localAddon.amount,
          currency: 'BRL' as const,
          enabled: true,
        }
      : undefined;

  return deepFreeze({
    brand: {
      name: raw.brand.name,
      displayName: raw.brand.displayName,
      city: raw.brand.city,
      instagramHandle: raw.brand.instagramHandle,
      instagramUrl: raw.brand.instagramUrl,
      whatsappDisplay: raw.brand.whatsappDisplay,
      whatsappUrl: raw.brand.whatsappUrl,
    },
    hero: {
      enabled: Boolean(raw.hero.enabled),
      videoUrl: raw.hero.videoUrl,
      fallbackLabel: raw.hero.fallbackLabel,
    },
    currencies: raw.currencies,
    languages: raw.languages,
    ...(localPickup ? { localPickup } : {}),
    checkout: raw.checkout,
    categories: raw.categories,
    products: activeProducts,
  });
}

function createSlidingRateLimiter(windowMs: number, maxRequests: number) {
  const hits = new Map<string, number[]>();

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const timestamps = hits.get(clientIp) ?? [];
    const recent = timestamps.filter((t) => now - t < windowMs);

    if (recent.length >= maxRequests) {
      res.setHeader('Retry-After', String(Math.ceil(windowMs / 1000)));
      res.status(429).json({ ok: false, message: 'RATE_LIMIT_EXCEEDED' });
      return;
    }

    recent.push(now);
    hits.set(clientIp, recent);

    if (hits.size > 2000) {
      for (const [key, list] of hits.entries()) {
        if (list.every((t) => now - t >= windowMs)) {
          hits.delete(key);
        }
      }
    }

    next();
  };
}

function hasAllowedSameOrigin(req: Request): boolean {
  const originHeader = req.get('origin');
  if (!originHeader) {
    // Same-origin non-fetch or headless requests without Origin are handled on read-only/stateless endpoints;
    // still check Sec-Fetch-Site when present.
    const fetchSite = req.get('sec-fetch-site');
    if (fetchSite && fetchSite === 'cross-site') {
      return false;
    }
    return true;
  }

  try {
    const originHost = new URL(originHeader).host.toLowerCase();
    const forwardedHost = req.get('x-forwarded-host');
    const hostHeader = forwardedHost || req.get('host');
    if (!hostHeader) return false;
    const expectedHost = hostHeader.split(',')[0].trim().toLowerCase();
    return originHost === expectedHost;
  } catch {
    return false;
  }
}

function isBlockedNormalizedPath(rawUrlPath: string, isProd: boolean): boolean {
  let decoded: string;
  try {
    decoded = decodeURIComponent(rawUrlPath);
  } catch {
    return true;
  }

  if (decoded.includes('\0') || decoded.includes('\\') || decoded.includes('..')) {
    return true;
  }

  const normalized = path.posix.normalize(decoded).toLowerCase();
  if (normalized.includes('.env')) {
    return true;
  }

  // Allow Vite's dev-mode pre-bundled dependency cache while blocking all dotfiles/dotdirs
  if (!isProd && normalized.startsWith('/node_modules/.vite/')) {
    return false;
  }

  // Block hidden dotfile/dotdir segments
  const segments = normalized.split('/').filter(Boolean);
  if (segments.some((seg) => seg.startsWith('.'))) {
    return true;
  }

  if (BLOCKED_EXACT_PATHS.has(normalized)) {
    return true;
  }

  if (BLOCKED_PREFIXES.some((prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`))) {
    return true;
  }

  if (normalized.endsWith('.test.ts') || normalized.endsWith('.map')) {
    return true;
  }

  if (isProd && (normalized === '/src' || normalized.startsWith('/src/'))) {
    return true;
  }

  return false;
}

async function createServer() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.set('etag', false);

  // Hardened baseline security headers & Content Security Policy (iframe-safe for AI Studio preview)
  app.use((req, res, next) => {
    const scriptPolicy = isProd ? "script-src 'self'" : "script-src 'self' 'unsafe-inline'";
    const connectPolicy = isProd ? "connect-src 'self'" : "connect-src 'self' ws: wss:";
    const csp = [
      "default-src 'self'",
      scriptPolicy,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: blob:",
      "media-src 'self' blob:",
      connectPolicy,
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; ');

    res.setHeader('Content-Security-Policy', csp);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()'
    );
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');

    if (req.secure || req.get('x-forwarded-proto') === 'https') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }

    next();
  });

  // Strict method and path blocking before any handler or static/Vite middleware
  app.use((req, res, next) => {
    if (isBlockedNormalizedPath(req.path, isProd)) {
      res.status(403).end();
      return;
    }

    const method = req.method.toUpperCase();
    if (method === 'POST' && req.path === '/api/checkout/prepare') {
      next();
      return;
    }

    if (method === 'GET' || method === 'HEAD') {
      next();
      return;
    }

    res.status(405).json({ ok: false, message: 'Method not allowed.' });
  });

  app.use(express.json({ limit: '8kb', strict: true }));

  const storefrontLimiter = createSlidingRateLimiter(60_000, 90);
  const checkoutLimiter = createSlidingRateLimiter(60_000, 25);

  // Public read-only storefront endpoint
  app.get('/api/storefront', storefrontLimiter, (_req, res) => {
    try {
      const store = loadStoreConfig();
      res.setHeader('Cache-Control', 'no-store');
      res.json(sanitizePublicStorefront(store));
    } catch {
      res.status(500).json({ ok: false, message: 'Unable to load storefront catalog.' });
    }
  });

  // Server-side inventory & pricing validation for direct WhatsApp order preparation
  app.post('/api/checkout/prepare', checkoutLimiter, (req, res) => {
    try {
      res.setHeader('Cache-Control', 'no-store');

      if (!hasAllowedSameOrigin(req)) {
        res.status(403).json({ ok: false, message: 'FORBIDDEN_ORIGIN' });
        return;
      }

      if (!req.is('application/json')) {
        res.status(415).json({ ok: false, message: 'UNSUPPORTED_MEDIA_TYPE' });
        return;
      }

      const body = req.body as Record<string, unknown> | undefined;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        res.status(400).json({ ok: false, message: 'INVALID_REQUEST' });
        return;
      }

      if (!isValidCurrency(body.currency) || !isValidLanguage(body.language)) {
        res.status(400).json({ ok: false, message: 'INVALID_REQUEST' });
        return;
      }

      const currency: CurrencyCode = body.currency;
      const language: LanguageCode = body.language;

      const store = loadStoreConfig();
      const validation = validateCheckoutRequest(body.items, store.products, currency);

      if (!validation.valid) {
        const status =
          validation.errorCode === 'ITEM_UNAVAILABLE' ||
          validation.errorCode === 'INSUFFICIENT_STOCK'
            ? 409
            : 400;
        res.status(status).json({
          ok: false,
          message: validation.errorCode,
          unavailableIds: validation.unavailableIds ?? [],
        });
        return;
      }

      const whatsappUrl = buildOrderWhatsAppUrl(
        store.brand.whatsappUrl,
        validation.validatedLines.map((line) => ({
          productId: line.productId,
          quantity: line.quantity,
        })),
        store.products,
        currency,
        language
      );

      res.json({
        ok: true,
        providerStatus: store.checkout.provider === 'unconfigured' ? 'unconfigured' : 'ready',
        currency,
        subtotal: validation.subtotal,
        formattedSubtotal: formatPrice(validation.subtotal, currency),
        items: validation.validatedLines,
        whatsappUrl,
      });
    } catch {
      res.status(500).json({ ok: false, message: 'CHECKOUT_PREPARATION_ERROR' });
    }
  });

  // Explicitly block any product/stock/admin/unknown API routes
  app.all('/api/products*', (_req, res) => {
    res.status(405).json({ ok: false, message: 'Public inventory modification is disabled.' });
  });
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ ok: false, message: 'Not found.' });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { dotfiles: 'ignore' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Safe Express error handler: never expose stack traces or parse internals
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const statusCode =
      typeof err === 'object' &&
      err !== null &&
      'status' in err &&
      typeof (err as { status?: unknown }).status === 'number'
        ? (err as { status: number }).status
        : 400;
    if (statusCode === 413) {
      res.status(413).json({ ok: false, message: 'PAYLOAD_TOO_LARGE' });
      return;
    }
    res.status(statusCode >= 400 && statusCode < 500 ? statusCode : 500).json({
      ok: false,
      message: statusCode < 500 ? 'INVALID_REQUEST' : 'INTERNAL_ERROR',
    });
  });

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`yafreedomtree server running on port ${port}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
