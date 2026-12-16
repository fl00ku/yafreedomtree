import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLocalPickupWhatsAppUrl,
  buildOrderWhatsAppUrl,
  calculateCartSubtotal,
  canAddToCart,
  clampQuantity,
  deepFreeze,
  formatPrice,
  isSafeProductId,
  isSoldOut,
  sanitizeAllowedExternalUrl,
  validateCheckoutRequest,
} from './storeLogic.ts';
import type { ProductItem } from '../types/store.ts';

const SAMPLE_PRODUCTS: ProductItem[] = [
  {
    id: '01',
    slug: '01',
    category: 'all',
    image: '/assets/products/product-01.svg',
    alt: { en: 'Piece 01', pt: 'Peça 01', es: 'Pieza 01' },
    prices: { USD: 8.70, EUR: 8.10, BRL: 50.00 },
    stock: 1,
    active: true,
  },
  {
    id: '02',
    slug: '02',
    category: 'all',
    image: '/assets/products/product-02.svg',
    alt: { en: 'Piece 02', pt: 'Peça 02', es: 'Pieza 02' },
    prices: { USD: 8.70, EUR: 8.10, BRL: 50.00 },
    stock: 0,
    active: true,
  },
];

test('formatPrice renders exact configured currency formats', () => {
  assert.equal(formatPrice(8.7, 'USD'), '$8.70');
  assert.equal(formatPrice(8.1, 'EUR'), '€8.10');
  assert.equal(formatPrice(50, 'BRL'), 'R$50.00');
});

test('isSoldOut and canAddToCart enforce inventory limits', () => {
  assert.equal(isSoldOut(SAMPLE_PRODUCTS[0]), false);
  assert.equal(isSoldOut(SAMPLE_PRODUCTS[1]), true);

  assert.equal(canAddToCart(SAMPLE_PRODUCTS[0], []), true);
  assert.equal(canAddToCart(SAMPLE_PRODUCTS[0], [{ productId: '01', quantity: 1 }]), false);
  assert.equal(canAddToCart(SAMPLE_PRODUCTS[1], []), false);
});

test('clampQuantity prevents exceeding stock or negative values', () => {
  assert.equal(clampQuantity(3, 1), 1);
  assert.equal(clampQuantity(0, 2), 0);
  assert.equal(clampQuantity(-2, 2), 0);
  assert.equal(clampQuantity(1, 0), 0);
});

test('calculateCartSubtotal uses separate configured prices without conversion math', () => {
  const cart = [{ productId: '01', quantity: 1 }];
  assert.equal(calculateCartSubtotal(cart, SAMPLE_PRODUCTS, 'USD'), 8.7);
  assert.equal(calculateCartSubtotal(cart, SAMPLE_PRODUCTS, 'EUR'), 8.1);
  assert.equal(calculateCartSubtotal(cart, SAMPLE_PRODUCTS, 'BRL'), 50);
});

test('WhatsApp URL builders encode product info, enforce allowlisted host, and never leak addresses', () => {
  const pickupUrl = buildLocalPickupWhatsAppUrl('https://wa.me/5511914872995', '01', 'en');
  assert.ok(pickupUrl.startsWith('https://wa.me/5511914872995?text='));
  assert.ok(decodeURIComponent(pickupUrl).replaceAll('+', ' ').includes('Piece 01'));

  const namedPickupUrl = buildLocalPickupWhatsAppUrl(
    'https://wa.me/5511914872995',
    { id: '01', title: 'Forgotten', size: 'G' },
    'en'
  );
  assert.ok(decodeURIComponent(namedPickupUrl).replaceAll('+', ' ').includes('Forgotten (G)'));

  const spoofedUrl = buildLocalPickupWhatsAppUrl('https://wa.me.attacker.tld/phish', '01', 'en');
  assert.ok(spoofedUrl.startsWith('https://wa.me/5511914872995?text='));

  const orderUrl = buildOrderWhatsAppUrl(
    'https://wa.me/5511914872995',
    [{ productId: '01', quantity: 1 }],
    SAMPLE_PRODUCTS,
    'BRL',
    'pt'
  );
  const decoded = decodeURIComponent(orderUrl).replaceAll('+', ' ');
  assert.ok(decoded.includes('Peça 01'));
  assert.ok(decoded.includes('R$50.00'));
});

test('security helpers sanitize URLs, reject prototype keys, and deepFreeze objects', () => {
  assert.equal(
    sanitizeAllowedExternalUrl('javascript:alert(1)', ['www.instagram.com'], 'https://www.instagram.com/yafreedomtree/'),
    'https://www.instagram.com/yafreedomtree/'
  );
  assert.equal(
    sanitizeAllowedExternalUrl('https://wa.me@evil.com/5511914872995', ['wa.me'], 'https://wa.me/5511914872995'),
    'https://wa.me/5511914872995'
  );
  assert.equal(isSafeProductId('__proto__'), false);
  assert.equal(isSafeProductId('../data'), false);
  assert.equal(isSafeProductId('01'), true);

  const frozen = deepFreeze({ nested: { price: 8.7 } });
  assert.equal(Object.isFrozen(frozen), true);
  assert.equal(Object.isFrozen(frozen.nested), true);
});

test('validateCheckoutRequest enforces server-side inventory, batch cap, and input rules', () => {
  const valid = validateCheckoutRequest([{ productId: '01', quantity: 1 }], SAMPLE_PRODUCTS, 'USD');
  assert.equal(valid.valid, true);
  assert.equal(valid.subtotal, 8.7);

  const soldOut = validateCheckoutRequest([{ productId: '02', quantity: 1 }], SAMPLE_PRODUCTS, 'USD');
  assert.equal(soldOut.valid, false);
  assert.equal(soldOut.errorCode, 'ITEM_UNAVAILABLE');

  const overStock = validateCheckoutRequest([{ productId: '01', quantity: 2 }], SAMPLE_PRODUCTS, 'USD');
  assert.equal(overStock.valid, false);
  assert.equal(overStock.errorCode, 'INSUFFICIENT_STOCK');

  const badQty = validateCheckoutRequest([{ productId: '01', quantity: -1 }], SAMPLE_PRODUCTS, 'USD');
  assert.equal(badQty.valid, false);
  assert.equal(badQty.errorCode, 'INVALID_INPUT');

  const protoAttempt = validateCheckoutRequest([{ productId: '__proto__', quantity: 1 }], SAMPLE_PRODUCTS, 'USD');
  assert.equal(protoAttempt.valid, false);
  assert.equal(protoAttempt.errorCode, 'INVALID_INPUT');
});
