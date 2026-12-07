const STATE = {
  rawData: [],
  filteredData: [],
  currency: localStorage.getItem("pulse_currency") || "usd",
  theme: localStorage.getItem("pulse_theme") || "light",
  searchQuery: "",
  trendFilter: "all",
  sortBy: "market_cap_rank-asc",
  lastFetched: null,
  charts: {
    marketCap: null,
    priceChange: null,
  },
};

const CURRENCY_SYMBOLS = {
  usd: "$",
  eur: "€",
  inr: "₹",
};

// DOM References
const DOM = {
  sidebar: document.getElementById("sidebar"),
  openSidebarBtn: document.getElementById("openSidebarBtn"),
  closeSidebarBtn: document.getElementById("closeSidebarBtn"),
  currencySelect: document.getElementById("currencySelect"),
  themeToggleBtn: document.getElementById("themeToggleBtn"),
  themeIcon: document.getElementById("themeIcon"),
  refreshBtn: document.getElementById("refreshBtn"),
  refreshIcon: document.getElementById("refreshIcon"),
  loadingBar: document.getElementById("loadingBar"),
  errorBanner: document.getElementById("errorBanner"),
  errorMessage: document.getElementById("errorMessage"),
  retryBtn: document.getElementById("retryBtn"),
  apiStatusDot: document.getElementById("apiStatusDot"),
  apiStatusText: document.getElementById("apiStatusText"),
  lastUpdated: document.getElementById("lastUpdated"),

  // KPI Elements
  kpiMarketCap: document.getElementById("kpiMarketCap"),
  kpiVolume: document.getElementById("kpiVolume"),
  kpiTopGainer: document.getElementById("kpiTopGainer"),
  kpiTopGainerChange: document.getElementById("kpiTopGainerChange"),
  kpiAvgChange: document.getElementById("kpiAvgChange"),
  kpiAssetCount: document.getElementById("kpiAssetCount"),

  // Table & Filter Elements
  searchInput: document.getElementById("searchInput"),
  clearSearchBtn: document.getElementById("clearSearchBtn"),
  trendFilter: document.getElementById("trendFilter"),
  sortSelect: document.getElementById("sortSelect"),
  tableBody: document.getElementById("tableBody"),
  recordCountBadge: document.getElementById("recordCountBadge"),
  emptyState: document.getElementById("emptyState"),
  resetFiltersBtn: document.getElementById("resetFiltersBtn"),

  // Toast
  toast: document.getElementById("toast"),
  toastMessage: document.getElementById("toastMessage"),
};

// Initialization
document.addEventListener("DOMContentLoaded", () => {
  applyTheme(STATE.theme);
  DOM.currencySelect.value = STATE.currency;
  bindEvents();
  loadCachedData();
  fetchMarketData();
});

function bindEvents() {
  // Mobile Sidebar Navigation
  DOM.openSidebarBtn.addEventListener("click", () => DOM.sidebar.classList.add("open"));
  DOM.closeSidebarBtn.addEventListener("click", () => DOM.sidebar.classList.remove("open"));

  document.querySelectorAll(".nav-item").forEach((link) => {
    link.addEventListener("click", () => {
      document.querySelectorAll(".nav-item").forEach((el) => el.classList.remove("active"));
      link.classList.add("active");
      DOM.sidebar.classList.remove("open");
    });
  });

  // Theme & Currency
  DOM.themeToggleBtn.addEventListener("click", toggleTheme);
  DOM.currencySelect.addEventListener("change", (e) => {
    STATE.currency = e.target.value;
    localStorage.setItem("pulse_currency", STATE.currency);
    fetchMarketData();
  });

  // Refresh & Retry
  DOM.refreshBtn.addEventListener("click", () => fetchMarketData(true));
  DOM.retryBtn.addEventListener("click", () => fetchMarketData(true));

  // Search, Filter, and Sort
  DOM.searchInput.addEventListener("input", (e) => {
    STATE.searchQuery = e.target.value.trim().toLowerCase();
    DOM.clearSearchBtn.classList.toggle("hidden", !STATE.searchQuery);
    processAndRender();
  });

  DOM.clearSearchBtn.addEventListener("click", () => {
    DOM.searchInput.value = "";
    STATE.searchQuery = "";
    DOM.clearSearchBtn.classList.add("hidden");
    processAndRender();
  });

  DOM.trendFilter.addEventListener("change", (e) => {
    STATE.trendFilter = e.target.value;
    processAndRender();
  });

  DOM.sortSelect.addEventListener("change", (e) => {
    STATE.sortBy = e.target.value;
    processAndRender();
  });

  // Table Column Header Sorting
  document.querySelectorAll("th.sortable").forEach((th) => {
    th.addEventListener("click", () => {
      const field = th.dataset.sort;
      const [currentField, currentDir] = STATE.sortBy.split("-");
      const nextDir = currentField === field && currentDir === "desc" ? "asc" : "desc";
      STATE.sortBy = `${field}-${nextDir}`;
      DOM.sortSelect.value = STATE.sortBy;
      processAndRender();
    });
  });

  // Reset Filters
  DOM.resetFiltersBtn.addEventListener("click", () => {
    DOM.searchInput.value = "";
    STATE.searchQuery = "";
    STATE.trendFilter = "all";
    STATE.sortBy = "market_cap_rank-asc";
    DOM.trendFilter.value = "all";
    DOM.sortSelect.value = "market_cap_rank-asc";
    DOM.clearSearchBtn.classList.add("hidden");
    processAndRender();
  });
}

