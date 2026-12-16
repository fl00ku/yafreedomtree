import { motion } from 'motion/react';
import type {
  CategoryItem,
  CurrencyCode,
  LanguageCode,
  ProductItem,
} from '../types/store.ts';
import type { TranslationDictionary } from '../i18n/translations.ts';
import { formatPrice, getProductPrice, isSoldOut } from '../utils/storeLogic.ts';

interface ProductGridProps {
  products: ProductItem[];
  categories: CategoryItem[];
  selectedCategory: string;
  onSelectCategory: (categoryId: string) => void;
  currency: CurrencyCode;
  language: LanguageCode;
  t: TranslationDictionary;
  onSelectProduct: (slug: string) => void;
}

export function ProductGrid({
  products,
  categories,
  selectedCategory,
  onSelectCategory,
  currency,
  language,
  t,
  onSelectProduct,
}: ProductGridProps) {
  const showCategories = categories.length > 1;
  const visibleProducts =
    selectedCategory === 'all'
      ? products
      : products.filter((p) => p.category === selectedCategory);

  return (
    <section
      id="catalog-grid"
      aria-label={t.menu.allProducts}
      className="w-full bg-white py-14 sm:py-20 lg:py-24 px-5 sm:px-10 lg:px-16"
    >
      <div className="w-full max-w-[1060px] mx-auto">
        {showCategories && (
          <div className="flex flex-wrap items-center justify-center gap-6 mb-12 sm:mb-16">
            {categories.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className={`min-h-[40px] px-2 text-[13px] tracking-[0.04em] transition-opacity whitespace-nowrap cursor-pointer ${
                    active
                      ? 'text-[#0d0d0d] underline underline-offset-4'
                      : 'text-[#737373] hover:text-[#0d0d0d]'
                  }`}
                >
                  {cat.labels[language]}
                </button>
              );
            })}
          </div>
        )}

        {visibleProducts.length === 0 ? (
          <p className="text-center text-[13px] text-[#737373] py-16">{t.catalog.empty}</p>
        ) : (
          <div
            data-testid="product-grid"
            className="grid grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-12 sm:gap-y-16 md:gap-x-20 lg:gap-x-28"
          >
            {visibleProducts.map((product, index) => {
              const soldOut = isSoldOut(product);
              const priceLabel = formatPrice(getProductPrice(product, currency), currency);
              const availabilityText = soldOut
                ? t.catalog.soldOut
                : `${product.stock} ${t.catalog.available}`;

              return (
                <motion.div
                  key={product.id}
                  initial={{ opacity: 0, y: 8 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.05 }}
                  transition={{
                    duration: 0.24,
                    delay: Math.min(index * 0.03, 0.09),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <a
                    href={`/product/${product.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onSelectProduct(product.slug);
                    }}
                    aria-label={`${product.title ?? `${t.catalog.pieceLabel} ${product.id}`} — ${priceLabel} — ${availabilityText}`}
                    className="group block w-full focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-8 focus-visible:outline-[#0d0d0d]"
                  >
                    {/* Isolated transparent product canvas: zero borders, zero backgrounds, zero shadows */}
                    <div className="w-full aspect-[4/5] flex items-center justify-center bg-white">
                      <img
                        src={product.image}
                        alt={product.alt[language]}
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className={`garment-float w-full h-full object-contain mix-blend-multiply select-none ${
                          soldOut ? 'opacity-45' : 'opacity-100'
                        }`}
                      />
                    </div>

                    {/* Strictly price and discreet availability only — no titles or descriptions */}
                    <div className="mt-4 sm:mt-6 flex flex-col items-center text-center gap-1">
                      <span className="tabular-nums text-[13px] sm:text-[14px] tracking-[0.03em] text-[#0d0d0d]">
                        {priceLabel}
                      </span>
                      <span className="text-[11px] tracking-[0.04em] text-[#737373]">
                        {availabilityText}
                      </span>
                    </div>
                  </a>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
