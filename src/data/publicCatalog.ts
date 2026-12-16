import type { PublicStorefrontData } from '../types/store.ts';
import { deepFreeze } from '../utils/storeLogic.ts';

/**
 * Sanitized read-only public storefront snapshot.
 * Used as a seamless fallback when the compiled dist/ bundle is hosted on
 * static platforms (e.g. Netlify) without the Express API runtime.
 */
export const PUBLIC_STOREFRONT_FALLBACK: PublicStorefrontData = deepFreeze({
  brand: {
    name: 'yafreedomtree',
    displayName: 'Yafreedomtree',
    city: 'São Bernardo do Campo, Brazil',
    instagramHandle: '@yafreedomtree',
    instagramUrl: 'https://www.instagram.com/yafreedomtree/',
    whatsappDisplay: '+55 11 91487-2995',
    whatsappUrl: 'https://wa.me/5511914872995',
  },
  hero: {
    enabled: true,
    videoUrl: '/assets/aistudio/copy_9FACA9FB-03F5-463F-978D-4B825A69CCAB_8a3226a3.mov',
    fallbackLabel: 'yafreedomtree',
  },
  currencies: {
    default: 'USD',
    supported: ['USD', 'EUR', 'BRL'],
  },
  languages: {
    default: 'en',
    supported: ['en', 'pt', 'es'],
  },
  localPickup: {
    amount: 35.0,
    currency: 'BRL',
    enabled: true,
  },
  checkout: {
    provider: 'unconfigured',
    shippingConfigured: false,
  },
  categories: [
    {
      id: 'all',
      labels: {
        en: 'All',
        pt: 'Todos',
        es: 'Todos',
      },
    },
  ],
  products: [
    {
      id: '01',
      slug: '01',
      category: 'all',
      title: 'Forgotten',
      description: 'a memory without a place.',
      size: 'G',
      image: '/assets/aistudio/image_f35ba515.jpeg',
      gallery: [
        '/assets/aistudio/image_f35ba515.jpeg',
        '/assets/aistudio/image_47686105.jpeg',
        '/assets/aistudio/image_c50bc955.jpeg',
      ],
      alt: {
        en: 'Forgotten — yafreedomtree',
        pt: 'Forgotten — yafreedomtree',
        es: 'Forgotten — yafreedomtree',
      },
      prices: {
        USD: 8.7,
        EUR: 8.1,
        BRL: 50.0,
      },
      stock: 1,
      active: true,
    },
    {
      id: '02',
      slug: '02',
      category: 'all',
      title: 'Unfinished',
      description: 'a stranger to both sides of myself.',
      size: 'P',
      sizeNote: {
        en: 'fits very large',
        pt: 'mas bem grande',
        es: 'muy grande',
      },
      conditionNote: {
        en: 'small cut on the sleeve',
        pt: 'pequeno corte na manga',
        es: 'pequeño corte en la manga',
      },
      image: '/assets/aistudio/image_38905cc1.jpeg',
      gallery: [
        '/assets/aistudio/image_38905cc1.jpeg',
        '/assets/aistudio/image_39869622.jpeg',
        '/assets/aistudio/image_276cf976.jpeg',
      ],
      alt: {
        en: 'Unfinished — yafreedomtree',
        pt: 'Unfinished — yafreedomtree',
        es: 'Unfinished — yafreedomtree',
      },
      prices: {
        USD: 8.7,
        EUR: 8.1,
        BRL: 50.0,
      },
      stock: 1,
      active: true,
    },
  ],
});
