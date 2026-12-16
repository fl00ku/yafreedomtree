import { useState } from 'react';
import type { TranslationDictionary } from '../i18n/translations.ts';

interface HeaderProps {
  brandDisplayName: string;
  logoUrl?: string;
  cartCount: number;
  t: TranslationDictionary;
  onNavigateHome: () => void;
  onOpenMenu: () => void;
  onOpenCart: () => void;
}

export function Header({
  brandDisplayName,
  logoUrl,
  cartCount,
  t,
  onNavigateHome,
  onOpenMenu,
  onOpenCart,
}: HeaderProps) {
  const [logoFailed, setLogoFailed] = useState(false);

  return (
    <header className="sticky top-0 z-30 w-full bg-white/95 backdrop-blur-sm border-b border-black/[0.06]">
      <div className="w-full max-w-[1440px] mx-auto px-5 sm:px-10 h-14 sm:h-16 grid grid-cols-3 items-center gap-4">
        <div className="flex items-center justify-start">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label={t.header.menuAriaLabel}
            className="min-h-[44px] pr-3 inline-flex items-center text-[13px] tracking-[0.04em] font-normal text-[#0d0d0d] hover:opacity-60 transition-opacity whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#0d0d0d]"
          >
            {t.header.menu}
          </button>
        </div>

        <div className="flex items-center justify-center">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome();
            }}
            aria-label={t.header.homeAriaLabel}
            className="inline-flex items-center justify-center hover:opacity-75 transition-opacity shrink-0 px-2 py-1 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#0d0d0d]"
          >
            {logoUrl && !logoFailed ? (
              <img
                src={logoUrl}
                alt={brandDisplayName}
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="w-[96px] sm:w-[110px] h-[46px] sm:h-[52px] object-cover object-center select-none pointer-events-none"
              />
            ) : (
              <span className="font-script text-[26px] sm:text-[30px] leading-none text-[#0d0d0d] whitespace-nowrap">
                {brandDisplayName}
              </span>
            )}
          </a>
        </div>

        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={t.header.cartAriaLabel}
            className="min-h-[44px] pl-3 inline-flex items-center gap-1.5 text-[13px] tracking-[0.04em] font-normal text-[#0d0d0d] hover:opacity-60 transition-opacity whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#0d0d0d]"
          >
            <span>{t.header.cart}</span>
            {cartCount > 0 && (
              <span className="tabular-nums text-[12px] text-[#525252]">({cartCount})</span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
