/* ==========================================
   LOCAL DATABASE WRAPPER (HIVE REPLICA)
   ========================================== */
const Hive = {
  get(key) {
    try {
      const data = localStorage.getItem(`krishbilling_${key}`);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      console.error("Hive Database Read Error: ", e);
      return null;
    }
  },
  set(key, val) {
    try {
      localStorage.setItem(`krishbilling_${key}`, JSON.stringify(val));
      return true;
    } catch (e) {
      console.error("Hive Database Write Error: ", e);
      return false;
    }
  },
  clear() {
    // Clear only this app's storage keys
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("krishbilling_")) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach(k => localStorage.removeItem(k));
  }
};

/* Seed Data Definitions */
const SEED_PRODUCTS = [
  { id: "1", name: "Fresh Milk 1L", barcode: "890103001", category: "Dairy", price: 60.00, stock: 50, alertLimit: 8 },
  { id: "2", name: "Whole Wheat Bread", barcode: "890104002", category: "Bakery", price: 45.00, stock: 40, alertLimit: 5 },
  { id: "3", name: "Farm Tomatoes 1kg", barcode: "890105003", category: "Produce", price: 40.00, stock: 25, alertLimit: 6 },
  { id: "4", name: "Fuji Apples 1kg", barcode: "890106004", category: "Produce", price: 180.00, stock: 15, alertLimit: 4 },
  { id: "5", name: "Premium Bath Soap", barcode: "890107005", category: "Personal Care", price: 35.00, stock: 8, alertLimit: 10 },
  { id: "6", name: "Crisp Potato Chips", barcode: "890108006", category: "Snacks", price: 20.00, stock: 80, alertLimit: 15 },
  { id: "7", name: "Chocolate Cookies Pack", barcode: "890109007", category: "Snacks", price: 30.00, stock: 6, alertLimit: 8 },
  { id: "8", name: "USB-C Charging Cable", barcode: "890110008", category: "Electronics", price: 250.00, stock: 12, alertLimit: 3 },
  { id: "9", name: "Bluetooth Earbuds", barcode: "890111009", category: "Electronics", price: 1299.00, stock: 7, alertLimit: 2 },
  { id: "10", name: "Blue Ballpoint Pens (10x)", barcode: "890112010", category: "Stationery", price: 90.00, stock: 120, alertLimit: 20 },
  { id: "11", name: "Spiral Notebook A4", barcode: "890113011", category: "Stationery", price: 70.00, stock: 30, alertLimit: 5 },
  { id: "12", name: "Cotton Crew Socks", barcode: "890114012", category: "Apparel", price: 150.00, stock: 18, alertLimit: 4 }
];

const SEED_SHOP = {
  name: "Krishnamoorthy Supermarket",
  address: "42 Galaxy Boulevard, Phase-1, Chennai",
  phone: "+91 98765 01234",
  gst: "33AAAAA8888A1Z9",
  footer: "Thank you for shopping! We hope to see you again soon."
};

const SEED_PRINTER = {
  connected: true,
  width: "80",
  type: "bluetooth"
};

const SEED_ORDERS = [
  {
    id: "KM-20260630-1001",
    timestamp: "2026-06-30T09:30:00Z",
    items: [
      { name: "Fresh Milk 1L", barcode: "890103001", qty: 2, price: 60.00 },
      { name: "Whole Wheat Bread", barcode: "890104002", qty: 1, price: 45.00 }
    ],
    subtotal: 165.00,
    discount: 10.00,
    tax: 27.90, // 18% of (165 - 10)
    grandTotal: 182.90,
    paymentMethod: "Cash"
  },
  {
    id: "KM-20260629-0994",
    timestamp: "2026-06-29T18:15:00Z",
    items: [
      { name: "Bluetooth Earbuds", barcode: "890111009", qty: 1, price: 1299.00 },
      { name: "USB-C Charging Cable", barcode: "890110008", qty: 1, price: 250.00 }
    ],
    subtotal: 1549.00,
    discount: 0.00,
    tax: 278.82,
    grandTotal: 1827.82,
    paymentMethod: "UPI"
  },
  {
    id: "KM-20260629-0993",
    timestamp: "2026-06-29T11:45:00Z",
    items: [
      { name: "Farm Tomatoes 1kg", barcode: "890105003", qty: 3, price: 40.00 },
      { name: "Fuji Apples 1kg", barcode: "890106004", qty: 1, price: 180.00 },
      { name: "Crisp Potato Chips", barcode: "890108006", qty: 5, price: 20.00 }
    ],
    subtotal: 400.00,
    discount: 20.00,
    tax: 68.40,
    grandTotal: 448.40,
    paymentMethod: "Card"
  }
];

/* Database Initialization helper */
function dbInitialize() {
  if (!Hive.get("products")) {
    Hive.set("products", SEED_PRODUCTS);
  }
  if (!Hive.get("shop_settings")) {
    Hive.set("shop_settings", SEED_SHOP);
  }
  if (!Hive.get("printer_settings")) {
    Hive.set("printer_settings", SEED_PRINTER);
  }
  if (!Hive.get("orders")) {
    Hive.set("orders", SEED_ORDERS);
  }
}

/* Run initial seed check */
dbInitialize();

/* ==========================================
   APP CONTROLLER & STATE
   ========================================== */
const AppState = {
  currentView: "dashboard",
  cart: [],
  cartDiscount: { val: 0, type: "percent" },
  cartTaxRate: 0.18,
  activeCheckoutOrder: null,
  activePaymentMethod: "Cash",
  
  // Cache of database lists
  products: [],
  orders: [],
  shop: {},
  printer: {},
  
  refreshCache() {
    this.products = Hive.get("products") || [];
    this.orders = Hive.get("orders") || [];
    this.shop = Hive.get("shop_settings") || SEED_SHOP;
    this.printer = Hive.get("printer_settings") || SEED_PRINTER;
  }
};

