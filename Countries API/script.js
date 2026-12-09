/**
 * Atlas Explorer — Interactive Countries API App
 * Fetches world country data with multi-endpoint and fallback support.
 */

const API_URL =
  'https://restcountries.com/v3.1/all?fields=name,cca3,flags,population,region,subregion,capital,tld,currencies,languages,borders';

// Multiple endpoints fallback so all regions can be fetched even if /all has issues
const REGION_ENDPOINTS = [
  'https://restcountries.com/v3.1/region/africa?fields=name,cca3,flags,population,region,subregion,capital,tld,currencies,languages,borders',
  'https://restcountries.com/v3.1/region/americas?fields=name,cca3,flags,population,region,subregion,capital,tld,currencies,languages,borders',
  'https://restcountries.com/v3.1/region/asia?fields=name,cca3,flags,population,region,subregion,capital,tld,currencies,languages,borders',
  'https://restcountries.com/v3.1/region/europe?fields=name,cca3,flags,population,region,subregion,capital,tld,currencies,languages,borders',
  'https://restcountries.com/v3.1/region/oceania?fields=name,cca3,flags,population,region,subregion,capital,tld,currencies,languages,borders',
];

// Fallback dataset so the app remains interactive when live endpoints are blocked
const FALLBACK_COUNTRIES = [
  {
    name: {
      common: 'India',
      official: 'Republic of India',
      nativeName: { eng: { common: 'India' } },
    },
    cca3: 'IND',
    flags: {
      svg: 'https://flagcdn.com/in.svg',
      png: 'https://flagcdn.com/w320/in.png',
      alt: 'Flag of India',
    },
    population: 1417173173,
    region: 'Asia',
    subregion: 'Southern Asia',
    capital: ['New Delhi'],
    tld: ['.in'],
    currencies: { INR: { name: 'Indian rupee', symbol: '₹' } },
    languages: { eng: 'English', hin: 'Hindi' },
    borders: ['BGD', 'BTN', 'MMR', 'CHN', 'NPL', 'PAK'],
  },
  {
    name: {
      common: 'Japan',
      official: 'Japan',
      nativeName: { jpn: { common: '日本' } },
    },
    cca3: 'JPN',
    flags: {
      svg: 'https://flagcdn.com/jp.svg',
      png: 'https://flagcdn.com/w320/jp.png',
      alt: 'Flag of Japan',
    },
    population: 124517000,
    region: 'Asia',
    subregion: 'Eastern Asia',
    capital: ['Tokyo'],
    tld: ['.jp'],
    currencies: { JPY: { name: 'Japanese yen', symbol: '¥' } },
    languages: { jpn: 'Japanese' },
    borders: [],
  },
  {
    name: {
      common: 'Germany',
      official: 'Federal Republic of Germany',
      nativeName: { deu: { common: 'Deutschland' } },
    },
    cca3: 'DEU',
    flags: {
      svg: 'https://flagcdn.com/de.svg',
      png: 'https://flagcdn.com/w320/de.png',
      alt: 'Flag of Germany',
    },
    population: 83280000,
    region: 'Europe',
    subregion: 'Western Europe',
    capital: ['Berlin'],
    tld: ['.de'],
    currencies: { EUR: { name: 'Euro', symbol: '€' } },
    languages: { deu: 'German' },
    borders: ['AUT', 'BEL', 'CZE', 'DNK', 'FRA', 'LUX', 'NLD', 'POL', 'CHE'],
  },
  {
    name: {
      common: 'Brazil',
      official: 'Federative Republic of Brazil',
      nativeName: { por: { common: 'Brasil' } },
    },
    cca3: 'BRA',
    flags: {
      svg: 'https://flagcdn.com/br.svg',
      png: 'https://flagcdn.com/w320/br.png',
      alt: 'Flag of Brazil',
    },
    population: 203080756,
    region: 'Americas',
    subregion: 'South America',
    capital: ['Brasília'],
    tld: ['.br'],
    currencies: { BRL: { name: 'Brazilian real', symbol: 'R$' } },
    languages: { por: 'Portuguese' },
    borders: ['ARG', 'BOL', 'COL', 'GUF', 'GUY', 'PRY', 'PER', 'SUR', 'URY', 'VEN'],
  },
  {
    name: {
      common: 'Kenya',
      official: 'Republic of Kenya',
      nativeName: { eng: { common: 'Kenya' } },
    },
    cca3: 'KEN',
    flags: {
      svg: 'https://flagcdn.com/ke.svg',
      png: 'https://flagcdn.com/w320/ke.png',
      alt: 'Flag of Kenya',
    },
    population: 54027487,
    region: 'Africa',
    subregion: 'Eastern Africa',
    capital: ['Nairobi'],
    tld: ['.ke'],
    currencies: { KES: { name: 'Kenyan shilling', symbol: 'Sh' } },
    languages: { eng: 'English', swa: 'Swahili' },
    borders: ['ETH', 'SOM', 'SSD', 'TZA', 'UGA'],
  },
  {
    name: {
      common: 'New Zealand',
      official: 'New Zealand',
      nativeName: { eng: { common: 'New Zealand' } },
    },
    cca3: 'NZL',
    flags: {
      svg: 'https://flagcdn.com/nz.svg',
      png: 'https://flagcdn.com/w320/nz.png',
      alt: 'Flag of New Zealand',
    },
    population: 5223100,
    region: 'Oceania',
    subregion: 'Australia and New Zealand',
    capital: ['Wellington'],
    tld: ['.nz'],
    currencies: { NZD: { name: 'New Zealand dollar', symbol: '$' } },
    languages: { eng: 'English', mri: 'Māori' },
    borders: [],
  },
];

