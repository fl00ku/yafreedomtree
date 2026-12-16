import { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { TRANSLATIONS } from './i18n/translations.ts';
import type {
  CartItem,
  CurrencyCode,
  LanguageCode,
  PublicStorefrontData,
} from './types/store.ts';
import {
  clampQuantity,
  deepFreeze,
  getCartTotalCount,
  isSafeProductId,
  isValidCurrency,
  isValidLanguage,
  sanitizeAllowedExternalUrl,
} from './utils/storeLogic.ts';
import { Header } from './components/Header.tsx';
import { VideoHero } from './components/VideoHero.tsx';
import { ProductGrid } from './components/ProductGrid.tsx';
import { ProductDetail } from './components/ProductDetail.tsx';
import { MenuOverlay } from './components/MenuOverlay.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { ContactModal } from './components/ContactModal.tsx';
import { Footer } from './components/Footer.tsx';
import { PUBLIC_STOREFRONT_FALLBACK } from './data/publicCatalog.ts';

const STORAGE_KEYS = {
  language: 'yft_language',
  currency: 'yft_currency',
  cart: 'yft_cart',
} as const;

function parseRouteFromPath(pathname: string): { view: 'home' } | { view: 'product'; slug: string } {
  const match = pathname.match(/^\/product\/([^/]+)\/?$/);
  if (match && match[1]) {
    return { view: 'product', slug: decodeURIComponent(match[1]) };
  }
  return { view: 'home' };
}

function readStoredLanguage(fallback: LanguageCode): LanguageCode {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.language);
    return isValidLanguage(saved) ? saved : fallback;
  } catch {
    return fallback;
  }
}

function readStoredCurrency(fallback: CurrencyCode): CurrencyCode {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.currency);
    return isValidCurrency(saved) ? saved : fallback;
  } catch {
    return fallback;
  }
}

function readStoredCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.cart);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is CartItem =>
          typeof item === 'object' &&
          item !== null &&
          isSafeProductId((item as CartItem).productId) &&
          typeof (item as CartItem).quantity === 'number' &&
          Number.isSafeInteger((item as CartItem).quantity) &&
          (item as CartItem).quantity > 0 &&
          (item as CartItem).quantity <= 99
      )
      .slice(0, 25);
  } catch {
    return [];
  }
}

