'use strict';

/* Searchable Item Catalog & Config */
const ITEM_CATALOG = [
  {
    id: 101,
    name: 'Wireless Noise-Canceling Headphones',
    category: 'Audio',
    variant: 'Matte Black • Over-Ear',
    price: 2499,
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=300&q=80'
  },
  {
    id: 102,
    name: 'Mechanical Wireless Keyboard',
    category: 'Peripherals',
    variant: 'Brown Switches • Backlit',
    price: 1899,
    image: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=300&q=80'
  },
  {
    id: 103,
    name: 'Smart Fitness Watch Pro',
    category: 'Wearables',
    variant: 'AMOLED • GPS',
    price: 3499,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=300&q=80'
  },
  {
    id: 104,
    name: 'Leather Everyday Backpack',
    category: 'Accessories',
    variant: 'Water-Resistant • 16" Laptop',
    price: 1599,
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=300&q=80'
  },
  {
    id: 105,
    name: 'Polarized Classic Sunglasses',
    category: 'Accessories',
    variant: 'UV400 • Tortoise Frame',
    price: 899,
    image: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=300&q=80'
  },
  {
    id: 106,
    name: 'Insulated Stainless Steel Bottle',
    category: 'Lifestyle',
    variant: '750 ml • Midnight Blue',
    price: 599,
    image: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=300&q=80'
  },
  {
    id: 107,
    name: 'Organic Cotton Heavyweight Hoodie',
    category: 'Apparel',
    variant: '420gsm • Charcoal Grey',
    price: 1299,
    image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=300&q=80'
  },
  {
    id: 108,
    name: 'Architect LED Desk Lamp',
    category: 'Home & Office',
    variant: 'Touch Dimming • Matte White',
    price: 1149,
    image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=300&q=80'
  }
];

const PROMO_CODES = {
  SAVE10: { code: 'SAVE10', type: 'percent', value: 10, label: '10% Off' },
  SAVE20: { code: 'SAVE20', type: 'percent', value: 20, label: '20% Off' },
  FLAT250: { code: 'FLAT250', type: 'fixed', value: 250, label: '₹250 Off' }
};

const FREE_SHIPPING_GOAL = 2000;
const SHIPPING_FEE = 99;
const GST_RATE = 0.18;
const MAX_QTY = 99;

const STORAGE_KEYS = {
  ITEMS: 'search_cart_items_v1',
  COUPON: 'search_cart_coupon_v1'
};

/* Application State (Starts Empty) */
let state = {
  items: loadFromStorage(STORAGE_KEYS.ITEMS, []),
  appliedCoupon: loadFromStorage(STORAGE_KEYS.COUPON, null),
  searchQuery: '',
  searchPanelOpen: false,
  cartFilterQuery: '',
  sortBy: 'added',
  lastRemovedItem: null
};

function loadFromStorage(key, fallback) {
  try {
    const data = localStorage.getItem(key);
    return data !== null ? JSON.parse(data) : fallback;
  } catch {
    return fallback;
  }
}

function saveToStorage() {
  try {
    localStorage.setItem(STORAGE_KEYS.ITEMS, JSON.stringify(state.items));
    localStorage.setItem(STORAGE_KEYS.COUPON, JSON.stringify(state.appliedCoupon));
  } catch (err) {
    console.warn('Unable to save cart state:', err);
  }
}

/* Formatting & Validation Helpers */
const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0
});

function formatINR(value) {
  return inrFormatter.format(Math.round(value));
}

function clampQuantity(qty) {
  const num = parseInt(qty, 10);
  if (Number.isNaN(num) || num < 1) return 1;
  return Math.min(num, MAX_QTY);
}