// Application State
let allCountries = [];
let countryCodeMap = {};
let usingFallbackData = false;

// DOM Elements
const directoryView = document.getElementById('directory-view');
const detailView = document.getElementById('detail-view');
const countriesGrid = document.getElementById('countries-grid');
const detailContent = document.getElementById('detail-content');

const searchInput = document.getElementById('search-input');
const clearSearchBtn = document.getElementById('clear-search');
const regionFilter = document.getElementById('region-filter');
const sortSelect = document.getElementById('sort-select');
const countryCountEl = document.getElementById('country-count');

const loaderEl = document.getElementById('loader');
const errorStateEl = document.getElementById('error-state');
const errorMessageEl = document.getElementById('error-message');
const emptyStateEl = document.getElementById('empty-state');

const backBtn = document.getElementById('back-btn');
const logoBtn = document.getElementById('logo-btn');
const retryBtn = document.getElementById('retry-btn');
const resetFiltersBtn = document.getElementById('reset-filters-btn');
const themeToggleBtn = document.getElementById('theme-toggle');
const themeIcon = document.getElementById('theme-icon');
const themeText = document.getElementById('theme-text');

const numberFormatter = new Intl.NumberFormat('en-US');

/* ==========================================================================
   Theme Management (Local Storage)
   ========================================================================== */
function initTheme() {
  const savedTheme = localStorage.getItem('atlas-theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);
  updateThemeButton(savedTheme);
}

function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute('data-theme');
  const newTheme = currentTheme === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', newTheme);
  localStorage.setItem('atlas-theme', newTheme);
  updateThemeButton(newTheme);
}

function updateThemeButton(theme) {
  if (theme === 'dark') {
    themeIcon.className = 'fa-regular fa-sun';
    themeText.textContent = 'Light Mode';
  } else {
    themeIcon.className = 'fa-regular fa-moon';
    themeText.textContent = 'Dark Mode';
  }
}

/* ==========================================================================
   Data Fetching & Initialization
   ========================================================================== */
function setCountriesData(data) {
  allCountries = data;
  countryCodeMap = allCountries.reduce((acc, country) => {
    acc[country.cca3] = country;
    return acc;
  }, {});
}

