import type {
  CartItem,
  CurrencyCode,
  LanguageCode,
  ProductItem,
} from '../types/store.ts';
import { TRANSLATIONS } from '../i18n/translations.ts';

const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  USD: '$',
  EUR: '€',
  BRL: 'R$',
};

const PRODUCT_ID_PATTERN = /^[a-zA-Z0-9_-]{1,32}$/;
const MAX_CART_ENTRIES = 25;

export function isValidCurrency(value: unknown): value is CurrencyCode {
  return value === 'USD' || value === 'EUR' || value === 'BRL';
}

export function isValidLanguage(value: unknown): value is LanguageCode {
  return value === 'en' || value === 'pt' || value === 'es';
}

export function isSafeProductId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    PRODUCT_ID_PATTERN.test(value) &&
    value !== '__proto__' &&
    value !== 'constructor' &&
    value !== 'prototype'
  );
}

export function sanitizeAllowedExternalUrl(
  value: unknown,
  allowedHosts: readonly string[],
  fallbackUrl: string
): string {
  if (typeof value !== 'string') return fallbackUrl;
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol !== 'https:') return fallbackUrl;
    if (parsed.username || parsed.password) return fallbackUrl;
    if (!allowedHosts.includes(parsed.hostname.toLowerCase())) return fallbackUrl;
    return parsed.toString();
  } catch {
    return fallbackUrl;
  }
}

export function deepFreeze<T>(value: T): T {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  const obj = value as Record<string, unknown>;
  for (const key of Object.keys(obj)) {
    deepFreeze(obj[key]);
  }
  return Object.freeze(value);
}

export function formatPrice(amount: number, currency: CurrencyCode): string {
  const safeAmount = Number.isFinite(amount) && amount >= 0 ? amount : 0;
  const symbol = CURRENCY_SYMBOLS[currency];
  return `${symbol}${safeAmount.toFixed(2)}`;
}

export function getProductPrice(product: ProductItem, currency: CurrencyCode): number {
  const price = product.prices[currency];
  return Number.isFinite(price) && price >= 0 ? price : 0;
}

export function isSoldOut(product: ProductItem): boolean {
  return !product.active || !Number.isFinite(product.stock) || product.stock <= 0;
}

export function getRemainingStockForCart(
  product: ProductItem,
  cartItems: CartItem[]
): number {
  if (isSoldOut(product)) return 0;
  const existing = cartItems.find((item) => item.productId === product.id);
  const currentQty = existing ? existing.quantity : 0;
  return Math.max(0, product.stock - currentQty);
}

export function canAddToCart(product: ProductItem, cartItems: CartItem[]): boolean {
  return getRemainingStockForCart(product, cartItems) > 0;
}

export function clampQuantity(quantity: number, maxStock: number): number {
  if (!Number.isFinite(quantity) || maxStock <= 0) return 0;
  const whole = Math.floor(quantity);
  if (whole < 1) return 0;
  return Math.min(whole, maxStock);
}

export function calculateCartSubtotal(
  cartItems: CartItem[],
  products: ProductItem[],
  currency: CurrencyCode
): number {
  let totalCents = 0;
  for (const item of cartItems) {
    const product = products.find((p) => p.id === item.productId);
    if (!product || isSoldOut(product)) continue;
    const validQty = clampQuantity(item.quantity, product.stock);
    if (validQty <= 0) continue;
    const unitCents = Math.round(getProductPrice(product, currency) * 100);
    totalCents += unitCents * validQty;
  }
  return totalCents / 100;
}

export function getCartTotalCount(cartItems: CartItem[]): number {
  return cartItems.reduce((sum, item) => sum + Math.max(0, Math.floor(item.quantity)), 0);
}

export function getProductDisplayLabel(
  product: Pick<ProductItem, 'id' | 'title' | 'size'>,
  language: LanguageCode
): string {
  const dict = TRANSLATIONS[language];
  const base = product.title ? product.title : `${dict.catalog.pieceLabel} ${product.id}`;
  return product.size ? `${base} (${product.size})` : base;
}

export function buildLocalPickupWhatsAppUrl(
  baseWhatsappUrl: string,
  productOrId: string | Pick<ProductItem, 'id' | 'title' | 'size'>,
  language: LanguageCode
): string {
  const safeBase = sanitizeAllowedExternalUrl(
    baseWhatsappUrl,
    ['wa.me'],
    'https://wa.me/5511914872995'
  );
  const dict = TRANSLATIONS[language];
  const label =
    typeof productOrId === 'string'
      ? `${dict.catalog.pieceLabel} ${productOrId}`
      : getProductDisplayLabel(productOrId, language);
  const message = dict.whatsappMessages.localPickup(label);
  const target = new URL(safeBase);
  target.searchParams.set('text', message);
  return target.toString();
}