/* DOM References */
const dom = {
  headerItemBadge: document.getElementById('headerItemBadge'),

  catalogSearchForm: document.getElementById('catalogSearchForm'),
  catalogSearchInput: document.getElementById('catalogSearchInput'),
  clearCatalogSearchBtn: document.getElementById('clearCatalogSearchBtn'),
  searchResultsPanel: document.getElementById('searchResultsPanel'),
  searchResultsTitle: document.getElementById('searchResultsTitle'),
  closeSearchResultsBtn: document.getElementById('closeSearchResultsBtn'),
  searchResultsList: document.getElementById('searchResultsList'),

  shippingStatusText: document.getElementById('shippingStatusText'),
  shippingProgressFill: document.getElementById('shippingProgressFill'),

  cartControlsBar: document.getElementById('cartControlsBar'),
  cartFilterInput: document.getElementById('cartFilterInput'),
  cartSortSelect: document.getElementById('cartSortSelect'),
  clearCartBtn: document.getElementById('clearCartBtn'),

  cartItemsList: document.getElementById('cartItemsList'),

  couponInput: document.getElementById('couponInput'),
  applyCouponBtn: document.getElementById('applyCouponBtn'),
  couponFeedback: document.getElementById('couponFeedback'),
  discountLine: document.getElementById('discountLine'),
  appliedCodeLabel: document.getElementById('appliedCodeLabel'),
  removeCouponBtn: document.getElementById('removeCouponBtn'),

  summaryTotalUnits: document.getElementById('summaryTotalUnits'),
  summarySubtotal: document.getElementById('summarySubtotal'),
  summaryDiscount: document.getElementById('summaryDiscount'),
  summaryShipping: document.getElementById('summaryShipping'),
  summaryTax: document.getElementById('summaryTax'),
  summaryGrandTotal: document.getElementById('summaryGrandTotal'),
  checkoutBtn: document.getElementById('checkoutBtn'),

  checkoutModal: document.getElementById('checkoutModal'),
  closeModalBtn: document.getElementById('closeModalBtn'),
  cancelModalBtn: document.getElementById('cancelModalBtn'),
  confirmOrderBtn: document.getElementById('confirmOrderBtn'),
  modalBody: document.getElementById('modalBody'),
  modalFooter: document.getElementById('modalFooter'),

  toastContainer: document.getElementById('toastContainer')
};

/* Catalog Search & Add to Cart */
function getMatchingCatalogItems() {
  const q = state.searchQuery.trim().toLowerCase();
  if (!q) return ITEM_CATALOG;

  return ITEM_CATALOG.filter(
    (item) =>
      item.name.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.variant.toLowerCase().includes(q)
  );
}

function renderSearchResults() {
  if (!state.searchPanelOpen) {
    dom.searchResultsPanel.classList.add('hidden');
    return;
  }

  dom.searchResultsPanel.classList.remove('hidden');
  const matches = getMatchingCatalogItems();
  const q = state.searchQuery.trim();

  dom.searchResultsTitle.innerHTML = q
    ? `<i class="fa-solid fa-magnifying-glass"></i> Results for "${q}" (${matches.length})`
    : `<i class="fa-solid fa-list"></i> Available Items (${matches.length})`;

  if (matches.length === 0) {
    dom.searchResultsList.innerHTML = `
      <div class="no-search-msg">No items found matching "${q}". Try another keyword.</div>
    `;
    return;
  }

  dom.searchResultsList.innerHTML = matches
    .map((prod) => {
      const inCart = state.items.find((i) => i.id === prod.id);
      const qtyInCart = inCart ? inCart.quantity : 0;

      return `
        <div class="search-result-row">
          <div class="search-result-left">
            <img src="${prod.image}" alt="${prod.name}" class="search-result-img" />
            <div>
              <div class="search-result-title">${prod.name}</div>
              <div class="search-result-sub">${prod.category} • ${prod.variant}</div>
            </div>
          </div>
          <div class="search-result-right">
            <span class="search-result-price">${formatINR(prod.price)}</span>
            <button
              type="button"
              class="btn-primary add-result-btn"
              data-add-id="${prod.id}"
            >
              <i class="fa-solid fa-cart-plus"></i>
              <span>${qtyInCart > 0 ? `Add (${qtyInCart} in cart)` : 'Add to Cart'}</span>
            </button>
          </div>
        </div>
      `;
    })
    .join('');
}

function addCatalogItemToCart(productId) {
  const product = ITEM_CATALOG.find((p) => p.id === productId);
  if (!product) return;

  const existing = state.items.find((item) => item.id === productId);
  if (existing) {
    if (existing.quantity >= MAX_QTY) {
      showToast(`Maximum quantity (${MAX_QTY}) reached for "${product.name}"`);
      return;
    }
    existing.quantity += 1;
  } else {
    state.items.unshift({
      ...product,
      quantity: 1
    });
  }

  syncCart();
  showToast(`Added "${product.name}" to cart`);
}