// Theme & Local Storage Helpers
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  DOM.themeIcon.className = theme === "dark" ? "fa-solid fa-sun" : "fa-solid fa-moon";
  if (STATE.rawData.length) renderCharts(STATE.rawData);
}
function toggleTheme() {
  STATE.theme = STATE.theme === "light" ? "dark" : "light";
  localStorage.setItem("pulse_theme", STATE.theme);
  applyTheme(STATE.theme);
}
function loadCachedData() {
  const cached = localStorage.getItem(`pulse_cache_${STATE.currency}`);
  if (!cached) return;

  try {
    const parsed = JSON.parse(cached);
    if (Array.isArray(parsed.data) && parsed.data.length > 0) {
      STATE.rawData = parsed.data;
      STATE.lastFetched = parsed.timestamp;
      DOM.lastUpdated.textContent = `${formatTimestamp(parsed.timestamp)} (Cached)`;
      processAndRender();
    }
  } catch {
    localStorage.removeItem(`pulse_cache_${STATE.currency}`);
  }
}

// REST API Fetching (Async / Await)
async function fetchMarketData(isManual = false) {
  setLoadingState(true);
  hideError();

  const endpoint = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=${STATE.currency}&order=market_cap_desc&per_page=25&page=1&sparkline=false&price_change_percentage=24h`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const response = await fetch(endpoint, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: API rate limit or server issue`);
    }

    const data = await response.json();
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error("Invalid JSON payload received from API.");
    }

    STATE.rawData = data;
    STATE.lastFetched = new Date().toISOString();

    // Persist snapshot in Local Storage
    localStorage.setItem(
      `pulse_cache_${STATE.currency}`,
      JSON.stringify({ data: STATE.rawData, timestamp: STATE.lastFetched })
    );

    updateApiStatus(true);
    DOM.lastUpdated.textContent = formatTimestamp(STATE.lastFetched);
    processAndRender();

    if (isManual) showToast("Dashboard synchronized with live API");
  } catch (error) {
    console.error("API Fetch Error:", error);
    updateApiStatus(false);

    if (STATE.rawData.length > 0) {
      showError(`Live sync failed (${error.message}). Displaying cached records.`);
    } else {
      showError(`Unable to fetch live API data (${error.message}). Loaded offline sample dataset.`);
      STATE.rawData = getFallbackData();
      STATE.lastFetched = new Date().toISOString();
      DOM.lastUpdated.textContent = `${formatTimestamp(STATE.lastFetched)} (Fallback)`;
      processAndRender();
    }
  } finally {
    setLoadingState(false);
  }
}

function setLoadingState(isLoading) {
  DOM.loadingBar.classList.toggle("hidden", !isLoading);
  DOM.refreshIcon.classList.toggle("spin", isLoading);
  DOM.refreshBtn.disabled = isLoading;
}

function updateApiStatus(isOnline) {
  DOM.apiStatusDot.className = `status-dot ${isOnline ? "online" : "offline"}`;
  DOM.apiStatusText.textContent = isOnline ? "API Connected" : "API Degraded";
}

function showError(msg) {
  DOM.errorMessage.textContent = msg;
  DOM.errorBanner.classList.remove("hidden");
}

function hideError() {
  DOM.errorBanner.classList.add("hidden");
}

function showToast(message) {
  DOM.toastMessage.textContent = message;
  DOM.toast.classList.add("show");
  setTimeout(() => DOM.toast.classList.remove("show"), 3000);
}