export function buildOrderWhatsAppUrl(
  baseWhatsappUrl: string,
  cartItems: CartItem[],
  products: ProductItem[],
  currency: CurrencyCode,
  language: LanguageCode
): string {
  const safeBase = sanitizeAllowedExternalUrl(
    baseWhatsappUrl,
    ['wa.me'],
    'https://wa.me/5511914872995'
  );
  const dict = TRANSLATIONS[language];
  const lines: string[] = [];

  for (const item of cartItems) {
    const product = products.find((p) => p.id === item.productId);
    if (!product || isSoldOut(product)) continue;
    const validQty = clampQuantity(item.quantity, product.stock);
    if (validQty <= 0) continue;
    const lineTotal = formatPrice(getProductPrice(product, currency) * validQty, currency);
    const label = getProductDisplayLabel(product, language);
    lines.push(`- ${label} x${validQty} (${lineTotal})`);
  }

  const subtotal = calculateCartSubtotal(cartItems, products, currency);
  const formattedSubtotal = formatPrice(subtotal, currency);
  const message = dict.whatsappMessages.orderInquiry(lines, formattedSubtotal, currency);
  const target = new URL(safeBase);
  target.searchParams.set('text', message);
  return target.toString();
}

export interface ServerValidationResult {
  valid: boolean;
  errorCode?: 'EMPTY_CART' | 'INVALID_INPUT' | 'ITEM_UNAVAILABLE' | 'INSUFFICIENT_STOCK';
  unavailableIds?: string[];
  validatedLines: Array<{
    productId: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    stockRemaining: number;
  }>;
  subtotal: number;
}

export function validateCheckoutRequest(
  rawItems: unknown,
  products: ProductItem[],
  currency: CurrencyCode
): ServerValidationResult {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return {
      valid: false,
      errorCode: 'EMPTY_CART',
      validatedLines: [],
      subtotal: 0,
    };
  }

  if (rawItems.length > MAX_CART_ENTRIES) {
    return {
      valid: false,
      errorCode: 'INVALID_INPUT',
      validatedLines: [],
      subtotal: 0,
    };
  }

  // Deduplicate & validate input shape strictly
  const requestedTotals = new Map<string, number>();
  for (const entry of rawItems) {
    if (
      typeof entry !== 'object' ||
      entry === null ||
      Array.isArray(entry) ||
      !isSafeProductId((entry as CartItem).productId) ||
      typeof (entry as CartItem).quantity !== 'number'
    ) {
      return {
        valid: false,
        errorCode: 'INVALID_INPUT',
        validatedLines: [],
        subtotal: 0,
      };
    }
    const { productId, quantity } = entry as CartItem;
    if (!Number.isSafeInteger(quantity) || quantity <= 0 || quantity > 99) {
      return {
        valid: false,
        errorCode: 'INVALID_INPUT',
        validatedLines: [],
        subtotal: 0,
      };
    }
    const nextQty = (requestedTotals.get(productId) ?? 0) + quantity;
    if (nextQty > 99) {
      return {
        valid: false,
        errorCode: 'INVALID_INPUT',
        validatedLines: [],
        subtotal: 0,
      };
    }
    requestedTotals.set(productId, nextQty);
  }

  const unavailableIds: string[] = [];
  const validatedLines: ServerValidationResult['validatedLines'] = [];
  let totalCents = 0;

  for (const [productId, qty] of requestedTotals.entries()) {
    const product = products.find((p) => p.id === productId);
    if (!product || isSoldOut(product)) {
      unavailableIds.push(productId);
      continue;
    }
    if (qty > product.stock) {
      return {
        valid: false,
        errorCode: 'INSUFFICIENT_STOCK',
        unavailableIds: [productId],
        validatedLines: [],
        subtotal: 0,
      };
    }
    const unitPrice = getProductPrice(product, currency);
    const unitCents = Math.round(unitPrice * 100);
    const lineCents = unitCents * qty;
    totalCents += lineCents;
    validatedLines.push({
      productId: product.id,
      quantity: qty,
      unitPrice,
      lineTotal: lineCents / 100,
      stockRemaining: product.stock,
    });
  }

  if (unavailableIds.length > 0) {
    return {
      valid: false,
      errorCode: 'ITEM_UNAVAILABLE',
      unavailableIds,
      validatedLines: [],
      subtotal: 0,
    };
  }

  return {
    valid: true,
    validatedLines,
    subtotal: totalCents / 100,
  };
}