/* Cart Calculations & Mutations */
function getCartTotals() {
  const totalUnits = state.items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = state.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  let discount = 0;
  if (state.appliedCoupon && subtotal > 0) {
    const promo = PROMO_CODES[state.appliedCoupon];
    if (promo) {
      discount =
        promo.type === 'percent'
          ? (subtotal * promo.value) / 100
          : Math.min(promo.value, subtotal);
    }
  }

  const netSubtotal = Math.max(0, subtotal - discount);
  const shipping = netSubtotal === 0 || netSubtotal >= FREE_SHIPPING_GOAL ? 0 : SHIPPING_FEE;
  const tax = netSubtotal * GST_RATE;
  const grandTotal = netSubtotal + shipping + tax;

  return { totalUnits, subtotal, discount, netSubtotal, shipping, tax, grandTotal };
}
function updateQuantity(itemId, newQty) {
  const target = state.items.find((item) => item.id === itemId);
  if (!target) return;

  if (newQty <= 0) {
    removeItem(itemId);
    return;
  }

  target.quantity = clampQuantity(newQty);
  syncCart();
}

function removeItem(itemId) {
  const index = state.items.findIndex((item) => item.id === itemId);
  if (index === -1) return;

  const [removed] = state.items.splice(index, 1);
  state.lastRemovedItem = { item: removed, index };

  if (state.items.length === 0) {
    state.appliedCoupon = null;
  }

  syncCart();
  showToast(`Removed "${removed.name}"`, true);
}

function undoLastRemove() {
  if (!state.lastRemovedItem) return;
  const { item, index } = state.lastRemovedItem;
  state.items.splice(index, 0, item);
  state.lastRemovedItem = null;
  syncCart();
  showToast(`Restored "${item.name}"`);
}

function clearCart() {
  if (state.items.length === 0) return;
  state.items = [];
  state.appliedCoupon = null;
  dom.couponFeedback.textContent = '';
  syncCart();
  showToast('Cart cleared');
}

/* Promo Code Logic */
function applyPromoCode() {
  if (state.items.length === 0) {
    setCouponFeedback('Add items to your cart first.', 'error');
    return;
  }

  const code = dom.couponInput.value.trim().toUpperCase();
  if (!code) {
    setCouponFeedback('Please enter a promo code.', 'error');
    return;
  }

  const promo = PROMO_CODES[code];
  if (!promo) {
    setCouponFeedback('Invalid code. Try SAVE10, SAVE20, or FLAT250.', 'error');
    return;
  }

  state.appliedCoupon = promo.code;
  dom.couponInput.value = '';
  setCouponFeedback(`Applied ${promo.code} (${promo.label})!`, 'success');
  syncCart();
}

function removePromoCode() {
  state.appliedCoupon = null;
  dom.couponFeedback.textContent = '';
  syncCart();
  showToast('Promo code removed');
}

function setCouponFeedback(msg, status) {
  dom.couponFeedback.textContent = msg;
  dom.couponFeedback.className = `coupon-feedback ${status}`;
}

/* Cart & Summary Rendering */
function getVisibleCartItems() {
  const q = state.cartFilterQuery.trim().toLowerCase();

  const filtered = state.items.filter(
    (item) =>
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.variant.toLowerCase().includes(q)
  );

  const sorted = [...filtered];
  if (state.sortBy === 'price-desc') {
    sorted.sort((a, b) => b.price * b.quantity - a.price * a.quantity);
  } else if (state.sortBy === 'price-asc') {
    sorted.sort((a, b) => a.price * a.quantity - b.price * b.quantity);
  } else if (state.sortBy === 'qty-desc') {
    sorted.sort((a, b) => b.quantity - a.quantity);
  }

  return sorted;
}