// Data Processing Pipeline (Filter & Sort)
function processAndRender() {
  const [sortField, sortDirection] = STATE.sortBy.split("-");

  // 1. Filter by search query & 24h trend
  const filtered = STATE.rawData.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(STATE.searchQuery) ||
      item.symbol.toLowerCase().includes(STATE.searchQuery);

    const change = item.price_change_percentage_24h ?? 0;
    const matchesTrend =
      STATE.trendFilter === "all" ||
      (STATE.trendFilter === "gainers" && change >= 0) ||
      (STATE.trendFilter === "losers" && change < 0);

    return matchesSearch && matchesTrend;
  });

  // 2. Sort filtered array
  filtered.sort((a, b) => {
    const valA = a[sortField] ?? 0;
    const valB = b[sortField] ?? 0;

    if (typeof valA === "string") {
      return sortDirection === "asc" ? valA.localeCompare(valB) : valB.localeCompare(valA);
    }
    return sortDirection === "asc" ? valA - valB : valB - valA;
  });

  STATE.filteredData = filtered;

  updateKPIs(STATE.rawData);
  renderCharts(STATE.rawData);
  renderTable(STATE.filteredData);
}

// KPI Metrics Calculation (Array.reduce)
function updateKPIs(data) {
  if (!data.length) return;

  const totalMarketCap = data.reduce((sum, coin) => sum + (coin.market_cap || 0), 0);
  const totalVolume = data.reduce((sum, coin) => sum + (coin.total_volume || 0), 0);
  const avgChange =
    data.reduce((sum, coin) => sum + (coin.price_change_percentage_24h || 0), 0) / data.length;

  const topGainer = [...data].sort(
    (a, b) => (b.price_change_percentage_24h || 0) - (a.price_change_percentage_24h || 0)
  )[0];

  DOM.kpiMarketCap.textContent = formatCompactCurrency(totalMarketCap);
  DOM.kpiVolume.textContent = formatCompactCurrency(totalVolume);

  DOM.kpiTopGainer.textContent = `${topGainer.name} (${topGainer.symbol.toUpperCase()})`;
  const gainerPct = (topGainer.price_change_percentage_24h || 0).toFixed(2);
  DOM.kpiTopGainerChange.innerHTML = `<i class="fa-solid fa-caret-up"></i> +${gainerPct}% in 24h`;

  DOM.kpiAvgChange.textContent = `${avgChange >= 0 ? "+" : ""}${avgChange.toFixed(2)}%`;
  DOM.kpiAvgChange.className = `kpi-value ${avgChange >= 0 ? "positive" : "negative"}`;
  DOM.kpiAssetCount.textContent = `Tracking ${data.length} live endpoints`;
}

// Chart.js Visualizations
function renderCharts(data) {
  const top8 = [...data]
    .sort((a, b) => (b.market_cap || 0) - (a.market_cap || 0))
    .slice(0, 8);

  const labels = top8.map((c) => c.symbol.toUpperCase());
  const marketCaps = top8.map((c) => c.market_cap);
  const changes = top8.map((c) => Number((c.price_change_percentage_24h || 0).toFixed(2)));

  const isDark = STATE.theme === "dark";
  const gridColor = isDark ? "rgba(148, 163, 184, 0.12)" : "rgba(15, 23, 42, 0.08)";
  const textColor = isDark ? "#94a3b8" : "#475569";

  // Destroy existing instances before redrawing
  if (STATE.charts.marketCap) STATE.charts.marketCap.destroy();
  if (STATE.charts.priceChange) STATE.charts.priceChange.destroy();

  // 1. Market Cap Bar Chart
  const ctxCap = document.getElementById("marketCapChart").getContext("2d");
  STATE.charts.marketCap = new Chart(ctxCap, {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: `Market Cap (${STATE.currency.toUpperCase()})`,
          data: marketCaps,
          backgroundColor: "#3b82f6",
          borderRadius: 6,
          maxBarThickness: 38,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => ` ${formatCompactCurrency(ctx.raw)}`,
          },
        },
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: textColor } },
        y: {
          grid: { color: gridColor },
          ticks: {
            color: textColor,
            callback: (val) => formatCompactCurrency(val),
          },
        },
      },
    },
  });

  // 2. 24h Volatility Line Chart
  const ctxChange = document.getElementById("priceChangeChart").getContext("2d");
  STATE.charts.priceChange = new Chart(ctxChange, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "24h Change (%)",
          data: changes,
          borderColor: "#10b981",
          backgroundColor: "rgba(16, 185, 129, 0.14)",
          borderWidth: 2.5,
          pointBackgroundColor: changes.map((v) => (v >= 0 ? "#10b981" : "#ef4444")),
          pointRadius: 5,
          tension: 0.35,
          fill: true,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => ` ${ctx.raw >= 0 ? "+" : ""}${ctx.raw}%`,
          },
        },
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: textColor } },
        y: {
          grid: { color: gridColor },
          ticks: {
            color: textColor,
            callback: (val) => `${val}%`,
          },
        },
      },
    },
  });
}

