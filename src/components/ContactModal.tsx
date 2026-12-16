import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { PublicStorefrontData } from '../types/store.ts';
import type { TranslationDictionary } from '../i18n/translations.ts';
import { sanitizeAllowedExternalUrl } from '../utils/storeLogic.ts';

interface ContactModalProps {
  open: boolean;
  brand: PublicStorefrontData['brand'];
  t: TranslationDictionary;
  onClose: () => void;
}

export function ContactModal({ open, brand, t, onClose }: ContactModalProps) {
  const safeWhatsappUrl = sanitizeAllowedExternalUrl(
    brand.whatsappUrl,
    ['wa.me'],
    'https://wa.me/5511914872995'
  );
  const safeInstagramUrl = sanitizeAllowedExternalUrl(
    brand.instagramUrl,
    ['www.instagram.com', 'instagram.com'],
    'https://www.instagram.com/yafreedomtree/'
  );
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
          className="fixed inset-0 z-50 flex items-center justify-center px-5"
          role="dialog"
          aria-modal="true"
          aria-label={t.contact.title}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/25 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-[440px] bg-white border border-black/10 p-7 sm:p-9 flex flex-col gap-6"
          >
            <div className="flex items-center justify-between pb-4 border-b border-black/[0.06]">
              <h2 className="text-[13px] tracking-[0.08em] uppercase font-normal text-[#0d0d0d]">
                {t.contact.title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] px-2 text-[12px] tracking-[0.06em] uppercase text-[#525252] hover:text-[#0d0d0d] cursor-pointer whitespace-nowrap"
              >
                {t.contact.close}
              </button>
            </div>

            <div className="flex flex-col gap-5 text-[13px]">
              <div className="flex flex-col gap-1">
                <span className="text-[11px] tracking-[0.06em] uppercase text-[#737373]">
                  {t.contact.basedIn}
                </span>
                <span className="text-[#0d0d0d]">{brand.city}</span>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[11px] tracking-[0.06em] uppercase text-[#737373]">
                  {t.contact.whatsapp}
                </span>
                <a
                  href={safeWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#0d0d0d] underline underline-offset-4 decoration-black/20 hover:decoration-[#0d0d0d] w-fit"
                >
                  {brand.whatsappDisplay}
                </a>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[11px] tracking-[0.06em] uppercase text-[#737373]">
                  {t.contact.instagram}
                </span>
                <a
                  href={safeInstagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#0d0d0d] underline underline-offset-4 decoration-black/20 hover:decoration-[#0d0d0d] w-fit"
                >
                  {brand.instagramHandle}
                </a>
              </div>

              <p className="text-[12px] text-[#737373] leading-relaxed pt-2 border-t border-black/[0.06]">
                {t.contact.pickupPrivacy}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <a
                href={safeWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-cta flex-1 min-h-[44px] px-4 py-2.5 flex items-center justify-center text-[12px] tracking-[0.06em] uppercase text-[#0d0d0d] whitespace-nowrap"
              >
                {t.contact.openWhatsApp}
              </a>
              <a
                href={safeInstagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-h-[44px] px-4 py-2.5 border border-black/15 flex items-center justify-center text-[12px] tracking-[0.06em] uppercase text-[#0d0d0d] hover:border-black/40 transition-colors whitespace-nowrap"
              >
                {t.contact.openInstagram}
              </a>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