function renderCartItems() {
  const visibleItems = getVisibleCartItems();

  if (state.items.length === 0) {
    dom.cartControlsBar.classList.add('hidden');
    dom.cartItemsList.innerHTML = `
      <div class="empty-cart-box">
        <i class="fa-solid fa-cart-arrow-down"></i>
        <h2>Your shopping cart is empty</h2>
        <p>Use the search bar above and click <strong>Search</strong> to find items and add them to your cart.</p>
      </div>
    `;
    return;
  }

  dom.cartControlsBar.classList.remove('hidden');

  if (visibleItems.length === 0) {
    dom.cartItemsList.innerHTML = `
      <div class="empty-cart-box">
        <i class="fa-solid fa-filter"></i>
        <h2>No matching cart items</h2>
        <p>No items in your cart match "${state.cartFilterQuery}".</p>
      </div>
    `;
    return;
  }

  dom.cartItemsList.innerHTML = visibleItems
    .map(
      (item) => `
      <article class="cart-item-card" data-id="${item.id}">
        <img src="${item.image}" alt="${item.name}" class="item-thumb" />

        <div class="item-info">
          <span class="item-category">${item.category}</span>
          <h3 class="item-name">${item.name}</h3>
          <p class="item-meta">${item.variant}</p>

          <div class="item-actions-row">
            <div class="qty-stepper">
              <button type="button" class="qty-btn" data-action="decrease"
               data-id="${item.id}" aria-label="Decrease quantity"> <i class="fa-solid fa-minus"></i>
              </button>
              <input type="number" class="qty-input" value="${item.quantity}" min="1" max="${MAX_QTY}"
                data-action="set-qty" data-id="${item.id}" aria-label="Quantity for ${item.name}"/>
              <button type="button" class="qty-btn" data-action="increase" data-id="${item.id}" aria-label="Increase quantity">
                <i class="fa-solid fa-plus"></i>
              </button>
            </div>

            <button type="button" class="remove-link" data-action="remove"
              data-id="${item.id}" aria-label="Remove ${item.name}">
              <i class="fa-solid fa-trash-can"></i> Remove
            </button>
          </div>
        </div>

        <div class="item-price-col">
          <span class="item-line-total">${formatINR(item.price * item.quantity)}</span>
          <span class="item-unit-note">${formatINR(item.price)} / unit</span>
        </div>
      </article>
    `
    )
    .join('');
}

function renderOrderSummary() {
  const { totalUnits, subtotal, discount, netSubtotal, shipping, tax, grandTotal } =
    getCartTotals();

  dom.headerItemBadge.textContent = `${totalUnits} ${totalUnits === 1 ? 'item' : 'items'}`;

  const progressPercent = Math.min(100, (netSubtotal / FREE_SHIPPING_GOAL) * 100);
  dom.shippingProgressFill.style.width = `${progressPercent}%`;

  const shippingBarTextEl = dom.shippingStatusText.parentElement;
  if (netSubtotal >= FREE_SHIPPING_GOAL) {
    dom.shippingStatusText.textContent = 'You unlocked FREE standard shipping!';
    dom.shippingProgressFill.classList.add('complete');
    shippingBarTextEl.classList.add('unlocked');
  } else {
    const remaining = FREE_SHIPPING_GOAL - netSubtotal;
    dom.shippingStatusText.textContent = `Add ${formatINR(remaining)} more to unlock FREE shipping!`;
    dom.shippingProgressFill.classList.remove('complete');
    shippingBarTextEl.classList.remove('unlocked');
  }

  dom.summaryTotalUnits.textContent = totalUnits;
  dom.summarySubtotal.textContent = formatINR(subtotal);

  if (state.appliedCoupon && discount > 0) {
    dom.discountLine.classList.remove('hidden');
    dom.appliedCodeLabel.textContent = state.appliedCoupon;
    dom.summaryDiscount.textContent = `-${formatINR(discount)}`;
  } else {
    dom.discountLine.classList.add('hidden');
  }

  dom.summaryShipping.textContent = shipping === 0 ? 'FREE' : formatINR(shipping);
  dom.summaryTax.textContent = formatINR(tax);
  dom.summaryGrandTotal.textContent = formatINR(grandTotal);

  dom.checkoutBtn.disabled = state.items.length === 0;
}

function syncCart() {
  saveToStorage();
  renderCartItems();
  renderOrderSummary();
  renderSearchResults();
}

/* Checkout Modal & Toast Notifications */
function openCheckoutModal() {
  if (state.items.length === 0) return;

  const { subtotal, discount, shipping, tax, grandTotal } = getCartTotals();

  const itemsListHTML = state.items
    .map(
      (item) => `
      <li>
        <span>${item.quantity} × ${item.name}</span>
        <strong>${formatINR(item.price * item.quantity)}</strong>
      </li>
    `
    )
    .join('');

  dom.modalBody.innerHTML = `
    <ul class="modal-items-list">${itemsListHTML}</ul>
    <div class="summary-lines" style="border-top:none; padding-top:0; margin-bottom:0;">
      <div class="line-item"><span>Subtotal</span><span>${formatINR(subtotal)}</span></div>
      ${
        discount > 0
          ? `<div class="line-item"><span>Discount (${state.appliedCoupon})</span><span class="text-green">-${formatINR(discount)}</span></div>`
          : ''
      }
      <div class="line-item"><span>Shipping</span><span>${shipping === 0 ? 'FREE' : formatINR(shipping)}</span></div>
      <div class="line-item"><span>GST (18%)</span><span>${formatINR(tax)}</span></div>
      <div class="line-item grand-total"><span>Total Payable</span><span>${formatINR(grandTotal)}</span></div>
    </div>
  `;

  dom.modalFooter.classList.remove('hidden');
  dom.checkoutModal.classList.remove('hidden');
}