AppState.refreshCache();

/* ==========================================
   DOM SELECTORS & GENERAL UTILS
   ========================================== */
const select = (id) => document.getElementById(id);
const selectAll = (selector) => document.querySelectorAll(selector);

// Helper for formatting Currency (INR)
const formatCurrency = (val) => {
  return "₹" + Number(val).toFixed(2);
};

// Start clock
function startClock() {
  const clockNode = select("live-clock");
  if (!clockNode) return;
  const update = () => {
    const d = new Date();
    clockNode.textContent = d.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });
  };
  setInterval(update, 1000);
  update();
}

/* ==========================================
   ROUTING AND VIEW NAVIGATION
   ========================================== */
function setupNavigation() {
  const navButtons = selectAll(".nav-item");
  const views = selectAll(".view");
  
  navButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      const viewId = btn.getAttribute("data-view");
      
      // Update sidebar state
      navButtons.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      
      // Update panels view state
      views.forEach(v => {
        v.classList.remove("active");
        v.style.display = "none";
      });
      
      const targetView = select(`view-${viewId}`);
      if (targetView) {
        targetView.style.display = "block";
        // Delay slight triggers for CSS fade animations
        setTimeout(() => targetView.classList.add("active"), 20);
      }
      
      AppState.currentView = viewId;
      onViewChanged(viewId);
    });
  });
  
  // Theme Toggle Button
  const themeToggle = select("theme-toggle-btn");
  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const body = document.body;
      if (body.classList.contains("dark-mode")) {
        body.classList.remove("dark-mode");
        body.classList.add("light-mode");
      } else {
        body.classList.remove("light-mode");
        body.classList.add("dark-mode");
      }
    });
  }
}

// Handler called when view panel active state shifts
function onViewChanged(viewId) {
  AppState.refreshCache();
  switch (viewId) {
    case "dashboard":
      renderDashboard();
      break;
    case "billing":
      renderBillingCatalog();
      renderCart();
      break;
    case "inventory":
      renderInventoryTable();
      break;
    case "history":
      renderSalesHistoryTable();
      break;
    case "settings":
      populateSettingsForm();
      break;
  }
}

/* ==========================================
   VIEW LOGIC: DASHBOARD RENDER
   ========================================== */
function renderDashboard() {
  const products = AppState.products;
  const orders = AppState.orders;
  
  // 1. Calculate stats (Today's sales total & counts)
  // Let's filter today's orders (simulate matches based on current system local date)
  const todayStr = new Date().toISOString().split('T')[0];
  const todayOrders = orders.filter(o => o.timestamp.startsWith(todayStr));
  
  const todayRevenue = todayOrders.reduce((sum, o) => sum + o.grandTotal, 0);
  const todaySalesCount = todayOrders.length;
  
  select("kpi-revenue").textContent = formatCurrency(todayRevenue);
  select("kpi-sales-count").textContent = `${todaySalesCount} Invoices Today`;
  
  // 2. Products and Categories Count
  select("kpi-products-count").textContent = products.length;
  const categories = [...new Set(products.map(p => p.category))];
  select("kpi-categories-count").textContent = `${categories.length} Categories`;
  
  // 3. Low stock warning count
  const lowStockItems = products.filter(p => p.stock <= p.alertLimit);
  select("kpi-low-stock").textContent = `${lowStockItems.length} Items`;
  const lowStockCard = select("low-stock-kpi-card");
  if (lowStockItems.length > 0) {
    lowStockCard.classList.add("warning-glow");
  } else {
    lowStockCard.classList.remove("warning-glow");
  }
  
  // 4. Printer connection status
  const printer = AppState.printer;
  const statusText = printer.connected ? "Connected" : "Disconnected";
  select("kpi-printer-status").textContent = statusText;
  select("kpi-printer-type").textContent = `${printer.width}mm Roll (${printer.type.toUpperCase()})`;
  
  const pBadge = select("printer-badge");
  const pBadgeText = select("printer-badge-text");
  const pKpiIcon = select("kpi-printer-icon");
  if (printer.connected) {
    pBadge.className = "status-indicator connected";
    pBadgeText.textContent = "Printer Online";
    pKpiIcon.className = "kpi-icon color-green";
  } else {
    pBadge.className = "status-indicator offline";
    pBadgeText.textContent = "Printer Offline";
    pKpiIcon.className = "kpi-icon color-red";
  }
  
  // 5. Render SVG Line Chart
  renderSVGChart();
  
  // 6. Render recent checkouts list
  const recentList = select("recent-checkout-list");
  recentList.innerHTML = "";
  
  // Take last 5 transactions
  const recents = [...orders].reverse().slice(0, 5);
  if (recents.length === 0) {
    recentList.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">No sales recorded yet.</td></tr>`;
  } else {
    recents.forEach(o => {
      const tr = document.createElement("tr");
      const d = new Date(o.timestamp);
      const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const itemsCount = o.items.reduce((sum, item) => sum + item.qty, 0);
      
      tr.innerHTML = `
        <td><span class="invoice-link" onclick="viewHistoricalInvoice('${o.id}')">${o.id}</span></td>
        <td>${timeStr}</td>
        <td>${itemsCount} Items</td>
        <td class="table-bold-total">${formatCurrency(o.grandTotal)}</td>
        <td><span class="badge ${getPayMethodBadgeClass(o.paymentMethod)}">${o.paymentMethod}</span></td>
      `;
      recentList.appendChild(tr);
    });
  }
}

function getPayMethodBadgeClass(method) {
  if (method === "Cash") return "badge-success";
  if (method === "UPI") return "badge-warning";
  return "badge-success"; // Card
}