async function fetchCountries() {
  showState('loading');
  usingFallbackData = false;

  try {
    const response = await fetch(API_URL);
    if (!response.ok) {
      throw new Error(`HTTP Error: ${response.status}`);
    }

    const data = await response.json();
    setCountriesData(data);
    applyFiltersAndRender();
    return;
  } catch (primaryError) {
    console.warn('Primary /all endpoint failed, trying region endpoints:', primaryError);
  }

  try {
    const responses = await Promise.all(
      REGION_ENDPOINTS.map(async (url) => {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP Error: ${res.status}`);
        return res.json();
      })
    );

    const mergedCountries = responses.flat();
    if (mergedCountries.length === 0) {
      throw new Error('No countries returned from region endpoints');
    }

    setCountriesData(mergedCountries);
    applyFiltersAndRender();
  } catch (regionError) {
    console.warn('Live API unavailable, using fallback dataset:', regionError);
    usingFallbackData = true;
    setCountriesData(FALLBACK_COUNTRIES);
    errorMessageEl.textContent = `Live API blocked or unreachable (${regionError.message}). Showing fallback countries.`;
    applyFiltersAndRender();
  }
}

/* ==========================================================================
   Filtering, Searching & Sorting
   ========================================================================== */
function applyFiltersAndRender() {
  const query = searchInput.value.trim().toLowerCase();
  const selectedRegion = regionFilter.value;
  const sortOrder = sortSelect.value;

  clearSearchBtn.classList.toggle('hidden', query.length === 0);

  let filtered = allCountries.filter((country) => {
    const commonName = country.name.common.toLowerCase();
    const officialName = country.name.official.toLowerCase();
    const capitalName = country.capital?.[0]?.toLowerCase() || '';

    const matchesSearch =
      commonName.includes(query) ||
      officialName.includes(query) ||
      capitalName.includes(query);

    const matchesRegion =
      selectedRegion === 'all' || country.region === selectedRegion;

    return matchesSearch && matchesRegion;
  });

  filtered.sort((a, b) => {
    switch (sortOrder) {
      case 'name-asc':
        return a.name.common.localeCompare(b.name.common);
      case 'name-desc':
        return b.name.common.localeCompare(a.name.common);
      case 'pop-desc':
        return b.population - a.population;
      case 'pop-asc':
        return a.population - b.population;
      default:
        return 0;
    }
  });

  const fallbackNote = usingFallbackData
    ? ' (fallback mode — live API blocked by CORS/network)'
    : '';
  countryCountEl.textContent = `Showing ${filtered.length} ${
    filtered.length === 1 ? 'country' : 'countries'
  }${fallbackNote}`;

  if (filtered.length === 0) {
    showState('empty');
  } else {
    showState('grid');
    renderCountryCards(filtered);
  }
}

/* ==========================================================================
   DOM Rendering — Country Cards Grid
   ========================================================================== */
function renderCountryCards(countries) {
  countriesGrid.innerHTML = '';
  const fragment = document.createDocumentFragment();

  countries.forEach((country) => {
    const card = document.createElement('article');
    card.className = 'country-card';
    card.setAttribute('tabindex', '0');
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `View details for ${country.name.common}`);

    const capital =
      country.capital && country.capital.length > 0 ? country.capital[0] : 'N/A';
    const population = numberFormatter.format(country.population);
    const flagAlt = country.flags.alt || `Flag of ${country.name.common}`;

    card.innerHTML = `
      <div class="card-flag-wrapper">
        <img 
          src="${country.flags.svg || country.flags.png}" 
          alt="${flagAlt}" 
          class="card-flag" 
          loading="lazy"
        />
      </div>
      <div class="card-body">
        <span class="card-region-badge">${country.region}</span>
        <h2 class="card-title">${country.name.common}</h2>
        <ul class="card-info-list">
          <li>
            <i class="fa-solid fa-users"></i>
            <span><strong>Population:</strong> ${population}</span>
          </li>
          <li>
            <i class="fa-solid fa-location-dot"></i>
            <span><strong>Capital:</strong> ${capital}</span>
          </li>
        </ul>
      </div>
    `;

    card.addEventListener('click', () => openCountryDetail(country));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openCountryDetail(country);
      }
    });

    fragment.appendChild(card);
  });

  countriesGrid.appendChild(fragment);
}

/* ==========================================================================
   DOM Rendering — Detailed Country View
   ========================================================================== */
function openCountryDetail(country) {
  directoryView.classList.add('hidden');
  detailView.classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });

  const nativeNameObj = country.name.nativeName
    ? Object.values(country.name.nativeName)[0]
    : null;
  const nativeName = nativeNameObj ? nativeNameObj.common : country.name.common;

  const population = numberFormatter.format(country.population);
  const region = country.region || 'N/A';
  const subregion = country.subregion || 'N/A';
  const capital = country.capital?.join(', ') || 'None';
  const topLevelDomain = country.tld?.join(', ') || 'N/A';

  const currencies = country.currencies
    ? Object.values(country.currencies)
        .map((c) => `${c.name} (${c.symbol || ''})`.trim())
        .join(', ')
    : 'N/A';

  const languages = country.languages
    ? Object.values(country.languages).join(', ')
    : 'N/A';

  const flagAlt = country.flags.alt || `Flag of ${country.name.common}`;

  let bordersHTML = `<p class="no-borders">No land borders (Island or territory)</p>`;
  if (country.borders && country.borders.length > 0) {
    const borderButtons = country.borders
      .map((code) => {
        const neighbor = countryCodeMap[code];
        const label = neighbor ? neighbor.name.common : code;
        return `<button class="border-btn" data-code="${code}">${label}</button>`;
      })
      .join('');
    bordersHTML = `<div class="border-tags">${borderButtons}</div>`;
  }

  detailContent.innerHTML = `
    <div class="detail-flag-box">
      <img src="${country.flags.svg || country.flags.png}" alt="${flagAlt}" class="detail-flag" />
    </div>

    <div class="detail-info">
      <div class="detail-header">
        <h1>${country.name.common}</h1>
        <p class="detail-official-name">${country.name.official}</p>
      </div>

      <div class="detail-grid">
        <ul class="detail-list">
          <li>
            <i class="fa-solid fa-signature"></i>
            <span><strong>Native Name:</strong> ${nativeName}</span>
          </li>
          <li>
            <i class="fa-solid fa-users"></i>
            <span><strong>Population:</strong> ${population}</span>
          </li>
          <li>
            <i class="fa-solid fa-globe"></i>
            <span><strong>Region:</strong> ${region}</span>
          </li>
          <li>
            <i class="fa-solid fa-map-pin"></i>
            <span><strong>Sub Region:</strong> ${subregion}</span>
          </li>
          <li>
            <i class="fa-solid fa-city"></i>
            <span><strong>Capital:</strong> ${capital}</span>
          </li>
        </ul>

        <ul class="detail-list">
          <li>
            <i class="fa-solid fa-link"></i>
            <span><strong>Top Level Domain:</strong> ${topLevelDomain}</span>
          </li>
          <li>
            <i class="fa-solid fa-coins"></i>
            <span><strong>Currencies:</strong> ${currencies}</span>
          </li>
          <li>
            <i class="fa-solid fa-language"></i>
            <span><strong>Languages:</strong> ${languages}</span>
          </li>
        </ul>
      </div>

      <div class="borders-section">
        <h3><i class="fa-solid fa-compass"></i> Bordering Countries</h3>
        ${bordersHTML}
      </div>
    </div>
  `;

  const borderBtns = detailContent.querySelectorAll('.border-btn');
  borderBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const code = btn.getAttribute('data-code');
      const targetCountry = countryCodeMap[code];
      if (targetCountry) {
        openCountryDetail(targetCountry);
      }
    });
  });
}

function showDirectoryView() {
  detailView.classList.add('hidden');
  directoryView.classList.remove('hidden');
}

/* ==========================================================================
   UI State Switcher
   ========================================================================== */
function showState(state) {
  loaderEl.classList.add('hidden');
  errorStateEl.classList.add('hidden');
  emptyStateEl.classList.add('hidden');
  countriesGrid.classList.add('hidden');

  if (state === 'loading') loaderEl.classList.remove('hidden');
  if (state === 'error') errorStateEl.classList.remove('hidden');
  if (state === 'empty') emptyStateEl.classList.remove('hidden');
  if (state === 'grid') countriesGrid.classList.remove('hidden');
}

function resetAllFilters() {
  searchInput.value = '';
  regionFilter.value = 'all';
  sortSelect.value = 'name-asc';
  applyFiltersAndRender();
}

/* ==========================================================================
   Event Listeners & App Boot
   ========================================================================== */
searchInput.addEventListener('input', applyFiltersAndRender);

clearSearchBtn.addEventListener('click', () => {
  searchInput.value = '';
  searchInput.focus();
  applyFiltersAndRender();
});

regionFilter.addEventListener('change', applyFiltersAndRender);
sortSelect.addEventListener('change', applyFiltersAndRender);

backBtn.addEventListener('click', showDirectoryView);

logoBtn.addEventListener('click', (e) => {
  e.preventDefault();
  showDirectoryView();
  resetAllFilters();
});

retryBtn.addEventListener('click', fetchCountries);
resetFiltersBtn.addEventListener('click', resetAllFilters);
themeToggleBtn.addEventListener('click', toggleTheme);

initTheme();
fetchCountries();