function closeCheckoutModal() {
  dom.checkoutModal.classList.add('hidden');
}

function completeOrder() {
  const orderId = `CART-${Math.floor(100000 + Math.random() * 900000)}`;
  dom.modalBody.innerHTML = `
    <div class="order-success-view">
      <i class="fa-solid fa-circle-check"></i>
      <h3>Order Placed Successfully!</h3>
      <p style="color:#64748b; margin-top:0.35rem;">Reference ID: <strong>${orderId}</strong></p>
    </div>
  `;
  dom.modalFooter.classList.add('hidden');

  state.items = [];
  state.appliedCoupon = null;
  dom.couponFeedback.textContent = '';
  syncCart();
}

function showToast(message, allowUndo = false) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `
    <i class="fa-solid fa-circle-info"></i>
    <span>${message}</span>
    ${allowUndo ? '<button type="button" class="toast-undo-btn" id="undoToastBtn">Undo</button>' : ''}
  `;

  dom.toastContainer.appendChild(toast);

  if (allowUndo) {
    toast.querySelector('#undoToastBtn').addEventListener('click', () => {
      undoLastRemove();
      toast.remove();
    });
  }

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.25s ease';
    setTimeout(() => toast.remove(), 250);
  }, 3200);
}

/* Event Listeners */
function bindEvents() {
  // Catalog Search Form & Button
  dom.catalogSearchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    state.searchQuery = dom.catalogSearchInput.value;
    state.searchPanelOpen = true;
    renderSearchResults();
  });

  dom.catalogSearchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    dom.clearCatalogSearchBtn.classList.toggle('hidden', state.searchQuery.length === 0);
    if (state.searchQuery.trim().length > 0) {
      state.searchPanelOpen = true;
    }
    renderSearchResults();
  });

  dom.clearCatalogSearchBtn.addEventListener('click', () => {
    state.searchQuery = '';
    dom.catalogSearchInput.value = '';
    dom.clearCatalogSearchBtn.classList.add('hidden');
    renderSearchResults();
  });

  dom.closeSearchResultsBtn.addEventListener('click', () => {
    state.searchPanelOpen = false;
    renderSearchResults();
  });

  // Add searched item to cart
  dom.searchResultsList.addEventListener('click', (e) => {
    const addBtn = e.target.closest('[data-add-id]');
    if (!addBtn) return;
    addCatalogItemToCart(Number(addBtn.dataset.addId));
  });

  // Cart Item Actions (Delegation)
  dom.cartItemsList.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;

    const id = Number(btn.dataset.id);
    const action = btn.dataset.action;
    const item = state.items.find((entry) => entry.id === id);
    if (!item) return;

    if (action === 'increase') updateQuantity(id, item.quantity + 1);
    if (action === 'decrease') updateQuantity(id, item.quantity - 1);
    if (action === 'remove') removeItem(id);
  });

  // Manual Quantity Input
  dom.cartItemsList.addEventListener('change', (e) => {
    const input = e.target.closest('[data-action="set-qty"]');
    if (!input) return;
    updateQuantity(Number(input.dataset.id), clampQuantity(input.value));
  });

  // Cart Filter & Sort
  dom.cartFilterInput.addEventListener('input', (e) => {
    state.cartFilterQuery = e.target.value;
    renderCartItems();
  });

  dom.cartSortSelect.addEventListener('change', (e) => {
    state.sortBy = e.target.value;
    renderCartItems();
  });

  dom.clearCartBtn.addEventListener('click', clearCart);

  // Promo Code
  dom.applyCouponBtn.addEventListener('click', applyPromoCode);
  dom.couponInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') applyPromoCode();
  });
  dom.removeCouponBtn.addEventListener('click', removePromoCode);

  // Checkout Modal
  dom.checkoutBtn.addEventListener('click', openCheckoutModal);
  dom.closeModalBtn.addEventListener('click', closeCheckoutModal);
  dom.cancelModalBtn.addEventListener('click', closeCheckoutModal);
  dom.confirmOrderBtn.addEventListener('click', completeOrder);
  dom.checkoutModal.addEventListener('click', (e) => {
    if (e.target === dom.checkoutModal) closeCheckoutModal();
  });
}

/* Initialize  */
document.addEventListener('DOMContentLoaded', () => {
  bindEvents();
  syncCart();
});