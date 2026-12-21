/**
 * Kroma Tech — Lógica de Catálogo Interactivo, Filtros, Buscador y Armador de Pedido para WhatsApp
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'kromatech_cart_v1';
  var memoryCartFallback = [];

  /**
   * Normaliza texto quitando tildes/diacríticos y pasando a minúsculas
   */
  function normalizeText(str) {
    if (!str) return '';
    return String(str)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  /**
   * Formatea centavos enteros a moneda USD estilo "$XX,XX"
   */
  function formatUsdFromCents(cents) {
    var safeCents = Math.max(0, Math.round(Number(cents) || 0));
    var dollars = Math.floor(safeCents / 100);
    var remainder = safeCents % 100;
    var remStr = remainder < 10 ? '0' + remainder : String(remainder);
    return '$' + dollars + '.' + remStr;
  }

  /**
   * Filtra productos por categoría ('Todos' o nombre exacto) y búsqueda libre
   */
  function filterProducts(products, category, query) {
    var list = Array.isArray(products) ? products : [];
    var normCat = category && category !== 'Todos' ? category : null;
    var normQuery = normalizeText(query);

    return list.filter(function (item) {
      if (normCat && item.category !== normCat) {
        return false;
      }
      if (!normQuery) {
        return true;
      }
      var haystack = normalizeText(
        item.name + ' ' + item.brand + ' ' + item.category + ' ' + item.description + ' ' + (item.badge || '')
      );
      return haystack.indexOf(normQuery) !== -1;
    });
  }

  /**
   * Carga el carrito desde localStorage con protección try/catch para file://
   */
  function loadCart() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return memoryCartFallback.slice();
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(function (entry) {
        return entry && typeof entry.id === 'string' && Number(entry.quantity) > 0;
      });
    } catch (err) {
      return memoryCartFallback.slice();
    }
  }

  /**
   * Guarda el carrito en localStorage con protección try/catch para file://
   */
  function saveCart(cart) {
    var clean = (Array.isArray(cart) ? cart : []).filter(function (entry) {
      return entry && typeof entry.id === 'string' && Number(entry.quantity) > 0;
    });
    memoryCartFallback = clean.slice();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    } catch (err) {
      // Fallback en memoria si el navegador bloquea localStorage en file://
    }
  }

  /**
   * Actualiza la cantidad de un producto en el carrito (delta puede ser +1, -1, etc.)
   * Si la cantidad llega a 0 o menos, elimina el ítem.
   */
  function updateCartItem(cart, productId, delta) {
    var current = Array.isArray(cart) ? cart.map(function (x) { return { id: x.id, quantity: Number(x.quantity) || 0 }; }) : [];
    var found = false;
    var next = [];

    for (var i = 0; i < current.length; i++) {
      if (current[i].id === productId) {
        found = true;
        var updatedQty = current[i].quantity + delta;
        if (updatedQty > 0) {
          next.push({ id: productId, quantity: updatedQty });
        }
      } else if (current[i].quantity > 0) {
        next.push(current[i]);
      }
    }

    if (!found && delta > 0) {
      next.push({ id: productId, quantity: delta });
    }
    return next;
  }

  /**
   * Calcula el resumen del carrito usando centavos enteros (priceCents)
   */
  function calculateCartSummary(cart, products) {
    var productMap = {};
    var list = Array.isArray(products) ? products : [];
    for (var i = 0; i < list.length; i++) {
      productMap[list[i].id] = list[i];
    }

    var detailedItems = [];
    var totalCount = 0;
    var totalCents = 0;

    var safeCart = Array.isArray(cart) ? cart : [];
    for (var j = 0; j < safeCart.length; j++) {
      var entry = safeCart[j];
      var prod = productMap[entry.id];
      var qty = Math.floor(Number(entry.quantity) || 0);
      if (prod && qty > 0) {
        var unitCents = Number(prod.priceCents) || Math.round(Number(prod.price) * 100);
        var lineCents = unitCents * qty;
        totalCount += qty;
        totalCents += lineCents;
        detailedItems.push({
          id: prod.id,
          name: prod.name,
          category: prod.category,
          image: prod.image,
          quantity: qty,
          unitPriceFormatted: prod.priceFormatted || formatUsdFromCents(unitCents),
          lineCents: lineCents,
          lineFormatted: formatUsdFromCents(lineCents)
        });
      }
    }

    return {
      items: detailedItems,
      totalCount: totalCount,
      totalCents: totalCents,
      totalFormatted: formatUsdFromCents(totalCents)
    };
  }

  /**
   * Construye URL de WhatsApp para pedir un único producto directamente
   */
  function buildSingleProductWhatsAppUrl(product, config) {
    var phone = (config && config.whatsappNumber) || '593991893166';
    var msg = 'Hola Kroma Tech 👋, me interesa comprar el producto:\n' +
      '• ' + product.name + ' (' + product.priceFormatted + ' + envío)\n\n' +
      '¿Me confirman disponibilidad y forma de entrega?';
    return 'https://wa.me/' + phone + '?text=' + encodeURIComponent(msg);
  }

  /**
   * Construye URL de WhatsApp para enviar el pedido completo del carrito
   */
  function buildCartWhatsAppUrl(summary, config) {
    var phone = (config && config.whatsappNumber) || '593991893166';
    if (!summary || !Array.isArray(summary.items) || summary.items.length === 0) {
      var defaultMsg = 'Hola Kroma Tech 👋, vengo desde su página web y quisiera información sobre su catálogo de productos.';
      return 'https://wa.me/' + phone + '?text=' + encodeURIComponent(defaultMsg);
    }

    var lines = ['Hola Kroma Tech 👋, quiero realizar el siguiente pedido desde la web:', ''];
    for (var i = 0; i < summary.items.length; i++) {
      var item = summary.items[i];
      lines.push('• ' + item.quantity + 'x ' + item.name + ' — ' + item.lineFormatted + ' (' + item.unitPriceFormatted + ' c/u)');
    }
    lines.push('');
    lines.push('*Total estimado: ' + summary.totalFormatted + ' + envío*');
    lines.push('¿Me ayudan confirmando disponibilidad y datos para el envío?');

    return 'https://wa.me/' + phone + '?text=' + encodeURIComponent(lines.join('\n'));
  }

  // Exportar API para pruebas o uso global
  window.KromaApp = {
    normalizeText: normalizeText,
    formatUsdFromCents: formatUsdFromCents,
    filterProducts: filterProducts,
    loadCart: loadCart,
    saveCart: saveCart,
    updateCartItem: updateCartItem,
    calculateCartSummary: calculateCartSummary,
    buildSingleProductWhatsAppUrl: buildSingleProductWhatsAppUrl,
    buildCartWhatsAppUrl: buildCartWhatsAppUrl
  };

  // Inicialización del DOM cuando el documento está listo
  function initDom() {
    var products = window.KROMA_PRODUCTS || [];
    var config = window.KROMA_CONFIG || { whatsappNumber: '593991893166' };

    var gridEl = document.getElementById('product-grid');
    var searchInput = document.getElementById('catalog-search');
    var tabButtons = document.querySelectorAll('[data-category-tab]');
    var resultsCountEl = document.getElementById('catalog-results-count');
    var cartCountBadges = document.querySelectorAll('.js-cart-count');
    var cartTotalBadges = document.querySelectorAll('.js-cart-total');
    var cartItemsContainer = document.getElementById('cart-items-list');
    var cartSendBtn = document.getElementById('cart-send-whatsapp');
    var cartClearBtn = document.getElementById('cart-clear-btn');
    var cartDrawer = document.getElementById('cart-drawer');
    var cartBackdrop = document.getElementById('cart-backdrop');
    var floatingOrderBar = document.getElementById('floating-order-bar');

    if (!gridEl) return;

    var activeCategory = 'Todos';
    var searchQuery = '';
    var cart = loadCart();

    function getProductQtyInCart(productId) {
      for (var i = 0; i < cart.length; i++) {
        if (cart[i].id === productId) return cart[i].quantity;
      }
      return 0;
    }

    function openCartDrawer() {
      if (cartDrawer) cartDrawer.classList.add('is-open');
      if (cartBackdrop) cartBackdrop.classList.add('is-open');
      document.body.classList.add('drawer-open');
    }

    function closeCartDrawer() {
      if (cartDrawer) cartDrawer.classList.remove('is-open');
      if (cartBackdrop) cartBackdrop.classList.remove('is-open');
      document.body.classList.remove('drawer-open');
    }

    function renderCatalog() {
      var filtered = filterProducts(products, activeCategory, searchQuery);
      if (resultsCountEl) {
        resultsCountEl.textContent = filtered.length + (filtered.length === 1 ? ' producto disponible' : ' productos disponibles');
      }

      if (filtered.length === 0) {
        gridEl.innerHTML =
          '<div class="empty-catalog">' +
          '<p>No encontramos productos que coincidan con tu búsqueda.</p>' +
          '<button type="button" class="btn btn-outline" id="reset-filters-btn">Ver los ' + products.length + ' productos</button>' +
          '</div>';
        var resetBtn = document.getElementById('reset-filters-btn');
        if (resetBtn) {
          resetBtn.addEventListener('click', function () {
            activeCategory = 'Todos';
            searchQuery = '';
            if (searchInput) searchInput.value = '';
            updateTabsUI();
            renderCatalog();
          });
        }
        return;
      }

      var html = '';
      for (var i = 0; i < filtered.length; i++) {
        var p = filtered[i];
        var inCartQty = getProductQtyInCart(p.id);
        var directWppUrl = buildSingleProductWhatsAppUrl(p, config);

        html +=
          '<article class="product-card" data-product-id="' + p.id + '">' +
            '<div class="product-media">' +
              '<span class="product-badge">' + (p.badge || p.brand) + '</span>' +
              '<img src="' + p.image + '" alt="' + p.name + '" loading="lazy">' +
            '</div>' +
            '<div class="product-body">' +
              '<div class="product-category-row">' +
                '<span class="product-category">' + p.category + '</span>' +
                '<span class="original-tag">✓ 100% Original</span>' +
              '</div>' +
              '<h3 class="product-title">' + p.name + '</h3>' +
              '<p class="product-desc">' + p.description + '</p>' +
              '<div class="product-price-row">' +
                '<div>' +
                  '<span class="price-label">Precio PVP</span>' +
                  '<div class="product-price">' + p.priceFormatted + ' <span class="price-shipping">+ envío</span></div>' +
                '</div>' +
                (inCartQty > 0
                  ? '<div class="qty-pill" aria-label="Cantidad en tu pedido">' +
                      '<button type="button" class="qty-btn" data-action="dec" data-id="' + p.id + '" title="Quitar uno">−</button>' +
                      '<span>' + inCartQty + ' en pedido</span>' +
                      '<button type="button" class="qty-btn" data-action="inc" data-id="' + p.id + '" title="Agregar uno más">+</button>' +
                    '</div>'
                  : '') +
              '</div>' +
              '<div class="product-actions">' +
                '<button type="button" class="btn btn-cyan btn-sm" data-action="add-to-cart" data-id="' + p.id + '">' +
                  (inCartQty > 0 ? '+ Agregar otro' : '🛒 Agregar al pedido') +
                '</button>' +
                '<a href="' + directWppUrl + '" target="_blank" rel="noopener" class="btn btn-wpp-outline btn-sm">' +
                  '💬 Pedir ahora' +
                '</a>' +
              '</div>' +
            '</div>' +
          '</article>';
      }
      gridEl.innerHTML = html;
    }

    function renderCartUI() {
      var summary = calculateCartSummary(cart, products);

      for (var i = 0; i < cartCountBadges.length; i++) {
        cartCountBadges[i].textContent = String(summary.totalCount);
      }
      for (var j = 0; j < cartTotalBadges.length; j++) {
        cartTotalBadges[j].textContent = summary.totalFormatted;
      }

      if (floatingOrderBar) {
        if (summary.totalCount > 0) {
          floatingOrderBar.classList.add('is-visible');
        } else {
          floatingOrderBar.classList.remove('is-visible');
        }
      }

      if (cartSendBtn) {
        cartSendBtn.href = buildCartWhatsAppUrl(summary, config);
        if (summary.totalCount === 0) {
          cartSendBtn.classList.add('is-disabled');
        } else {
          cartSendBtn.classList.remove('is-disabled');
        }
      }

      if (!cartItemsContainer) return;

      if (summary.items.length === 0) {
        cartItemsContainer.innerHTML =
          '<div class="cart-empty">' +
            '<p>Tu lista de pedido está vacía.</p>' +
            '<span>Agrega uno o varios productos del catálogo para calcular tu total y enviar el pedido completo por WhatsApp.</span>' +
          '</div>';
        return;
      }

      var listHtml = '';
      for (var k = 0; k < summary.items.length; k++) {
        var item = summary.items[k];
        listHtml +=
          '<div class="cart-item">' +
            '<img src="' + item.image + '" alt="' + item.name + '" class="cart-item-img">' +
            '<div class="cart-item-info">' +
              '<div class="cart-item-title">' + item.name + '</div>' +
              '<div class="cart-item-meta">' + item.unitPriceFormatted + ' c/u · Subtotal: <strong>' + item.lineFormatted + '</strong></div>' +
            '</div>' +
            '<div class="cart-item-controls">' +
              '<button type="button" class="qty-btn" data-action="dec" data-id="' + item.id + '">−</button>' +
              '<span class="cart-item-qty">' + item.quantity + '</span>' +
              '<button type="button" class="qty-btn" data-action="inc" data-id="' + item.id + '">+</button>' +
            '</div>' +
          '</div>';
      }
      cartItemsContainer.innerHTML = listHtml;
    }

    function updateTabsUI() {
      for (var i = 0; i < tabButtons.length; i++) {
        var btn = tabButtons[i];
        var cat = btn.getAttribute('data-category-tab');
        if (cat === activeCategory) {
          btn.classList.add('is-active');
        } else {
          btn.classList.remove('is-active');
        }
      }
    }

    function handleCartDelta(productId, delta) {
      cart = updateCartItem(cart, productId, delta);
      saveCart(cart);
      renderCatalog();
      renderCartUI();
    }

    // Eventos de pestañas de categoría
    for (var t = 0; t < tabButtons.length; t++) {
      tabButtons[t].addEventListener('click', function (e) {
        activeCategory = e.currentTarget.getAttribute('data-category-tab') || 'Todos';
        updateTabsUI();
        renderCatalog();
      });
    }

    // Evento de buscador en tiempo real
    if (searchInput) {
      searchInput.addEventListener('input', function (e) {
        searchQuery = e.target.value || '';
        renderCatalog();
      });
    }

    // Delegación de eventos en la cuadrícula de productos
    gridEl.addEventListener('click', function (e) {
      var target = e.target.closest('[data-action]');
      if (!target) return;
      var action = target.getAttribute('data-action');
      var id = target.getAttribute('data-id');
      if (!id) return;

      if (action === 'add-to-cart' || action === 'inc') {
        handleCartDelta(id, 1);
      } else if (action === 'dec') {
        handleCartDelta(id, -1);
      }
    });

    // Delegación de eventos en la lista del carrito
    if (cartItemsContainer) {
      cartItemsContainer.addEventListener('click', function (e) {
        var target = e.target.closest('[data-action]');
        if (!target) return;
        var action = target.getAttribute('data-action');
        var id = target.getAttribute('data-id');
        if (!id) return;

        if (action === 'inc') {
          handleCartDelta(id, 1);
        } else if (action === 'dec') {
          handleCartDelta(id, -1);
        }
      });
    }

    // Vaciar carrito
    if (cartClearBtn) {
      cartClearBtn.addEventListener('click', function () {
        cart = [];
        saveCart(cart);
        renderCatalog();
        renderCartUI();
      });
    }

    // Abrir / Cerrar panel del pedido
    var openTriggers = document.querySelectorAll('.js-open-cart');
    for (var o = 0; o < openTriggers.length; o++) {
      openTriggers[o].addEventListener('click', openCartDrawer);
    }
    var closeTriggers = document.querySelectorAll('.js-close-cart');
    for (var c = 0; c < closeTriggers.length; c++) {
      closeTriggers[c].addEventListener('click', closeCartDrawer);
    }
    if (cartBackdrop) {
      cartBackdrop.addEventListener('click', closeCartDrawer);
    }

    // Botones de activar/silenciar audio en los videos promocionales
    var muteButtons = document.querySelectorAll('[data-video-toggle]');
    for (var m = 0; m < muteButtons.length; m++) {
      muteButtons[m].addEventListener('click', function (e) {
        var btn = e.currentTarget;
        var videoId = btn.getAttribute('data-video-toggle');
        var video = document.getElementById(videoId);
        if (!video) return;
        video.muted = !video.muted;
        btn.textContent = video.muted ? '🔇 Activar sonido' : '🔊 Silenciar audio';
      });
    }

    // Botón para imprimir / guardar vista en PDF
    var printButtons = document.querySelectorAll('.js-print-catalog');
    for (var pIdx = 0; pIdx < printButtons.length; pIdx++) {
      printButtons[pIdx].addEventListener('click', function () {
        window.print();
      });
    }

    renderCatalog();
    renderCartUI();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDom);
  } else {
    initDom();
  }
})();