// Dynamic Table Rendering
function renderTable(records) {
  DOM.recordCountBadge.textContent = `${records.length} record${records.length === 1 ? "" : "s"}`;

  if (records.length === 0) {
    DOM.tableBody.innerHTML = "";
    DOM.emptyState.classList.remove("hidden");
    return;
  }

  DOM.emptyState.classList.add("hidden");

  DOM.tableBody.innerHTML = records
    .map((coin) => {
      const change = coin.price_change_percentage_24h ?? 0;
      const isPositive = change >= 0;
      const trendIcon = isPositive ? "fa-arrow-trend-up" : "fa-arrow-trend-down";
      const syncTime = coin.last_updated ? formatTimeOnly(coin.last_updated) : "Live";

      return `
        <tr>
          <td><strong>${coin.market_cap_rank ?? "-"}</strong></td>
          <td>
            <div class="asset-cell">
              <img src="${coin.image}" alt="${coin.name}" class="asset-logo" loading="lazy" />
              <div>
                <span class="asset-name">${coin.name}</span>
                <span class="asset-symbol">${coin.symbol}</span>
              </div>
            </div>
          </td>
          <td class="text-right"><strong>${formatCurrency(coin.current_price)}</strong></td>
          <td class="text-right">
            <span class="trend-pill ${isPositive ? "up" : "down"}">
              <i class="fa-solid ${trendIcon}"></i>
              ${isPositive ? "+" : ""}${change.toFixed(2)}%
            </span>
          </td>
          <td class="text-right">${formatCompactCurrency(coin.market_cap)}</td>
          <td class="text-right">${formatCompactCurrency(coin.total_volume)}</td>
          <td class="text-right" style="color: var(--text-muted); font-size: 0.8rem;">
            <i class="fa-regular fa-clock"></i> ${syncTime}
          </td>
        </tr>
      `;
    })
    .join("");
}

// Formatting Utilities & Fallback Data
function formatCurrency(value) {
  const symbol = CURRENCY_SYMBOLS[STATE.currency] || "$";
  if (value === null || value === undefined) return "—";
  return `${symbol}${Number(value).toLocaleString(undefined, {
    minimumFractionDigits: value < 1 ? 4 : 2,
    maximumFractionDigits: value < 1 ? 4 : 2,
  })}`;
}

function formatCompactCurrency(value) {
  const symbol = CURRENCY_SYMBOLS[STATE.currency] || "$";
  if (!value) return `${symbol}0`;
  return `${symbol}${Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value)}`;
}

function formatTimestamp(isoString) {
  if (!isoString) return "Never";
  return new Date(isoString).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatTimeOnly(isoString) {
  return new Date(isoString).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getFallbackData() {
  return [
    {
      market_cap_rank: 1,
      name: "Bitcoin",
      symbol: "btc",
      image: "https://assets.coingecko.com/coins/images/1/small/bitcoin.png",
      current_price: 94250.0,
      price_change_percentage_24h: 2.84,
      market_cap: 1865000000000,
      total_volume: 42100000000,
      last_updated: new Date().toISOString(),
    },
    {
      market_cap_rank: 2,
      name: "Ethereum",
      symbol: "eth",
      image: "https://assets.coingecko.com/coins/images/279/small/ethereum.png",
      current_price: 3320.5,
      price_change_percentage_24h: 1.45,
      market_cap: 400200000000,
      total_volume: 19800000000,
      last_updated: new Date().toISOString(),
    },
    {
      market_cap_rank: 3,
      name: "Solana",
      symbol: "sol",
      image: "https://assets.coingecko.com/coins/images/4128/small/solana.png",
      current_price: 215.8,
      price_change_percentage_24h: -1.12,
      market_cap: 102400000000,
      total_volume: 6450000000,
      last_updated: new Date().toISOString(),
    },
    {
      market_cap_rank: 4,
      name: "Ripple",
      symbol: "xrp",
      image: "https://assets.coingecko.com/coins/images/44/small/xrp-symbol-white-128.png",
      current_price: 2.38,
      price_change_percentage_24h: 5.62,
      market_cap: 135800000000,
      total_volume: 9120000000,
      last_updated: new Date().toISOString(),
    },
    {
      market_cap_rank: 5,
      name: "Cardano",
      symbol: "ada",
      image: "https://assets.coingecko.com/coins/images/975/small/cardano.png",
      current_price: 1.04,
      price_change_percentage_24h: -0.78,
      market_cap: 36500000000,
      total_volume: 1420000000,
      last_updated: new Date().toISOString(),
    },
  ];
}