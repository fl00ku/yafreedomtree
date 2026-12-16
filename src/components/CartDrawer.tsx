import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type {
  CartItem,
  CurrencyCode,
  LanguageCode,
  ProductItem,
} from '../types/store.ts';
import type { TranslationDictionary } from '../i18n/translations.ts';
import {
  calculateCartSubtotal,
  formatPrice,
  getProductDisplayLabel,
  getProductPrice,
  isSoldOut,
  sanitizeAllowedExternalUrl,
} from '../utils/storeLogic.ts';
import { getActiveCheckoutProvider } from '../services/checkoutProvider.ts';

interface CartDrawerProps {
  open: boolean;
  cartItems: CartItem[];
  products: ProductItem[];
  currency: CurrencyCode;
  language: LanguageCode;
  t: TranslationDictionary;
  onClose: () => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onBrowseArchive: () => void;
}

export function CartDrawer({
  open,
  cartItems,
  products,
  currency,
  language,
  t,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onBrowseArchive,
}: CartDrawerProps) {
  const [validating, setValidating] = useState(false);
  const [validatedWhatsappUrl, setValidatedWhatsappUrl] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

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

  useEffect(() => {
    if (!open || cartItems.length === 0) {
      setValidatedWhatsappUrl(null);
      setValidationError(null);
      setValidating(false);
      return;
    }

    let cancelled = false;
    setValidating(true);
    setValidationError(null);

    const provider = getActiveCheckoutProvider();
    provider
      .prepareCheckout({
        items: cartItems,
        currency,
        language,
        products,
      })
      .then((res) => {
        if (!cancelled) {
          setValidatedWhatsappUrl(
            sanitizeAllowedExternalUrl(
              res.whatsappUrl,
              ['wa.me'],
              'https://wa.me/5511914872995'
            )
          );
          setValidating(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : '';
          if (msg === 'ITEM_UNAVAILABLE' || msg === 'INSUFFICIENT_STOCK') {
            setValidationError(t.cart.stockConflictError);
          } else {
            setValidationError(t.cart.networkError);
          }
          setValidatedWhatsappUrl(null);
          setValidating(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, cartItems, currency, language, t]);

  const subtotal = calculateCartSubtotal(cartItems, products, currency);
  const formattedSubtotal = formatPrice(subtotal, currency);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={t.cart.title}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/20 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-[420px] h-full bg-white border-l border-black/[0.08] flex flex-col justify-between px-6 sm:px-8 py-6"
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between pb-5 border-b border-black/[0.06]">
              <h2 className="text-[14px] tracking-[0.06em] uppercase font-normal text-[#0d0d0d]">
                {t.cart.title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-2 text-[12px] tracking-[0.06em] uppercase text-[#525252] hover:text-[#0d0d0d] transition-colors cursor-pointer whitespace-nowrap"
              >
                {t.cart.close}
              </button>
            </div>

            {/* Cart Body */}
            <div className="flex-1 overflow-y-auto py-6">
              {cartItems.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center gap-5 py-12">
                  <p className="text-[13px] text-[#737373]">{t.cart.empty}</p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onBrowseArchive();
                    }}
                    className="glass-cta px-5 py-2.5 text-[12px] tracking-[0.08em] uppercase text-[#0d0d0d] cursor-pointer whitespace-nowrap"
                  >
                    {t.cart.browseArchive}
                  </button>
                </div>
              ) : (
                <ul className="flex flex-col gap-6">
                  {cartItems.map((item) => {
                    const product = products.find((p) => p.id === item.productId);
                    if (!product) return null;
                    const soldOut = isSoldOut(product);
                    const unitPrice = getProductPrice(product, currency);
                    const formattedUnit = formatPrice(unitPrice, currency);

                    return (
                      <li
                        key={item.productId}
                        className="flex items-center gap-5 pb-6 border-b border-black/[0.06]"
                      >
                        <div className="w-16 h-20 shrink-0 flex items-center justify-center bg-white">
                          <img
                            src={product.image}
                            alt={product.alt[language]}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain mix-blend-multiply"
                          />
                        </div>

                        <div className="flex-1 min-w-0 flex flex-col gap-2">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-[13px] tracking-[0.03em] text-[#0d0d0d]">
                              {getProductDisplayLabel(product, language)}
                            </span>
                            <span className="tabular-nums text-[13px] text-[#0d0d0d]">
                              {formattedUnit}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-3">
                            <div className="inline-flex items-center border border-black/10">
                              <button
                                type="button"
                                aria-label={t.cart.decreaseQty}
                                onClick={() => onUpdateQuantity(product.id, item.quantity - 1)}
                                className="w-8 h-8 flex items-center justify-center text-[13px] text-[#0d0d0d] hover:bg-black/[0.04] cursor-pointer"
                              >
                                −
                              </button>
                              <span className="w-8 text-center tabular-nums text-[12px] text-[#0d0d0d]">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                aria-label={t.cart.increaseQty}
                                disabled={soldOut || item.quantity >= product.stock}
                                onClick={() => onUpdateQuantity(product.id, item.quantity + 1)}
                                className="w-8 h-8 flex items-center justify-center text-[13px] text-[#0d0d0d] hover:bg-black/[0.04] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                              >
                                +
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => onRemoveItem(product.id)}
                              className="min-h-[36px] text-[11px] tracking-[0.04em] text-[#737373] hover:text-[#0d0d0d] underline underline-offset-4 cursor-pointer whitespace-nowrap"
                            >
                              {t.cart.remove}
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Checkout / Inquiry Footer */}
            {cartItems.length > 0 && (
              <div className="pt-5 border-t border-black/[0.08] flex flex-col gap-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-[12px] tracking-[0.06em] uppercase text-[#525252]">
                    {t.cart.subtotal}
                  </span>
                  <span className="tabular-nums text-[16px] text-[#0d0d0d]">
                    {formattedSubtotal}
                  </span>
                </div>

                <div className="p-3.5 border border-black/[0.08] bg-[#fafafa] flex flex-col gap-1">
                  <p className="text-[11px] tracking-[0.06em] uppercase text-[#0d0d0d]">
                    {t.cart.checkoutNoticeTitle}
                  </p>
                  <p className="text-[12px] leading-relaxed text-[#525252]">
                    {t.cart.checkoutNoticeBody}
                  </p>
                </div>

                {validationError && (
                  <p role="alert" className="text-[12px] text-[#8b1e1e]">
                    {validationError}
                  </p>
                )}

                {validating || !validatedWhatsappUrl ? (
                  <button
                    type="button"
                    disabled
                    className="w-full min-h-[46px] px-5 py-3 border border-black/15 text-[12px] tracking-[0.08em] uppercase text-[#737373] cursor-not-allowed"
                  >
                    {validating ? t.cart.validating : t.cart.arrangeWhatsApp}
                  </button>
                ) : (
                  <a
                    href={validatedWhatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="glass-cta w-full min-h-[46px] px-5 py-3 flex items-center justify-center text-center text-[12px] tracking-[0.08em] uppercase text-[#0d0d0d] transition-all duration-200"
                  >
                    {t.cart.arrangeWhatsApp}
                  </a>
                )}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
