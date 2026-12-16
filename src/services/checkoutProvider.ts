import type {
  CartItem,
  CheckoutPreparationResponse,
  CurrencyCode,
  LanguageCode,
  ProductItem,
} from '../types/store.ts';
import { PUBLIC_STOREFRONT_FALLBACK } from '../data/publicCatalog.ts';
import {
  buildOrderWhatsAppUrl,
  formatPrice,
  validateCheckoutRequest,
} from '../utils/storeLogic.ts';

export interface CheckoutProvider {
  readonly id: 'unconfigured' | 'stripe' | 'mercadopago';
  prepareCheckout(params: {
    items: CartItem[];
    currency: CurrencyCode;
    language: LanguageCode;
    products?: ProductItem[];
    whatsappBaseUrl?: string;
  }): Promise<CheckoutPreparationResponse>;
}

function prepareStaticCheckout(params: {
  items: CartItem[];
  currency: CurrencyCode;
  language: LanguageCode;
  products?: ProductItem[];
  whatsappBaseUrl?: string;
}): CheckoutPreparationResponse {
  const catalogProducts = params.products ?? PUBLIC_STOREFRONT_FALLBACK.products;
  const whatsappBase = params.whatsappBaseUrl ?? PUBLIC_STOREFRONT_FALLBACK.brand.whatsappUrl;

  const validation = validateCheckoutRequest(params.items, catalogProducts, params.currency);
  if (!validation.valid) {
    throw new Error(validation.errorCode || 'CHECKOUT_VALIDATION_FAILED');
  }

  return {
    ok: true,
    providerStatus: 'unconfigured',
    currency: params.currency,
    subtotal: validation.subtotal,
    formattedSubtotal: formatPrice(validation.subtotal, params.currency),
    items: validation.validatedLines,
    whatsappUrl: buildOrderWhatsAppUrl(
      whatsappBase,
      validation.validatedLines.map((line) => ({
        productId: line.productId,
        quantity: line.quantity,
      })),
      catalogProducts,
      params.currency,
      params.language
    ),
  };
}

/**
 * Default modular checkout provider.
 * Validates cart inventory against the backend server (/api/checkout/prepare) when available,
 * and seamlessly falls back to local validation against the frozen public catalog when
 * hosted on static platforms (e.g. Netlify) without a Node backend.
 */
export class DirectWhatsAppCheckoutProvider implements CheckoutProvider {
  readonly id = 'unconfigured' as const;

  async prepareCheckout(params: {
    items: CartItem[];
    currency: CurrencyCode;
    language: LanguageCode;
    products?: ProductItem[];
    whatsappBaseUrl?: string;
  }): Promise<CheckoutPreparationResponse> {
    let response: globalThis.Response;
    try {
      response = await fetch('/api/checkout/prepare', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          items: params.items,
          currency: params.currency,
          language: params.language,
        }),
      });
    } catch {
      return prepareStaticCheckout(params);
    }

    const contentType = response.headers.get('content-type') || '';
    if (
      response.status === 404 ||
      response.status === 405 ||
      !contentType.includes('application/json')
    ) {
      return prepareStaticCheckout(params);
    }

    const data = (await response.json()) as CheckoutPreparationResponse;
    if (!response.ok || !data.ok) {
      throw new Error(data.message || 'CHECKOUT_VALIDATION_FAILED');
    }
    return data;
  }
}

export function getActiveCheckoutProvider(): CheckoutProvider {
  return new DirectWhatsAppCheckoutProvider();
}