// Generate simple SVG line chart from sales data
function renderSVGChart() {
  const chartWrapper = select("sales-chart-wrapper");
  if (!chartWrapper) return;
  
  const orders = AppState.orders;
  
  // Retrieve sales data over last 7 days
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const displayDay = d.toLocaleDateString([], { weekday: 'short' });
    last7Days.push({ dateStr, label: displayDay, amount: 0 });
  }
  
  // Summarize sales per day
  last7Days.forEach(day => {
    const matches = orders.filter(o => o.timestamp.startsWith(day.dateStr));
    day.amount = matches.reduce((sum, o) => sum + o.grandTotal, 0);
  });
  
  const maxAmount = Math.max(...last7Days.map(d => d.amount), 500); // minimum scale limit
  const width = 500;
  const height = 200;
  const padding = 25;
  const chartHeight = height - (padding * 2);
  const chartWidth = width - (padding * 2);
  
  // Calculate coordinates
  const points = last7Days.map((day, idx) => {
    const x = padding + (idx * (chartWidth / 6));
    // Invert Y coordinate
    const y = padding + chartHeight - ((day.amount / maxAmount) * chartHeight);
    return { x, y, day };
  });
  
  const pathData = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPathData = `${pathData} L ${points[points.length-1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`;
  
  let gridLines = '';
  // Horizontal grid lines (3 steps)
  for (let i = 0; i <= 3; i++) {
    const y = padding + (i * (chartHeight / 3));
    const labelVal = maxAmount - (i * (maxAmount / 3));
    gridLines += `
      <line x1="${padding}" y1="${y}" x2="${width - padding}" y2="${y}" stroke="var(--border-color)" stroke-width="1" />
      <text x="${padding - 5}" y="${y + 4}" fill="var(--text-muted)" font-size="9" text-anchor="end">₹${Math.round(labelVal)}</text>
    `;
  }
  
  // Nodes and labels
  let chartNodes = '';
  points.forEach(p => {
    chartNodes += `
      <circle cx="${p.x}" cy="${p.y}" r="4" fill="var(--color-accent)" stroke="var(--bg-app)" stroke-width="2" />
      <text x="${p.x}" y="${height - 5}" fill="var(--text-muted)" font-size="10" text-anchor="middle">${p.day.label}</text>
      <text x="${p.x}" y="${p.y - 8}" fill="var(--text-main)" font-size="9" font-weight="600" text-anchor="middle">₹${Math.round(p.day.amount)}</text>
    `;
  });
  
  chartWrapper.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" class="svg-sales-chart">
      <!-- Background grid -->
      ${gridLines}
      
      <!-- Area glow -->
      <path d="${areaPathData}" fill="url(#chartGlow)" opacity="0.15" />
      
      <!-- Chart line -->
      <path d="${pathData}" fill="none" stroke="var(--color-accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
      
      <!-- Data nodes -->
      ${chartNodes}
      
      <!-- Definitions -->
      <defs>
        <linearGradient id="chartGlow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--color-accent)" />
          <stop offset="100%" stop-color="transparent" />
        </linearGradient>
      </defs>
    </svg>
  `;
}

/* ==========================================
   VIEW LOGIC: SMART BILLING & CHECKOUT
   ========================================= */
let activeCategoryFilter = "All";

function renderBillingCatalog() {
  const products = AppState.products;
  const searchVal = select("catalog-search").value.toLowerCase();
  
  // 1. Gather all categories
  const categories = ["All", ...new Set(products.map(p => p.category))];
  const tabsContainer = select("category-tabs-container");
  tabsContainer.innerHTML = "";
  
  categories.forEach(cat => {
    const tab = document.createElement("button");
    tab.className = `category-tab ${activeCategoryFilter === cat ? 'active' : ''}`;
    tab.textContent = cat;
    tab.addEventListener("click", () => {
      activeCategoryFilter = cat;
      renderBillingCatalog();
    });
    tabsContainer.appendChild(tab);
  });
  
  // 2. Filter products list
  const filtered = products.filter(p => {
    const matchesCategory = activeCategoryFilter === "All" || p.category === activeCategoryFilter;
    const matchesSearch = p.name.toLowerCase().includes(searchVal) || 
                          p.category.toLowerCase().includes(searchVal) || 
                          p.barcode.includes(searchVal);
    return matchesCategory && matchesSearch;
  });
  
  // 3. Render grid cards
  const gridContainer = select("catalog-grid-items");
  gridContainer.innerHTML = "";
  
  if (filtered.length === 0) {
    gridContainer.innerHTML = `<div class="empty-catalog-msg">No products match the filter.</div>`;
    return;
  }
  
  filtered.forEach(p => {
    const card = document.createElement("div");
    card.className = "product-card glass";
    
    // Check if low stock
    const isLowStock = p.stock <= p.alertLimit;
    const stockClass = isLowStock ? "card-stock low-stock" : "card-stock";
    
    // Get emoji/character representation based on category for placeholder look
    const initialLetter = p.name.charAt(0);
    
    card.innerHTML = `
      <div class="product-image-box">
        <span>${initialLetter}</span>
        <span class="card-barcode-lbl">${p.barcode}</span>
      </div>
      <div class="product-details">
        <span class="product-title" title="${p.name}">${p.name}</span>
        <span class="product-category-lbl">${p.category}</span>
        <div class="product-price-row">
          <span class="card-price">${formatCurrency(p.price)}</span>
          <span class="${stockClass}">${p.stock} units</span>
        </div>
      </div>
    `;
    
    card.addEventListener("click", () => {
      addToCart(p);
    });
    
    gridContainer.appendChild(card);
  });
}

// Add product to cart logic
function addToCart(product) {
  // Check if stock is 0
  if (product.stock <= 0) {
    alert(`"${product.name}" is out of stock!`);
    return;
  }
  
  const existing = AppState.cart.find(item => item.product.id === product.id);
  if (existing) {
    if (existing.quantity >= product.stock) {
      alert(`Cannot add more. Only ${product.stock} units available in inventory.`);
      return;
    }
    existing.quantity++;
  } else {
    AppState.cart.push({ product, quantity: 1 });
  }
  
  renderCart();
}

// Render active checkout cart
function renderCart() {
  const cartList = select("cart-items-list");
  cartList.innerHTML = "";
  
  if (AppState.cart.length === 0) {
    cartList.innerHTML = `
      <div class="empty-cart-display">
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="9" y="21" r="1"></circle><circle cx="20" y="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
        <p>Cart is empty. Click items on the left or scan barcode to add.</p>
      </div>
    `;
    updateCartTotals(0, 0, 0, 0);
    return;
  }
  
  let subtotal = 0;
  
  AppState.cart.forEach((item, index) => {
    const row = document.createElement("div");
    row.className = "cart-row";
    
    const itemTotal = item.product.price * item.quantity;
    subtotal += itemTotal;
    
    row.innerHTML = `
      <div class="cart-row-details">
        <span class="cart-row-title" title="${item.product.name}">${item.product.name}</span>
        <span class="cart-row-price">${formatCurrency(item.product.price)} each</span>
      </div>
      <div class="cart-row-qty">
        <button class="qty-btn" onclick="updateCartItemQty(${index}, -1)">-</button>
        <span class="qty-val">${item.quantity}</span>
        <button class="qty-btn" onclick="updateCartItemQty(${index}, 1)">+</button>
      </div>
      <span class="cart-row-total">${formatCurrency(itemTotal)}</span>
      <button class="btn-remove-cart" onclick="removeCartItem(${index})" title="Remove item">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
      </button>
    `;
    cartList.appendChild(row);
  });
  
  // Calculate discount
  let discountAmount = 0;
  const discountVal = parseFloat(select("cart-discount-value").value) || 0;
  const discountType = select("cart-discount-type").value;
  
  if (discountType === "percent") {
    discountAmount = subtotal * (discountVal / 100);
  } else {
    discountAmount = discountVal;
  }
  
  // Cap discount to subtotal
  if (discountAmount > subtotal) discountAmount = subtotal;
  
  const taxableAmount = subtotal - discountAmount;
  
  // Calculate tax
  const taxRate = parseFloat(select("cart-tax-rate").value) || 0;
  const taxAmount = taxableAmount * taxRate;
  
  const grandTotal = taxableAmount + taxAmount;
  
  // Update state variables
  AppState.cartDiscount = { val: discountVal, type: discountType };
  AppState.cartTaxRate = taxRate;
  
  updateCartTotals(subtotal, discountAmount, taxAmount, grandTotal);
}

// Adjust quantity
window.updateCartItemQty = function(index, delta) {
  const item = AppState.cart[index];
  if (!item) return;
  
  const newQty = item.quantity + delta;
  if (newQty <= 0) {
    removeCartItem(index);
    return;
  }
  
  // Check stock limit
  if (newQty > item.product.stock) {
    alert(`Only ${item.product.stock} items left in stock.`);
    return;
  }
  
  item.quantity = newQty;
  renderCart();
};

// Remove cart item
window.removeCartItem = function(index) {
  AppState.cart.splice(index, 1);
  renderCart();
};

function updateCartTotals(sub, disc, tax, grand) {
  select("totals-subtotal").textContent = formatCurrency(sub);
  select("totals-discount").textContent = `-${formatCurrency(disc)}`;
  select("totals-tax").textContent = formatCurrency(tax);
  select("totals-grand").textContent = formatCurrency(grand);
}

/* ==========================================
   BARCODE SCANNER INJECTOR & SIMULATOR
   ========================================== */
function setupBarcodeHandlers() {
  const barInput = select("barcode-scan-input");
  
  barInput.addEventListener("keyup", (e) => {
    if (e.key === "Enter") {
      const code = barInput.value.trim();
      if (!code) return;
      
      const match = AppState.products.find(p => p.barcode === code);
      if (match) {
        addToCart(match);
        // Highlight indicator feedback
        barInput.style.borderColor = "var(--color-accent)";
        setTimeout(() => barInput.style.borderColor = "var(--border-color)", 400);
      } else {
        // Visual warning shake/color feedback
        barInput.style.borderColor = "var(--color-danger)";
        setTimeout(() => barInput.style.borderColor = "var(--border-color)", 400);
        alert(`SKU Barcode "${code}" not found in inventory.`);
      }
      barInput.value = "";
    }
  });
  
  // Camera scanner simulator handlers
  const simCamBtn = select("camera-scan-simulate-btn");
  const camModal = select("camera-scan-modal");
  const closeCamBtn = select("close-scanner-modal-btn");
  
  if (simCamBtn && camModal) {
    simCamBtn.addEventListener("click", () => {
      // Build options inside viewfinder grid
      const grid = select("scanner-sim-grid");
      grid.innerHTML = "";
      
      AppState.products.forEach(p => {
        const itemBox = document.createElement("div");
        itemBox.className = "scanner-sim-card";
        itemBox.innerHTML = `
          <div>${p.name}</div>
          <div style="font-family: monospace; font-size: 0.6rem; margin-top: 4px; color: var(--text-muted);">${p.barcode}</div>
        `;
        itemBox.addEventListener("click", () => {
          camModal.classList.remove("active");
          addToCart(p);
        });
        grid.appendChild(itemBox);
      });
      
      camModal.classList.add("active");
    });
    
    closeCamBtn.addEventListener("click", () => {
      camModal.classList.remove("active");
    });
  }
}

/* ==========================================
   CHECKOUT MODAL POPUP & INVOICE FLOW
   ========================================== */
function setupCheckoutHandlers() {
  const checkoutBtn = select("checkout-process-btn");
  const checkoutModal = select("checkout-modal");
  const closeCheckoutBtn = select("close-checkout-modal-btn");
  const cancelCheckoutBtn = select("cancel-checkout-modal-btn");
  const confirmPaymentBtn = select("confirm-payment-complete-btn");
  
  checkoutBtn.addEventListener("click", () => {
    if (AppState.cart.length === 0) {
      alert("Your cart is empty. Cannot checkout.");
      return;
    }
    
    // Calculate final parameters
    let subtotal = 0;
    AppState.cart.forEach(item => {
      subtotal += item.product.price * item.quantity;
    });
    
    let discount = 0;
    if (AppState.cartDiscount.type === "percent") {
      discount = subtotal * (AppState.cartDiscount.val / 100);
    } else {
      discount = AppState.cartDiscount.val;
    }
    if (discount > subtotal) discount = subtotal;
    
    const taxable = subtotal - discount;
    const tax = taxable * AppState.cartTaxRate;
    const grandTotal = taxable + tax;
    
    AppState.activeCheckoutOrder = {
      subtotal,
      discount,
      tax,
      grandTotal
    };
    
    // Populate Modal Summary details
    const breakdown = select("checkout-breakdown-details");
    
    let itemsLines = "";
    AppState.cart.forEach(item => {
      itemsLines += `
        <div class="ch-item-line">
          <span>${item.product.name} (x${item.quantity})</span>
          <span>${formatCurrency(item.product.price * item.quantity)}</span>
        </div>
      `;
    });
    
    breakdown.innerHTML = `
      <div class="ch-items-scroller">
        ${itemsLines}
      </div>
      <div class="ch-row" style="margin-top: 10px;">
        <span>Subtotal</span>
        <span>${formatCurrency(subtotal)}</span>
      </div>
      <div class="ch-row">
        <span>Discount Applied</span>
        <span class="discount-text">-${formatCurrency(discount)}</span>
      </div>
      <div class="ch-row">
        <span>Tax (GST)</span>
        <span>${formatCurrency(tax)}</span>
      </div>
      <div class="ch-total-row">
        <span>Grand Total Due</span>
        <span>${formatCurrency(grandTotal)}</span>
      </div>
    `;
    
    // Setup Cash Tender defaults
    select("cash-tendered-val").value = Math.ceil(grandTotal);
    updateCashTenderCalculations();
    
    // Quick cash helper suggestions
    const helpersBox = select("quick-cash-helpers-container");
    helpersBox.innerHTML = "";
    const suggestValues = [
      Math.ceil(grandTotal),
      Math.ceil(grandTotal / 10) * 10,
      Math.ceil(grandTotal / 50) * 50,
      Math.ceil(grandTotal / 100) * 100
    ];
    // filter duplicates
    const uniqueSuggests = [...new Set(suggestValues)];
    uniqueSuggests.forEach(val => {
      const helperBtn = document.createElement("button");
      helperBtn.className = "cash-helper-btn";
      helperBtn.textContent = `₹${val}`;
      helperBtn.addEventListener("click", () => {
        select("cash-tendered-val").value = val;
        updateCashTenderCalculations();
      });
      helpersBox.appendChild(helperBtn);
    });
    
    checkoutModal.classList.add("active");
  });
  
  // Close triggers
  const hideModal = () => checkoutModal.classList.remove("active");
  closeCheckoutBtn.addEventListener("click", hideModal);
  cancelCheckoutBtn.addEventListener("click", hideModal);
  
  // Payment Mode toggle button handler
  const payButtons = selectAll(".pay-method-btn");
  payButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      payButtons.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      
      const method = btn.getAttribute("data-method");
      AppState.activePaymentMethod = method;
      
      const cashBlock = select("cash-tendered-block");
      if (method === "Cash") {
        cashBlock.style.display = "block";
      } else {
        cashBlock.style.display = "none";
      }
    });
  });
  
  // Cash Tendered keyup change listener
  select("cash-tendered-val").addEventListener("input", updateCashTenderCalculations);
  
  // Finalize complete click
  confirmPaymentBtn.addEventListener("click", () => {
    finalizeCheckoutTransaction();
  });
}

function updateCashTenderCalculations() {
  if (!AppState.activeCheckoutOrder) return;
  
  const grandTotal = AppState.activeCheckoutOrder.grandTotal;
  const cashReceived = parseFloat(select("cash-tendered-val").value) || 0;
  const change = cashReceived - grandTotal;
  
  const displayVal = select("cash-change-val");
  displayVal.textContent = formatCurrency(Math.max(change, 0));
  
  if (change < 0 && AppState.activePaymentMethod === "Cash") {
    displayVal.style.color = "var(--color-danger)";
    select("confirm-payment-complete-btn").disabled = true;
  } else {
    displayVal.style.color = "var(--color-accent)";
    select("confirm-payment-complete-btn").disabled = false;
  }
}

// Complete the invoice process and save
function finalizeCheckoutTransaction() {
  if (!AppState.activeCheckoutOrder) return;
  
  const cart = AppState.cart;
  const products = AppState.products;
  const orders = AppState.orders;
  
  // 1. Decrement Stock in Products database
  cart.forEach(item => {
    const storeItem = products.find(p => p.id === item.product.id);
    if (storeItem) {
      storeItem.stock = Math.max(storeItem.stock - item.quantity, 0);
    }
  });
  // Update local Hive storage
  Hive.set("products", products);
  
  // 2. Generate new Invoice Record ID
  const today = new Date();
  const dateStr = today.toISOString().split('T')[0].replace(/-/g, '');
  const serial = String(orders.length + 1001);
  const invoiceId = `KM-${dateStr}-${serial}`;
  
  const newOrder = {
    id: invoiceId,
    timestamp: today.toISOString(),
    items: cart.map(item => ({
      name: item.product.name,
      barcode: item.product.barcode,
      qty: item.quantity,
      price: item.product.price
    })),
    subtotal: AppState.activeCheckoutOrder.subtotal,
    discount: AppState.activeCheckoutOrder.discount,
    tax: AppState.activeCheckoutOrder.tax,
    grandTotal: AppState.activeCheckoutOrder.grandTotal,
    paymentMethod: AppState.activePaymentMethod
  };
  
  orders.push(newOrder);
  Hive.set("orders", orders);
  
  // 3. Close payment modal
  select("checkout-modal").classList.remove("active");
  
  // 4. Reset checkout cart state
  AppState.cart = [];
  select("cart-discount-value").value = "0";
  renderCart();
  
  // 5. Open Thermal Receipt screen immediately
  openThermalReceiptPreview(newOrder);
}

/* ==========================================
   RECEIPT SIMULATOR & COMPONENT PRINTER
   ========================================== */
function openThermalReceiptPreview(order) {
  const receiptDoc = select("thermal-receipt-doc");
  const shop = AppState.shop;
  
  const d = new Date(order.timestamp);
  const formattedDate = d.toLocaleDateString() + " " + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  
  let itemRows = "";
  order.items.forEach(item => {
    itemRows += `
      <div class="receipt-item-row">
        <div class="receipt-item-name">${item.name}</div>
        <div class="receipt-item-details">${formatCurrency(item.price)}</div>
        <div class="receipt-item-qty">x${item.qty}</div>
        <div class="receipt-item-subtotal">${formatCurrency(item.price * item.qty)}</div>
      </div>
    `;
  });
  
  receiptDoc.innerHTML = `
    <div class="receipt-header">
      <div class="receipt-shop-name">${shop.name}</div>
      <div>${shop.address}</div>
      <div>Ph: ${shop.phone}</div>
      <div>GSTIN: ${shop.gst}</div>
    </div>
    
    <div class="receipt-divider"></div>
    
    <div class="receipt-meta-row">
      <span>Invoice: ${order.id}</span>
    </div>
    <div class="receipt-meta-row">
      <span>Date: ${formattedDate}</span>
    </div>
    <div class="receipt-meta-row">
      <span>Mode: ${order.paymentMethod}</span>
    </div>
    
    <div class="receipt-divider"></div>
    
    <div class="receipt-items-table">
      <div class="receipt-item-row head">
        <span>Item Name</span>
        <span>Price</span>
        <span style="text-align: center;">Qty</span>
        <span style="text-align: right;">Total</span>
      </div>
      ${itemRows}
    </div>
    
    <div class="receipt-divider"></div>
    
    <div class="receipt-total-block">
      <div class="receipt-total-row">
        <span>Subtotal:</span>
        <span>${formatCurrency(order.subtotal)}</span>
      </div>
      <div class="receipt-total-row">
        <span>Discount:</span>
        <span class="discount-text">-${formatCurrency(order.discount)}</span>
      </div>
      <div class="receipt-total-row">
        <span>CGST/SGST (Tax):</span>
        <span>${formatCurrency(order.tax)}</span>
      </div>
      <div class="receipt-total-row bold">
        <span>NET AMOUNT:</span>
        <span>${formatCurrency(order.grandTotal)}</span>
      </div>
    </div>
    
    <div class="receipt-footer">
      <p>${shop.footer}</p>
      <p style="margin-top: 10px; font-size: 0.65rem; color: #94a3b8;">Printed on 80mm roll POS</p>
    </div>
  `;
  
  // Set printer connected text toast
  const toastText = select("printer-toast-text");
  const printer = AppState.printer;
  if (printer.connected) {
    toastText.textContent = `Bluetooth Thermal Printer connected (${printer.width}mm)`;
    select("printer-toast-indicator").style.opacity = "1";
  } else {
    toastText.textContent = "Virtual Printer Offline - Styled System Print Mode";
  }
  
  // Open receipt preview modal
  select("receipt-modal").classList.add("active");
}

function setupReceiptModalHandlers() {
  const closeBtn = select("close-receipt-preview-btn");
  const systemPrintBtn = select("action-trigger-system-print");
  const modal = select("receipt-modal");
  
  closeBtn.addEventListener("click", () => {
    modal.classList.remove("active");
    // Force refresh cache to push updates to current view (e.g. catalog stock changes)
    onViewChanged(AppState.currentView);
  });
  
  systemPrintBtn.addEventListener("click", () => {
    // Open system native print dialog formatted for thermal receipt
    window.print();
  });
}

// Display receipt view from History link
window.viewHistoricalInvoice = function(invoiceId) {
  const match = AppState.orders.find(o => o.id === invoiceId);
  if (match) {
    openThermalReceiptPreview(match);
  } else {
    alert(`Invoice ${invoiceId} not found.`);
  }
};

/* ==========================================
   VIEW LOGIC: PRODUCT INVENTORY CRUD
   ========================================== */
let activeInventoryFormMode = "add"; // or 'edit'

function renderInventoryTable() {
  const products = AppState.products;
  const searchVal = select("inventory-search").value.toLowerCase();
  const catFilter = select("inventory-filter-category").value;
  const stockFilter = select("inventory-filter-stock").value;
  
  // Update category select list values
  const categories = [...new Set(products.map(p => p.category))];
  const catSelect = select("inventory-filter-category");
  // Keep first 'all' option, clear rest
  catSelect.options.length = 1;
  categories.forEach(cat => {
    const opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    if (cat === catFilter) opt.selected = true;
    catSelect.appendChild(opt);
  });
  
  // Apply filtering rules
  const filtered = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchVal) || p.barcode.includes(searchVal);
    const matchesCategory = catFilter === "all" || p.category === catFilter;
    let matchesStock = true;
    if (stockFilter === "low") {
      matchesStock = p.stock <= p.alertLimit;
    } else if (stockFilter === "instock") {
      matchesStock = p.stock > p.alertLimit;
    }
    return matchesSearch && matchesCategory && matchesStock;
  });
  
  const tbody = select("inventory-table-rows");
  tbody.innerHTML = "";
  
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--text-muted); padding: 32px 0;">No inventory records match filters.</td></tr>`;
    return;
  }
  
  filtered.forEach(p => {
    const isLowStock = p.stock <= p.alertLimit;
    const isOutOfStock = p.stock === 0;
    
    let stockBadge = `<span class="badge badge-success">In Stock</span>`;
    if (isOutOfStock) {
      stockBadge = `<span class="badge badge-danger">Out of Stock</span>`;
    } else if (isLowStock) {
      stockBadge = `<span class="badge badge-warning">Low Stock</span>`;
    }
    
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td style="font-family: monospace;">${p.barcode}</td>
      <td class="table-bold-total">${p.name}</td>
      <td>${p.category}</td>
      <td>${formatCurrency(p.price)}</td>
      <td class="${isLowStock ? 'warning-text font-bold' : ''}">${p.stock} units</td>
      <td>${stockBadge}</td>
      <td>
        <div class="action-buttons">
          <button class="btn-table-action edit" onclick="openEditProductModal('${p.id}')" title="Edit Item Details">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
          </button>
          <button class="btn-table-action delete" onclick="deleteProductItem('${p.id}')" title="Delete Product">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function setupInventoryCrudHandlers() {
  const modal = select("product-modal");
  const form = select("product-form");
  const openBtn = select("open-add-product-btn");
  const closeBtn = select("close-product-modal-btn");
  const cancelBtn = select("cancel-product-modal-btn");
  const genSkuBtn = select("gen-barcode-btn");
  
  // Search inputs search event bindings
  select("inventory-search").addEventListener("input", renderInventoryTable);
  select("inventory-filter-category").addEventListener("change", renderInventoryTable);
  select("inventory-filter-stock").addEventListener("change", renderInventoryTable);
  
  // Dialog Open Action
  openBtn.addEventListener("click", () => {
    activeInventoryFormMode = "add";
    select("product-modal-title").textContent = "Add New Inventory Product";
    form.reset();
    select("product-id-field").value = "";
    modal.classList.add("active");
  });
  
  // Close Triggers
  const hideModal = () => modal.classList.remove("active");
  closeBtn.addEventListener("click", hideModal);
  cancelBtn.addEventListener("click", hideModal);
  
  // SKU/Barcode Generator helper
  genSkuBtn.addEventListener("click", () => {
    const randomBar = "890" + Math.floor(100000 + Math.random() * 900000);
    select("product-barcode-field").value = randomBar;
  });
  
  // Form Submit Action
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    
    const products = AppState.products;
    const name = select("product-name-field").value.trim();
    const barcode = select("product-barcode-field").value.trim();
    const category = select("product-category-field").value.trim();
    const price = parseFloat(select("product-price-field").value) || 0;
    const stock = parseInt(select("product-stock-field").value) || 0;
    const alertLimit = parseInt(select("product-alert-field").value) || 0;
    
    if (activeInventoryFormMode === "add") {
      // Check duplicate barcode
      const duplicate = products.find(p => p.barcode === barcode);
      if (duplicate) {
        alert(`Duplicate Barcode Error: SKU "${barcode}" already mapped to product: "${duplicate.name}".`);
        return;
      }
      
      const newProduct = {
        id: String(Date.now()),
        name,
        barcode,
        category,
        price,
        stock,
        alertLimit
      };
      products.push(newProduct);
    } else {
      const editId = select("product-id-field").value;
      const target = products.find(p => p.id === editId);
      if (target) {
        // Verify barcode uniqueness if changed
        if (target.barcode !== barcode) {
          const duplicate = products.find(p => p.barcode === barcode && p.id !== editId);
          if (duplicate) {
            alert(`Duplicate Barcode Error: SKU "${barcode}" already mapped to product: "${duplicate.name}".`);
            return;
          }
        }
        
        target.name = name;
        target.barcode = barcode;
        target.category = category;
        target.price = price;
        target.stock = stock;
        target.alertLimit = alertLimit;
      }
    }
    
    Hive.set("products", products);
    hideModal();
    AppState.refreshCache();
    renderInventoryTable();
  });
}

