import type {
  CartItem,
  CheckoutPreparationResponse,
  CurrencyCode,
  LanguageCode,
} from '../types/store.ts';

export interface CheckoutProvider {
  readonly id: 'unconfigured' | 'stripe' | 'mercadopago';
  prepareCheckout(params: {
    items: CartItem[];
    currency: CurrencyCode;
    language: LanguageCode;
  }): Promise<CheckoutPreparationResponse>;
}

/**
 * Default modular checkout provider.
 * Validates cart inventory against the server (/api/checkout/prepare).
 * Because automated payment & shipping are not configured yet, it prepares
 * a verified direct-arrangement WhatsApp order link without collecting card data.
 */
export class DirectWhatsAppCheckoutProvider implements CheckoutProvider {
  readonly id = 'unconfigured' as const;

  async prepareCheckout(params: {
    items: CartItem[];
    currency: CurrencyCode;
    language: LanguageCode;
  }): Promise<CheckoutPreparationResponse> {
    const response = await fetch('/api/checkout/prepare', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(params),
    });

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
