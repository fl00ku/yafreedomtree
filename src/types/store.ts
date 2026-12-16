export type CurrencyCode = 'USD' | 'EUR' | 'BRL';
export type LanguageCode = 'en' | 'pt' | 'es';

export interface LocalizedText {
  en: string;
  pt: string;
  es: string;
}

export interface ProductPrices {
  USD: number;
  EUR: number;
  BRL: number;
}

export interface ProductItem {
  id: string;
  slug: string;
  category: string;
  title?: string;
  description?: string;
  size?: string;
  sizeNote?: LocalizedText;
  conditionNote?: LocalizedText;
  image: string;
  gallery?: string[];
  alt: LocalizedText;
  prices: ProductPrices;
  stock: number;
  active: boolean;
}

export interface CategoryItem {
  id: string;
  labels: LocalizedText;
}

export interface PublicStorefrontData {
  brand: {
    name: string;
    displayName: string;
    city: string;
    instagramHandle: string;
    instagramUrl: string;
    whatsappDisplay: string;
    whatsappUrl: string;
  };
  hero: {
    enabled: boolean;
    videoUrl: string;
    fallbackLabel: string;
  };
  currencies: {
    default: CurrencyCode;
    supported: CurrencyCode[];
  };
  languages: {
    default: LanguageCode;
    supported: LanguageCode[];
  };
  localPickup?: {
    amount: number;
    currency: CurrencyCode;
    enabled: boolean;
  };
  checkout: {
    provider: 'unconfigured' | 'stripe' | 'mercadopago';
    shippingConfigured: boolean;
  };
  categories: CategoryItem[];
  products: ProductItem[];
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface ValidatedCheckoutLine {
  productId: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  stockRemaining: number;
}

export interface CheckoutPreparationResponse {
  ok: boolean;
  providerStatus: 'unconfigured' | 'ready';
  currency: CurrencyCode;
  subtotal: number;
  formattedSubtotal: string;
  items: ValidatedCheckoutLine[];
  whatsappUrl: string;
  message?: string;
}
