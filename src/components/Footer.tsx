import type { PublicStorefrontData } from '../types/store.ts';
import type { TranslationDictionary } from '../i18n/translations.ts';
import { sanitizeAllowedExternalUrl } from '../utils/storeLogic.ts';

interface FooterProps {
  brand: PublicStorefrontData['brand'];
  t: TranslationDictionary;
  onOpenContact: () => void;
}

export function Footer({ brand, t, onOpenContact }: FooterProps) {
  const safeInstagramUrl = sanitizeAllowedExternalUrl(
    brand.instagramUrl,
    ['www.instagram.com', 'instagram.com'],
    'https://www.instagram.com/yafreedomtree/'
  );

  return (
    <footer className="w-full border-t border-black/[0.06] bg-white">
      <div className="w-full max-w-[1440px] mx-auto px-5 sm:px-10 py-8 sm:py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-[12px] tracking-[0.03em] text-[#737373]">
        <div className="flex items-center gap-3">
          <span className="text-[#0d0d0d]">{t.footer.rights}</span>
          <span aria-hidden="true">·</span>
          <span>{brand.city}</span>
        </div>

        <div className="flex items-center gap-6">
          <a
            href={safeInstagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[40px] inline-flex items-center hover:text-[#0d0d0d] transition-colors whitespace-nowrap"
          >
            {brand.instagramHandle}
          </a>
          <button
            type="button"
            onClick={onOpenContact}
            className="min-h-[40px] inline-flex items-center hover:text-[#0d0d0d] transition-colors cursor-pointer whitespace-nowrap"
          >
            {t.menu.contact}
          </button>
        </div>
      </div>
    </footer>
  );
}
