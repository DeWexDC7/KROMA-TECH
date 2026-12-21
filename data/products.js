/**
 * Kroma Tech — Configuración oficial y Catálogo de 6 Productos Disponibles (PVP USD)
 */
window.KROMA_CONFIG = {
  brandName: 'KROMA TECH',
  tagline: 'Audio Original, Carga Rápida Apple y Audífonos TWS Versión Global',
  whatsappNumber: '593991893166',
  whatsappDisplay: '+593 99 189 3166',
  logoPath: 'af3bdc1c-c3e8-469c-b8ae-d3e10cf5b790.jpg',
  heroVideoPath: 'WhatsApp%20Video%202026-11-08%20at%2012.16.11%20PM.mp4',
  brandVideoPath: 'WhatsApp%20Video%202026-11-08%20at%2012.16.11%20PM%20(1).mp4',
  catalogPdfPath: 'Catalogo-KromaTech.pdf'
};

window.KROMA_PRODUCTS = [
  // 1. Categoría: Apple (4 productos)
  {
    id: 'apple-earpods-lightning',
    name: 'Audífonos Apple EarPods Lightning',
    category: 'Apple',
    brand: 'Apple',
    price: 49.99,
    priceCents: 4999,
    priceFormatted: '$49.99',
    badge: 'Conector Lightning',
    description: 'Producto 100% original Apple. Diseño acústico ergonómico con conector Lightning, graves definidos, micrófono integrado y control remoto en el cable para llamadas y música.',
    image: 'assets/catalogo-disponible/apple-earpods-lightning.jpg'
  },
  {
    id: 'apple-earpods-usbc',
    name: 'Audífonos Apple EarPods Tipo-C',
    category: 'Apple',
    brand: 'Apple',
    price: 49.99,
    priceCents: 4999,
    priceFormatted: '$49.99',
    badge: 'Conector Tipo-C',
    description: 'Producto 100% original Apple. Auriculares con conector USB-C para iPhone 15/16, iPad y Mac con audio nítido sin latencia, micrófono integrado y control de volumen y llamadas.',
    image: 'assets/catalogo-disponible/apple-earpods-usbc.jpg'
  },
  {
    id: 'apple-cargador-40w-60w',
    name: 'Cargador Apple 40W (Carga Dinámica 60W Máx.)',
    category: 'Apple',
    brand: 'Apple',
    price: 65.00,
    priceCents: 6500,
    priceFormatted: '$65.00',
    badge: '40W · Dinámico 60W Máx.',
    description: 'Producto 100% original Apple. Adaptador de corriente USB-C de 40W con carga dinámica hasta 60W máximos, diseñado para iPhone 16 Pro en adelante con máxima eficiencia.',
    image: 'assets/catalogo-disponible/apple-cargador-40w-60w.jpg'
  },
  {
    id: 'apple-cable-60w-1m',
    name: 'Cable Apple 60W de 1 m Tipo-C a Tipo-C',
    category: 'Apple',
    brand: 'Apple',
    price: 36.00,
    priceCents: 3600,
    priceFormatted: '$36.00',
    badge: '60W · 1 Metro · Trenzado',
    description: 'Producto 100% original Apple. Cable trenzado de alta durabilidad de 1 metro con conectores USB-C en ambos extremos; soporta carga rápida de hasta 60W y transferencia de datos.',
    image: 'assets/catalogo-disponible/apple-cable-60w-1m.jpg'
  },

  // 2. Categoría: JBL (1 producto)
  {
    id: 'jbl-wave-beam-2-white',
    name: 'Audífonos JBL Wave Beam 2 (Blancos)',
    category: 'JBL',
    brand: 'JBL',
    price: 95.00,
    priceCents: 9500,
    priceFormatted: '$95.00',
    badge: 'Versión Global · Blancos',
    description: 'Producto 100% original JBL (Versión Global en color blanco). Sonido JBL Pure Bass, cancelación activa de ruido con Smart Ambient, resistencia al agua y polvo y gran autonomía.',
    image: 'assets/catalogo-disponible/jbl-wave-beam-2-white.jpg'
  },

  // 3. Categoría: Xiaomi (1 producto)
  {
    id: 'redmi-buds-8-lite',
    name: 'Audífonos Redmi Buds 8 Lite',
    category: 'Xiaomi',
    brand: 'Xiaomi',
    price: 48.00,
    priceCents: 4800,
    priceFormatted: '$48.00',
    badge: 'Versión Global',
    description: 'Producto 100% original Xiaomi (Versión Global). Auriculares Bluetooth ligeros y cómodos con sonido balanceado, conectividad estable y estuche de carga compacto para todo el día.',
    image: 'assets/catalogo-disponible/redmi-buds-8-lite.jpg'
  }
];
