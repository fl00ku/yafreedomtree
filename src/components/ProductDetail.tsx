import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type {
  CartItem,
  CurrencyCode,
  LanguageCode,
  ProductItem,
  PublicStorefrontData,
} from '../types/store.ts';
import { LANGUAGE_LABELS, type TranslationDictionary } from '../i18n/translations.ts';
import {
  buildLocalPickupWhatsAppUrl,
  canAddToCart,
  formatPrice,
  getProductPrice,
  isSoldOut,
} from '../utils/storeLogic.ts';

interface ProductDetailProps {
  product: ProductItem | undefined;
  cartItems: CartItem[];
  currency: CurrencyCode;
  language: LanguageCode;
  supportedLanguages: LanguageCode[];
  whatsappBaseUrl: string;
  localPickup?: PublicStorefrontData['localPickup'];
  t: TranslationDictionary;
  onBackHome: () => void;
  onChangeLanguage: (lang: LanguageCode) => void;
  onAddToCart: (productId: string) => void;
}

export function ProductDetail({
  product,
  cartItems,
  currency,
  language,
  supportedLanguages,
  whatsappBaseUrl,
  localPickup,
  t,
  onBackHome,
  onChangeLanguage,
  onAddToCart,
}: ProductDetailProps) {
  const [justAdded, setJustAdded] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);

  const images =
    product && product.gallery && product.gallery.length > 0
      ? product.gallery
      : product
        ? [product.image]
        : [];
  const totalImages = images.length;

  useEffect(() => {
    setActiveIndex(0);
    setDirection(1);
    for (const src of images) {
      const img = new Image();
      img.src = src;
    }
  }, [product?.id]);

  const goToIndex = useCallback(
    (nextIndex: number) => {
      if (totalImages <= 1) return;
      const normalized = ((nextIndex % totalImages) + totalImages) % totalImages;
      setDirection(nextIndex > activeIndex ? 1 : -1);
      setActiveIndex(normalized);
    },
    [activeIndex, totalImages]
  );

  const goPrev = useCallback(() => {
    goToIndex(activeIndex - 1);
  }, [activeIndex, goToIndex]);

  const goNext = useCallback(() => {
    goToIndex(activeIndex + 1);
  }, [activeIndex, goToIndex]);

  if (!product) {
    return (
      <section className="w-full max-w-[1060px] mx-auto px-5 sm:px-10 py-24 text-center">
        <p className="text-[14px] text-[#525252] mb-6">{t.product.notFound}</p>
        <button
          type="button"
          onClick={onBackHome}
          className="glass-cta px-5 py-2.5 text-[12px] tracking-[0.06em] uppercase text-[#0d0d0d] cursor-pointer"
        >
          {t.product.returnHome}
        </button>
      </section>
    );
  }

  const soldOut = isSoldOut(product);
  const secondaryPrices = (['USD', 'EUR', 'BRL'] as const)
    .filter((code) => code !== currency)
    .map((code) => formatPrice(getProductPrice(product, code), code));
  const addable = canAddToCart(product, cartItems);
  const inCartQty = cartItems.find((i) => i.productId === product.id)?.quantity ?? 0;
  const priceLabel = formatPrice(getProductPrice(product, currency), currency);
  const availabilityLabel = soldOut
    ? t.product.soldOut
    : `${product.stock} ${t.catalog.available}`;
  const localPickupUrl = buildLocalPickupWhatsAppUrl(
    whatsappBaseUrl,
    product,
    language
  );
  const localPickupFeeLabel = localPickup?.enabled
    ? formatPrice(localPickup.amount, localPickup.currency)
    : null;
  const currentImage = images[activeIndex] ?? product.image;

  const handleAdd = () => {
    if (!addable) return;
    onAddToCart(product.id);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1800);
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-[1160px] mx-auto px-5 sm:px-10 pt-6 pb-20 sm:pt-10 sm:pb-28"
    >
      {/* Top quiet sub-bar: back link + inline minimal language switcher */}
      <div className="flex items-center justify-between gap-4 mb-10 sm:mb-14">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onBackHome();
          }}
          className="min-h-[44px] inline-flex items-center gap-2 text-[12px] tracking-[0.04em] text-[#525252] hover:text-[#0d0d0d] transition-colors whitespace-nowrap"
        >
          <span aria-hidden="true">←</span>
          <span>{t.product.backToArchive}</span>
        </a>

        <div
          role="group"
          aria-label={t.menu.language}
          className="flex items-center gap-3"
        >
          {supportedLanguages.map((lang) => {
            const active = lang === language;
            return (
              <button
                key={lang}
                type="button"
                onClick={() => onChangeLanguage(lang)}
                aria-label={LANGUAGE_LABELS[lang]}
                aria-pressed={active}
                className={`min-h-[40px] px-1 text-[11px] tracking-[0.08em] uppercase transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'text-[#0d0d0d] underline underline-offset-4'
                    : 'text-[#8a8a8a] hover:text-[#0d0d0d]'
                }`}
              >
                {lang}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main editorial layout: floating transparent garment gallery + minimal purchase module */}
      <div className="grid grid-cols-1 md:grid-cols-12 items-center gap-10 md:gap-16">
        <div className="md:col-span-7 flex flex-col items-center justify-center">
          <div
            tabIndex={totalImages > 1 ? 0 : undefined}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') goPrev();
              if (e.key === 'ArrowRight') goNext();
            }}
            className="relative w-full max-w-[440px] aspect-[4/5] flex items-center justify-center bg-white overflow-hidden focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#0d0d0d]"
          >
            <AnimatePresence initial={false}>
              <motion.img
                key={currentImage}
                src={currentImage}
                alt={`${product.alt[language]}${totalImages > 1 ? ` (${activeIndex + 1}/${totalImages})` : ''}`}
                referrerPolicy="no-referrer"
                draggable={false}
                drag={totalImages > 1 ? 'x' : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.08}
                onDragEnd={(_event, info) => {
                  if (info.offset.x < -20 || info.velocity.x < -220) {
                    goNext();
                  } else if (info.offset.x > 20 || info.velocity.x > 220) {
                    goPrev();
                  }
                }}
                initial={{ opacity: 0, x: direction * 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -10 }}
                transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                className={`absolute inset-0 w-full h-full object-contain mix-blend-multiply select-none ${
                  totalImages > 1 ? 'cursor-grab active:cursor-grabbing' : ''
                } ${soldOut ? 'opacity-45' : 'opacity-100'}`}
              />
            </AnimatePresence>
          </div>

          {/* Minimalist dash indicators only when product has multiple angles */}
          {totalImages > 1 && (
            <div
              className="mt-3 flex items-center justify-center gap-1"
              role="tablist"
              aria-label={t.product.viewImage}
            >
              {images.map((imgSrc, idx) => {
                const isCurrent = idx === activeIndex;
                return (
                  <button
                    key={imgSrc}
                    type="button"
                    role="tab"
                    aria-selected={isCurrent}
                    aria-label={`${t.product.viewImage} ${idx + 1}`}
                    onClick={() => goToIndex(idx)}
                    className="py-2 px-0.5 cursor-pointer group"
                  >
                    <span
                      className={`block h-[1px] transition-all duration-200 ${
                        isCurrent
                          ? 'w-3.5 bg-[#0d0d0d]'
                          : 'w-1.5 bg-black/20 group-hover:bg-black/45'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="md:col-span-5 flex flex-col items-start md:pl-4">
          <div className="w-full max-w-[300px] flex flex-col gap-6">
            {(product.title || product.description) && (
              <div className="flex flex-col gap-1.5">
                {product.title && (
                  <h1 className="text-[15px] font-normal tracking-[0.03em] text-[#0d0d0d]">
                    {product.title}
                  </h1>
                )}
                {product.description && (
                  <p className="text-[12px] font-light tracking-[0.02em] text-[#737373] leading-relaxed">
                    {product.description}
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <span className="tabular-nums text-[20px] sm:text-[22px] tracking-[0.02em] text-[#0d0d0d]">
                {priceLabel}
              </span>
              {secondaryPrices.length > 0 && (
                <span className="tabular-nums text-[11px] tracking-[0.04em] text-[#8a8a8a]">
                  {secondaryPrices.join(' · ')}
                </span>
              )}
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2 text-[12px] tracking-[0.04em] text-[#737373]">
                  {product.size && (
                    <>
                      <span>
                        {t.catalog.sizeLabel} {product.size}
                        {product.sizeNote?.[language] ? ` (${product.sizeNote[language]})` : ''}
                      </span>
                      <span aria-hidden="true">·</span>
                    </>
                  )}
                  <span>{availabilityLabel}</span>
                </div>
                {product.conditionNote?.[language] && (
                  <p className="text-[11px] font-light tracking-[0.02em] text-[#8a8a8a]">
                    {product.conditionNote[language]}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={handleAdd}
                disabled={soldOut || !addable}
                className={`w-full min-h-[46px] px-6 py-3 text-[12px] tracking-[0.08em] uppercase transition-all duration-200 whitespace-nowrap ${
                  soldOut
                    ? 'border border-black/10 text-[#999999] bg-transparent cursor-not-allowed'
                    : !addable
                      ? 'border border-black/20 text-[#525252] bg-transparent cursor-not-allowed'
                      : 'glass-cta text-[#0d0d0d] cursor-pointer active:scale-[0.99]'
                }`}
              >
                {soldOut
                  ? t.product.soldOut
                  : !addable
                    ? `${t.product.inCart} (${inCartQty})`
                    : t.product.addToCart}
              </button>

              {justAdded && (
                <p role="status" className="text-[11px] tracking-[0.03em] text-[#525252]">
                  {t.product.addedNotice}
                </p>
              )}

              {!soldOut && !addable && !justAdded && (
                <p className="text-[11px] tracking-[0.02em] text-[#737373]">
                  {t.product.maxStockReached}
                </p>
              )}
            </div>

            {/* Discreet Local Pickup option — ONLY on individual product pages */}
            <div className="pt-4 border-t border-black/[0.06] flex flex-col gap-1">
              <a
                href={localPickupUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 min-h-[36px] text-[12px] tracking-[0.03em] text-[#525252] hover:text-[#0d0d0d] underline underline-offset-4 decoration-black/20 hover:decoration-[#0d0d0d] transition-colors w-fit"
              >
                <span>{t.product.localPickup}</span>
                {localPickupFeeLabel && (
                  <span className="tabular-nums text-[#737373]">· {localPickupFeeLabel}</span>
                )}
              </a>
              <span className="text-[11px] text-[#8a8a8a] leading-relaxed">
                {t.product.localPickupNote}
              </span>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