export default function App() {
  const [storefront, setStorefront] = useState<PublicStorefrontData | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [route, setRoute] = useState(() => parseRouteFromPath(window.location.pathname));
  const [language, setLanguage] = useState<LanguageCode>(() => readStoredLanguage('en'));
  const [currency, setCurrency] = useState<CurrencyCode>(() => readStoredCurrency('USD'));
  const [cartItems, setCartItems] = useState<CartItem[]>(() => readStoredCart());
  const [selectedCategory, setSelectedCategory] = useState('all');

  const [menuOpen, setMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

  // Sync storefront catalog & inventory from backend API (with frozen static-host fallback)
  useEffect(() => {
    let active = true;

    const applyStorefront = (data: PublicStorefrontData) => {
      if (!active) return;
      const safeStorefront = deepFreeze({
        ...data,
        brand: {
          ...data.brand,
          instagramUrl: sanitizeAllowedExternalUrl(
            data.brand.instagramUrl,
            ['www.instagram.com', 'instagram.com'],
            'https://www.instagram.com/yafreedomtree/'
          ),
          whatsappUrl: sanitizeAllowedExternalUrl(
            data.brand.whatsappUrl,
            ['wa.me'],
            'https://wa.me/5511914872995'
          ),
        },
      });
      setStorefront(safeStorefront);
      setLoadFailed(false);
      // Clamp any persisted cart items against authoritative stock
      setCartItems((prev) =>
        prev
          .map((item) => {
            const prod = safeStorefront.products.find((p) => p.id === item.productId);
            if (!prod) return null;
            const qty = clampQuantity(item.quantity, prod.stock);
            return qty > 0 ? { productId: prod.id, quantity: qty } : null;
          })
          .filter((item): item is CartItem => item !== null)
      );
    };

    fetch('/api/storefront', { cache: 'no-store' })
      .then(async (res) => {
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) {
          throw new Error('STOREFRONT_STATIC_FALLBACK');
        }
        return (await res.json()) as PublicStorefrontData;
      })
      .then(applyStorefront)
      .catch(() => {
        applyStorefront(PUBLIC_STOREFRONT_FALLBACK);
      });
    return () => {
      active = false;
    };
  }, []);

  // Browser back/forward navigation support
  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRouteFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Persist user preferences and cart
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.language, language);
      document.documentElement.lang = language;
    } catch {
      // Ignore storage errors
    }
  }, [language]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.currency, currency);
    } catch {
      // Ignore storage errors
    }
  }, [currency]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cartItems));
    } catch {
      // Ignore storage errors
    }
  }, [cartItems]);

  const navigateToHome = useCallback(() => {
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    setRoute({ view: 'home' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigateToProduct = useCallback((slug: string) => {
    const targetPath = `/product/${encodeURIComponent(slug)}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute({ view: 'product', slug });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const scrollToCatalog = useCallback(() => {
    const el = document.getElementById('catalog-grid');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  const handleAddToCart = useCallback(
    (productId: string) => {
      if (!storefront) return;
      const product = storefront.products.find((p) => p.id === productId);
      if (!product || product.stock <= 0) return;

      setCartItems((prev) => {
        const existing = prev.find((i) => i.productId === productId);
        const currentQty = existing ? existing.quantity : 0;
        const nextQty = clampQuantity(currentQty + 1, product.stock);
        if (nextQty <= 0) return prev;
        if (existing) {
          return prev.map((i) =>
            i.productId === productId ? { ...i, quantity: nextQty } : i
          );
        }
        return [...prev, { productId, quantity: nextQty }];
      });
      setCartOpen(true);
    },
    [storefront]
  );

  const handleUpdateCartQuantity = useCallback(
    (productId: string, quantity: number) => {
      if (!storefront) return;
      const product = storefront.products.find((p) => p.id === productId);
      if (!product) return;
      const clamped = clampQuantity(quantity, product.stock);
      setCartItems((prev) => {
        if (clamped <= 0) {
          return prev.filter((i) => i.productId !== productId);
        }
        return prev.map((i) =>
          i.productId === productId ? { ...i, quantity: clamped } : i
        );
      });
    },
    [storefront]
  );

  const handleRemoveCartItem = useCallback((productId: string) => {
    setCartItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const t = TRANSLATIONS[language];
  const cartCount = getCartTotalCount(cartItems);

  if (loadFailed) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white text-[#0d0d0d] px-6 text-center gap-4">
        <span className="font-script text-[32px]">Yafreedomtree</span>
        <p className="text-[13px] text-[#737373]">{t.cart.networkError}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="glass-cta px-5 py-2.5 text-[12px] tracking-[0.08em] uppercase cursor-pointer"
        >
          {t.product.returnHome}
        </button>
      </div>
    );
  }

  if (!storefront) {
    return (
      <div className="min-h-screen bg-white text-[#0d0d0d] flex flex-col">
        <Header
          brandDisplayName="Yafreedomtree"
          cartCount={0}
          t={t}
          onNavigateHome={navigateToHome}
          onOpenMenu={() => {}}
          onOpenCart={() => {}}
        />
      </div>
    );
  }

  const activeProduct =
    route.view === 'product'
      ? storefront.products.find((p) => p.slug === route.slug || p.id === route.slug)
      : undefined;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-white text-[#0d0d0d]">
        <Header
          brandDisplayName={storefront.brand.displayName}
          cartCount={cartCount}
          t={t}
          onNavigateHome={navigateToHome}
          onOpenMenu={() => setMenuOpen(true)}
          onOpenCart={() => setCartOpen(true)}
        />

        <main className="flex-1 flex flex-col">
          {route.view === 'home' ? (
            <>
              <VideoHero hero={storefront.hero} />
              <ProductGrid
                products={storefront.products}
                categories={storefront.categories}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                currency={currency}
                language={language}
                t={t}
                onSelectProduct={navigateToProduct}
              />
            </>
          ) : (
            <ProductDetail
              product={activeProduct}
              cartItems={cartItems}
              currency={currency}
              language={language}
              supportedLanguages={storefront.languages.supported}
              whatsappBaseUrl={storefront.brand.whatsappUrl}
              localPickup={storefront.localPickup}
              t={t}
              onBackHome={navigateToHome}
              onChangeLanguage={setLanguage}
              onAddToCart={handleAddToCart}
            />
          )}
        </main>

        <Footer
          brand={storefront.brand}
          t={t}
          onOpenContact={() => setContactOpen(true)}
        />

        <MenuOverlay
          open={menuOpen}
          language={language}
          currency={currency}
          supportedLanguages={storefront.languages.supported}
          supportedCurrencies={storefront.currencies.supported}
          instagramUrl={storefront.brand.instagramUrl}
          t={t}
          onClose={() => setMenuOpen(false)}
          onSelectAllProducts={() => {
            navigateToHome();
            window.setTimeout(scrollToCatalog, 100);
          }}
          onOpenContact={() => setContactOpen(true)}
          onChangeLanguage={setLanguage}
          onChangeCurrency={setCurrency}
        />

        <CartDrawer
          open={cartOpen}
          cartItems={cartItems}
          products={storefront.products}
          currency={currency}
          language={language}
          t={t}
          onClose={() => setCartOpen(false)}
          onUpdateQuantity={handleUpdateCartQuantity}
          onRemoveItem={handleRemoveCartItem}
          onBrowseArchive={navigateToHome}
        />

        <ContactModal
          open={contactOpen}
          brand={storefront.brand}
          t={t}
          onClose={() => setContactOpen(false)}
        />
      </div>
    </MotionConfig>
  );
}
