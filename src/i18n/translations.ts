import type { LanguageCode } from '../types/store.ts';

export interface TranslationDictionary {
  header: {
    menu: string;
    cart: string;
    homeAriaLabel: string;
    menuAriaLabel: string;
    cartAriaLabel: string;
  };
  hero: {
    ctaLabel: string;
    videoUnavailable: string;
  };
  menu: {
    close: string;
    allProducts: string;
    instagram: string;
    contact: string;
    language: string;
    currency: string;
  };
  catalog: {
    available: string;
    soldOut: string;
    empty: string;
    pieceLabel: string;
    sizeLabel: string;
  };
  product: {
    backToArchive: string;
    addToCart: string;
    inCart: string;
    soldOut: string;
    localPickup: string;
    localPickupNote: string;
    notFound: string;
    returnHome: string;
    maxStockReached: string;
    addedNotice: string;
    previousImage: string;
    nextImage: string;
    viewImage: string;
  };
  cart: {
    title: string;
    close: string;
    empty: string;
    browseArchive: string;
    piece: string;
    remove: string;
    decreaseQty: string;
    increaseQty: string;
    subtotal: string;
    checkoutNoticeTitle: string;
    checkoutNoticeBody: string;
    arrangeWhatsApp: string;
    validating: string;
    stockConflictError: string;
    networkError: string;
  };
  contact: {
    title: string;
    close: string;
    basedIn: string;
    whatsapp: string;
    instagram: string;
    pickupPrivacy: string;
    openWhatsApp: string;
    openInstagram: string;
  };
  footer: {
    rights: string;
  };
  whatsappMessages: {
    localPickup: (productLabel: string) => string;
    orderInquiry: (lines: string[], formattedSubtotal: string, currency: string) => string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, TranslationDictionary> = {
  en: {
    header: {
      menu: 'Menu',
      cart: 'Cart',
      homeAriaLabel: 'yafreedomtree home',
      menuAriaLabel: 'Open menu',
      cartAriaLabel: 'Open cart',
    },
    hero: {
      ctaLabel: 'Archive',
      videoUnavailable: 'Archive film',
    },
    menu: {
      close: 'Close',
      allProducts: 'All products',
      instagram: 'Instagram',
      contact: 'Contact',
      language: 'Language',
      currency: 'Currency',
    },
    catalog: {
      available: 'available',
      soldOut: 'Sold out',
      empty: 'No pieces available at the moment.',
      pieceLabel: 'Piece',
      sizeLabel: 'Size',
    },
    product: {
      backToArchive: 'All products',
      addToCart: 'Add to cart',
      inCart: 'In cart',
      soldOut: 'Sold out',
      localPickup: 'Local pickup',
      localPickupNote: 'Arranged privately via WhatsApp',
      notFound: 'Piece not found.',
      returnHome: 'Return to archive',
      maxStockReached: 'Maximum available quantity in cart.',
      addedNotice: 'Added to cart.',
      previousImage: 'Previous photo',
      nextImage: 'Next photo',
      viewImage: 'View photo',
    },
    cart: {
      title: 'Cart',
      close: 'Close',
      empty: 'Your cart is empty.',
      browseArchive: 'View archive',
      piece: 'Piece',
      remove: 'Remove',
      decreaseQty: 'Decrease quantity',
      increaseQty: 'Increase quantity',
      subtotal: 'Subtotal',
      checkoutNoticeTitle: 'Direct arrangement',
      checkoutNoticeBody:
        'Online payment and automated shipping are not configured yet. Complete your purchase directly with us via WhatsApp.',
      arrangeWhatsApp: 'Arrange order via WhatsApp',
      validating: 'Checking availability...',
      stockConflictError: 'One or more pieces are no longer available in the requested quantity.',
      networkError: 'Unable to verify availability right now. Please try again.',
    },
    contact: {
      title: 'Contact',
      close: 'Close',
      basedIn: 'Location',
      whatsapp: 'WhatsApp',
      instagram: 'Instagram',
      pickupPrivacy: 'Local pickup in São Bernardo do Campo is arranged privately via WhatsApp.',
      openWhatsApp: 'Message on WhatsApp',
      openInstagram: 'Visit @yafreedomtree',
    },
    footer: {
      rights: 'yafreedomtree',
    },
    whatsappMessages: {
      localPickup: (productLabel: string) =>
        `Hello yafreedomtree, I would like to ask about local pickup for ${productLabel}.`,
      orderInquiry: (lines: string[], formattedSubtotal: string, currency: string) =>
        `Hello yafreedomtree, I would like to arrange an order:\n${lines.join('\n')}\nTotal (${currency}): ${formattedSubtotal}`,
    },
  },
  pt: {
    header: {
      menu: 'Menu',
      cart: 'Sacola',
      homeAriaLabel: 'yafreedomtree início',
      menuAriaLabel: 'Abrir menu',
      cartAriaLabel: 'Abrir sacola',
    },
    hero: {
      ctaLabel: 'Acervo',
      videoUnavailable: 'Filme de acervo',
    },
    menu: {
      close: 'Fechar',
      allProducts: 'Todos os produtos',
      instagram: 'Instagram',
      contact: 'Contato',
      language: 'Idioma',
      currency: 'Moeda',
    },
    catalog: {
      available: 'disponível',
      soldOut: 'Esgotado',
      empty: 'Nenhuma peça disponível no momento.',
      pieceLabel: 'Peça',
      sizeLabel: 'Tamanho',
    },
    product: {
      backToArchive: 'Todos os produtos',
      addToCart: 'Adicionar à sacola',
      inCart: 'Na sacola',
      soldOut: 'Esgotado',
      localPickup: 'Retirada local',
      localPickupNote: 'Combinada de forma privada via WhatsApp',
      notFound: 'Peça não encontrada.',
      returnHome: 'Voltar ao acervo',
      maxStockReached: 'Quantidade máxima disponível na sacola.',
      addedNotice: 'Adicionado à sacola.',
      previousImage: 'Foto anterior',
      nextImage: 'Próxima foto',
      viewImage: 'Ver foto',
    },
    cart: {
      title: 'Sacola',
      close: 'Fechar',
      empty: 'Sua sacola está vazia.',
      browseArchive: 'Ver acervo',
      piece: 'Peça',
      remove: 'Remover',
      decreaseQty: 'Diminuir quantidade',
      increaseQty: 'Aumentar quantidade',
      subtotal: 'Subtotal',
      checkoutNoticeTitle: 'Atendimento direto',
      checkoutNoticeBody:
        'O pagamento online e o envio automático ainda não estão configurados. Finalize a compra diretamente conosco pelo WhatsApp.',
      arrangeWhatsApp: 'Combinar pedido pelo WhatsApp',
      validating: 'Verificando disponibilidade...',
      stockConflictError: 'Uma ou mais peças não estão mais disponíveis na quantidade solicitada.',
      networkError: 'Não foi possível verificar a disponibilidade agora. Tente novamente.',
    },
    contact: {
      title: 'Contato',
      close: 'Fechar',
      basedIn: 'Localização',
      whatsapp: 'WhatsApp',
      instagram: 'Instagram',
      pickupPrivacy: 'A retirada local em São Bernardo do Campo é combinada de forma privada pelo WhatsApp.',
      openWhatsApp: 'Conversar no WhatsApp',
      openInstagram: 'Visitar @yafreedomtree',
    },
    footer: {
      rights: 'yafreedomtree',
    },
    whatsappMessages: {
      localPickup: (productLabel: string) =>
        `Olá yafreedomtree, gostaria de saber sobre retirada local para ${productLabel}.`,
      orderInquiry: (lines: string[], formattedSubtotal: string, currency: string) =>
        `Olá yafreedomtree, gostaria de combinar um pedido:\n${lines.join('\n')}\nTotal (${currency}): ${formattedSubtotal}`,
    },
  },
  es: {
    header: {
      menu: 'Menú',
      cart: 'Bolsa',
      homeAriaLabel: 'yafreedomtree inicio',
      menuAriaLabel: 'Abrir menú',
      cartAriaLabel: 'Abrir bolsa',
    },
    hero: {
      ctaLabel: 'Archivo',
      videoUnavailable: 'Video de archivo',
    },
    menu: {
      close: 'Cerrar',
      allProducts: 'Todos los productos',
      instagram: 'Instagram',
      contact: 'Contacto',
      language: 'Idioma',
      currency: 'Moneda',
    },
    catalog: {
      available: 'disponible',
      soldOut: 'Agotado',
      empty: 'No hay piezas disponibles por el momento.',
      pieceLabel: 'Pieza',
      sizeLabel: 'Talla',
    },
    product: {
      backToArchive: 'Todos los productos',
      addToCart: 'Añadir a la bolsa',
      inCart: 'En la bolsa',
      soldOut: 'Agotado',
      localPickup: 'Recogida local',
      localPickupNote: 'Coordinada de forma privada por WhatsApp',
      notFound: 'Pieza no encontrada.',
      returnHome: 'Volver al archivo',
      maxStockReached: 'Cantidad máxima disponible en la bolsa.',
      addedNotice: 'Añadido a la bolsa.',
      previousImage: 'Foto anterior',
      nextImage: 'Siguiente foto',
      viewImage: 'Ver foto',
    },
    cart: {
      title: 'Bolsa',
      close: 'Cerrar',
      empty: 'Tu bolsa está vacía.',
      browseArchive: 'Ver archivo',
      piece: 'Pieza',
      remove: 'Eliminar',
      decreaseQty: 'Disminuir cantidad',
      increaseQty: 'Aumentar cantidad',
      subtotal: 'Subtotal',
      checkoutNoticeTitle: 'Coordinación directa',
      checkoutNoticeBody:
        'El pago en línea y el envío automático aún no están configurados. Coordina tu compra directamente con nosotros por WhatsApp.',
      arrangeWhatsApp: 'Coordinar pedido por WhatsApp',
      validating: 'Verificando disponibilidad...',
      stockConflictError: 'Una o más piezas ya no están disponibles en la cantidad solicitada.',
      networkError: 'No se pudo verificar la disponibilidad en este momento. Inténtalo de nuevo.',
    },
    contact: {
      title: 'Contacto',
      close: 'Cerrar',
      basedIn: 'Ubicación',
      whatsapp: 'WhatsApp',
      instagram: 'Instagram',
      pickupPrivacy: 'La recogida local en São Bernardo do Campo se coordina de forma privada por WhatsApp.',
      openWhatsApp: 'Escribir por WhatsApp',
      openInstagram: 'Visitar @yafreedomtree',
    },
    footer: {
      rights: 'yafreedomtree',
    },
    whatsappMessages: {
      localPickup: (productLabel: string) =>
        `Hola yafreedomtree, me gustaría consultar sobre la recogida local para ${productLabel}.`,
      orderInquiry: (lines: string[], formattedSubtotal: string, currency: string) =>
        `Hola yafreedomtree, me gustaría coordinar un pedido:\n${lines.join('\n')}\nTotal (${currency}): ${formattedSubtotal}`,
    },
  },
};

export const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  en: 'English',
  pt: 'Português',
  es: 'Español',
};