// Expose Edit & Delete handlers to Window context
window.openEditProductModal = function(id) {
  activeInventoryFormMode = "edit";
  select("product-modal-title").textContent = "Edit Product Details";
  
  const product = AppState.products.find(p => p.id === id);
  if (!product) return;
  
  select("product-id-field").value = product.id;
  select("product-name-field").value = product.name;
  select("product-barcode-field").value = product.barcode;
  select("product-category-field").value = product.category;
  select("product-price-field").value = product.price;
  select("product-stock-field").value = product.stock;
  select("product-alert-field").value = product.alertLimit;
  
  select("product-modal").classList.add("active");
};

window.deleteProductItem = function(id) {
  const match = AppState.products.find(p => p.id === id);
  if (!match) return;
  
  const confirmDel = confirm(`Are you sure you want to permanently delete "${match.name}" from inventory?`);
  if (confirmDel) {
    const updated = AppState.products.filter(p => p.id !== id);
    Hive.set("products", updated);
    AppState.refreshCache();
    renderInventoryTable();
  }
};

/* ==========================================
   VIEW LOGIC: SALES HISTORY INVOICES
   ========================================== */
function renderSalesHistoryTable() {
  const orders = AppState.orders;
  const searchVal = select("history-search").value.toLowerCase();
  const payFilter = select("history-filter-payment").value;
  
  const filtered = orders.filter(o => {
    const matchesSearch = o.id.toLowerCase().includes(searchVal);
    const matchesPayment = payFilter === "all" || o.paymentMethod === payFilter;
    return matchesSearch && matchesPayment;
  });
  
  const tbody = select("history-table-rows");
  tbody.innerHTML = "";
  
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: var(--text-muted); padding: 32px 0;">No invoice records match filters.</td></tr>`;
    return;
  }
  
  [...filtered].reverse().forEach(o => {
    const d = new Date(o.timestamp);
    const dateStr = d.toLocaleDateString() + " " + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const itemsText = o.items.map(item => `${item.name} (${item.qty}x)`).join(", ");
    
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td style="font-family: monospace; font-weight: 600;">${o.id}</td>
      <td>${dateStr}</td>
      <td style="max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${itemsText}">${itemsText}</td>
      <td class="discount-text">-${formatCurrency(o.discount)}</td>
      <td>${formatCurrency(o.tax)}</td>
      <td class="table-bold-total">${formatCurrency(o.grandTotal)}</td>
      <td><span class="badge ${getPayMethodBadgeClass(o.paymentMethod)}">${o.paymentMethod}</span></td>
      <td>
        <button class="btn-table-action print" onclick="viewHistoricalInvoice('${o.id}')" title="Re-Print Ticket">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function setupHistoryHandlers() {
  select("history-search").addEventListener("input", renderSalesHistoryTable);
  select("history-filter-payment").addEventListener("change", renderSalesHistoryTable);
  
  const viewAllBtn = select("dash-view-all-orders");
  if (viewAllBtn) {
    viewAllBtn.addEventListener("click", () => {
      select("nav-history").click();
    });
  }
}

/* ==========================================
   VIEW LOGIC: SETTINGS CONFIGURATION
   ========================================== */
function populateSettingsForm() {
  const shop = AppState.shop;
  const printer = AppState.printer;
  
  select("shop-name").value = shop.name;
  select("shop-address").value = shop.address;
  select("shop-phone").value = shop.phone;
  select("shop-gst").value = shop.gst;
  select("receipt-footer").value = shop.footer;
  
  select("printer-paper-width").value = printer.width;
  select("printer-connect-type").value = printer.type;
  
  updatePrinterConnectionUI(printer.connected);
}

function updatePrinterConnectionUI(connected) {
  const gauge = select("printer-gauge-node");
  const gaugeText = select("printer-status-text");
  const toggleBtn = select("btn-toggle-printer-connection");
  
  if (connected) {
    gauge.className = "status-gauge connected";
    gaugeText.textContent = "Thermal Printer Online";
    toggleBtn.textContent = "Disconnect";
    toggleBtn.className = "btn btn-outline btn-connection";
  } else {
    gauge.className = "status-gauge offline";
    gaugeText.textContent = "Printer Offline";
    toggleBtn.textContent = "Connect Printer";
    toggleBtn.className = "btn btn-primary btn-connection";
  }
}

function setupSettingsHandlers() {
  const shopForm = select("settings-shop-form");
  shopForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const updated = {
      name: select("shop-name").value.trim(),
      address: select("shop-address").value.trim(),
      phone: select("shop-phone").value.trim(),
      gst: select("shop-gst").value.trim(),
      footer: select("receipt-footer").value.trim()
    };
    Hive.set("shop_settings", updated);
    AppState.refreshCache();
    alert("Shop Profile settings saved successfully! Receipt header updated.");
  });
  
  const togglePrinterBtn = select("btn-toggle-printer-connection");
  togglePrinterBtn.addEventListener("click", () => {
    const current = AppState.printer.connected;
    const width = select("printer-paper-width").value;
    const type = select("printer-connect-type").value;
    
    const updated = {
      connected: !current,
      width,
      type
    };
    
    Hive.set("printer_settings", updated);
    AppState.refreshCache();
    updatePrinterConnectionUI(!current);
  });
  
  const testPrintBtn = select("btn-test-print-receipt");
  testPrintBtn.addEventListener("click", () => {
    const testOrder = {
      id: "TEST-INVOICE-POS",
      timestamp: new Date().toISOString(),
      items: [
        { name: "Demo Product Line A", barcode: "111111", qty: 1, price: 150.00 },
        { name: "Demo Product Line B", barcode: "222222", qty: 2, price: 40.00 }
      ],
      subtotal: 230.00,
      discount: 10.00,
      tax: 39.60,
      grandTotal: 259.60,
      paymentMethod: "Cash"
    };
    openThermalReceiptPreview(testOrder);
  });
  
  const resetDbBtn = select("btn-clear-databases");
  resetDbBtn.addEventListener("click", () => {
    const verify = confirm("Caution: This will clear all products, settings and checkouts history, restoring default seed configurations. Proceed?");
    if (verify) {
      Hive.clear();
      dbInitialize();
      AppState.refreshCache();
      alert("Database reset successfully!");
      onViewChanged(AppState.currentView);
    }
  });
}

/* ==========================================
   INITIALIZATION TRIGGER ENTRYPOINT
   ========================================== */
document.addEventListener("DOMContentLoaded", () => {
  startClock();
  setupNavigation();
  setupBarcodeHandlers();
  setupCheckoutHandlers();
  setupReceiptModalHandlers();
  setupInventoryCrudHandlers();
  setupHistoryHandlers();
  setupSettingsHandlers();
  
  renderDashboard();
});
