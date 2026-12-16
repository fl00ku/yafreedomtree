import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { CurrencyCode, LanguageCode } from '../types/store.ts';
import { LANGUAGE_LABELS, type TranslationDictionary } from '../i18n/translations.ts';
import { sanitizeAllowedExternalUrl } from '../utils/storeLogic.ts';

interface MenuOverlayProps {
  open: boolean;
  logoUrl?: string;
  brandDisplayName?: string;
  language: LanguageCode;
  currency: CurrencyCode;
  supportedLanguages: LanguageCode[];
  supportedCurrencies: CurrencyCode[];
  instagramUrl: string;
  t: TranslationDictionary;
  onClose: () => void;
  onSelectAllProducts: () => void;
  onOpenContact: () => void;
  onChangeLanguage: (lang: LanguageCode) => void;
  onChangeCurrency: (currency: CurrencyCode) => void;
}

const CURRENCY_LABELS: Record<CurrencyCode, string> = {
  USD: 'USD ($)',
  EUR: 'EUR (€)',
  BRL: 'BRL (R$)',
};

export function MenuOverlay({
  open,
  logoUrl,
  brandDisplayName = 'Yafreedomtree',
  language,
  currency,
  supportedLanguages,
  supportedCurrencies,
  instagramUrl,
  t,
  onClose,
  onSelectAllProducts,
  onOpenContact,
  onChangeLanguage,
  onChangeCurrency,
}: MenuOverlayProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label={t.header.menu}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/20 backdrop-blur-[2px]"
          />

          <motion.nav
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-[360px] h-full bg-white/95 backdrop-blur-md border-r border-black/[0.08] flex flex-col justify-between px-7 sm:px-9 py-6 overflow-y-auto"
          >
            <div>
              <div className="flex items-center justify-between mb-12">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt={brandDisplayName}
                    referrerPolicy="no-referrer"
                    className="w-[92px] h-[44px] object-cover object-center select-none pointer-events-none"
                  />
                ) : (
                  <span className="font-script text-[26px] leading-none text-[#0d0d0d]">
                    {brandDisplayName}
                  </span>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] px-2 text-[12px] tracking-[0.06em] uppercase text-[#525252] hover:text-[#0d0d0d] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {t.menu.close}
                </button>
              </div>

              <ul className="flex flex-col gap-5">
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectAllProducts();
                      onClose();
                    }}
                    className="min-h-[44px] w-full text-left text-[17px] font-light tracking-[0.02em] text-[#0d0d0d] hover:opacity-55 transition-opacity cursor-pointer"
                  >
                    {t.menu.allProducts}
                  </button>
                </li>
                <li>
                  <a
                    href={sanitizeAllowedExternalUrl(
                      instagramUrl,
                      ['www.instagram.com', 'instagram.com'],
                      'https://www.instagram.com/yafreedomtree/'
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={onClose}
                    className="min-h-[44px] flex items-center text-[17px] font-light tracking-[0.02em] text-[#0d0d0d] hover:opacity-55 transition-opacity"
                  >
                    {t.menu.instagram}
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenContact();
                    }}
                    className="min-h-[44px] w-full text-left text-[17px] font-light tracking-[0.02em] text-[#0d0d0d] hover:opacity-55 transition-opacity cursor-pointer"
                  >
                    {t.menu.contact}
                  </button>
                </li>
              </ul>
            </div>

            <div className="pt-8 border-t border-black/[0.08] flex flex-col gap-7">
              <div>
                <p className="text-[11px] tracking-[0.08em] uppercase text-[#737373] mb-3">
                  {t.menu.language}
                </p>
                <div className="flex flex-wrap gap-3" role="group" aria-label={t.menu.language}>
                  {supportedLanguages.map((lang) => {
                    const active = lang === language;
                    return (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => onChangeLanguage(lang)}
                        aria-pressed={active}
                        className={`min-h-[40px] px-2.5 text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'text-[#0d0d0d] underline underline-offset-4'
                            : 'text-[#737373] hover:text-[#0d0d0d]'
                        }`}
                      >
                        {LANGUAGE_LABELS[lang]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-[11px] tracking-[0.08em] uppercase text-[#737373] mb-3">
                  {t.menu.currency}
                </p>
                <div className="flex flex-wrap gap-3" role="group" aria-label={t.menu.currency}>
                  {supportedCurrencies.map((curr) => {
                    const active = curr === currency;
                    return (
                      <button
                        key={curr}
                        type="button"
                        onClick={() => onChangeCurrency(curr)}
                        aria-pressed={active}
                        className={`min-h-[40px] px-2.5 text-[13px] tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'text-[#0d0d0d] underline underline-offset-4'
                            : 'text-[#737373] hover:text-[#0d0d0d]'
                        }`}
                      >
                        {CURRENCY_LABELS[curr]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.nav>
        </div>
      )}
    </AnimatePresence>
  );
}
