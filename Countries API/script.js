
/* =========================================
   1. API CONFIGURATION
========================================= */

const API_URL =
    "https://raw.githubusercontent.com/mledoze/countries/master/countries.json";


const API_FIELDS = [
    "name",
    "flags",
    "population",
    "region",
    "capital",
    "cca3",
    "subregion",
    "currencies",
    "languages",
    "borders"
].join(",");


/* =========================================
   2. DOM ELEMENTS
========================================= */

const countriesPage = document.querySelector("#countriesPage");
const countriesContainer = document.querySelector("#countriesContainer");

const countryDetailsPage = document.querySelector("#countryDetailsPage");
const countryDetailsContainer = document.querySelector("#countryDetailsContainer");

const searchInput = document.querySelector("#searchInput");
const clearSearch = document.querySelector("#clearSearch");
const regionFilter = document.querySelector("#regionFilter");

const resultsCount = document.querySelector("#resultsCount");

const loadingMessage = document.querySelector("#loadingMessage");
const errorMessage = document.querySelector("#errorMessage");
const errorText = document.querySelector("#errorText");
const emptyMessage = document.querySelector("#emptyMessage");

const retryButton = document.querySelector("#retryButton");
const backButton = document.querySelector("#backButton");

const themeToggle = document.querySelector("#themeToggle");
const currentYear = document.querySelector("#currentYear");


/* =========================================
   3. APPLICATION STATE
========================================= */

let allCountries = [];
let isLoading = false;

const selectedCountryCode = new URLSearchParams(
    window.location.search
).get("code");


/* =========================================
   4. UTILITY FUNCTIONS
========================================= */

// Escape API data before inserting it into HTML.
function escapeHTML(value = "") {

    return String(value).replace(/[&<>"']/g, (character) => {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];

    });

}


// Format population numbers.
function formatPopulation(population) {

    if (typeof population !== "number") {
        return "N/A";
    }

    return population.toLocaleString("en-IN");

}


// Get country capital.
function getCapital(country) {

    return country.capital?.join(", ") || "N/A";

}


// Get country currencies.
function getCurrencies(country) {

    if (!country.currencies) {
        return "N/A";
    }

    return Object.values(country.currencies)
        .map(currency => currency.name)
        .filter(Boolean)
        .join(", ") || "N/A";

}


// Get country languages.
function getLanguages(country) {

    if (!country.languages) {
        return "N/A";
    }

    return Object.values(country.languages)
        .filter(Boolean)
        .join(", ") || "N/A";

}


// Get official country name.
function getOfficialName(country) {

    return country.name?.official || "N/A";

}


// Get country flag.
function getFlag(country) {

    return country.flags?.svg ||
        country.flags?.png ||
        "";

}


/* =========================================
   5. UI STATUS MANAGEMENT
========================================= */

function showLoading() {

    loadingMessage.classList.remove("hidden");
    errorMessage.classList.add("hidden");
    emptyMessage.classList.add("hidden");

    countriesPage.classList.add("hidden");
    countryDetailsPage.classList.add("hidden");

}


function showError(message) {

    loadingMessage.classList.add("hidden");
    errorMessage.classList.remove("hidden");
    emptyMessage.classList.add("hidden");

    countriesPage.classList.add("hidden");
    countryDetailsPage.classList.add("hidden");

    errorText.textContent = message;

}


function showEmptyMessage() {

    emptyMessage.classList.remove("hidden");

}


function hideStatusMessages() {

    loadingMessage.classList.add("hidden");
    errorMessage.classList.add("hidden");
    emptyMessage.classList.add("hidden");

}



/* =========================================
   6. FETCH COUNTRIES FROM API
========================================= */

async function fetchCountries() {

    if (isLoading) return;

    isLoading = true;

    showLoading();

    try {

        const controller = new AbortController();

        const timeoutId = setTimeout(() => {
            controller.abort();
        }, 20000);

        let response;

        try {

            response = await fetch(API_URL, {
                method: "GET",
                signal: controller.signal,
                headers: {
                    "Accept": "application/json"
                }
            });

        } finally {

            clearTimeout(timeoutId);

        }

        if (!response.ok) {
            throw new Error(
                `HTTP Error: ${response.status}`
            );
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("Invalid country data received.");
        }

        allCountries = data.filter(country =>
            country.name?.common && country.cca3
        );

        if (allCountries.length === 0) {
            throw new Error("No country records found.");
        }

        allCountries.sort((a, b) =>
            a.name.common.localeCompare(b.name.common)
        );

        hideStatusMessages();

        if (selectedCountryCode) {

            countriesPage.classList.add("hidden");
            countryDetailsPage.classList.remove("hidden");

            renderCountryDetails(selectedCountryCode);

        } else {

            countriesPage.classList.remove("hidden");
            countryDetailsPage.classList.add("hidden");

            renderCountries(allCountries);

        }

    } catch (error) {

        console.error("Country API Error:", error);

        let message;

        if (error.name === "AbortError") {

            message = "Request timed out. Please try again.";

        } else if (!navigator.onLine) {

            message = "Internet connection unavailable.";

        } else {

            message =
                "Unable to fetch country data. Please check your connection and try again.";

        }

        showError(message);

    } finally {

        isLoading = false;

    }

}



/* =========================================
   7. CREATE COUNTRY CARD
========================================= */

function createCountryCard(country) {

    const card = document.createElement("a");

    const countryName = escapeHTML(country.name.common);

    const countryCode = encodeURIComponent(country.cca3);

    const flag = escapeHTML(getFlag(country));


    card.className = "country-card";

    card.href = `?code=${countryCode}`;

    card.setAttribute(
        "aria-label",
        `View details about ${countryName}`
    );


    card.innerHTML = `

        <img
            class="country-flag"
            src="${flag}"
            alt="${countryName} flag"
            loading="lazy"
            decoding="async"
        >

        <div class="card-text">

            <h2 class="card-title">
                ${countryName}
            </h2>

            <p>
                <strong>Population:</strong>
                ${formatPopulation(country.population)}
            </p>

            <p>
                <strong>Region:</strong>
                ${escapeHTML(country.region || "N/A")}
            </p>

            <p>
                <strong>Capital:</strong>
                ${escapeHTML(getCapital(country))}
            </p>

        </div>

    `;


    // Handle flag image loading errors.
    const flagImage = card.querySelector(".country-flag");

    flagImage.addEventListener("error", () => {

        flagImage.alt = `${countryName} flag unavailable`;

        flagImage.removeAttribute("src");

    }, { once: true });


    return card;

}


/* =========================================
   8. DISPLAY COUNTRIES
========================================= */

function renderCountries(countries) {

    countriesContainer.innerHTML = "";

    if (!countries.length) {

        resultsCount.textContent = "0 countries found";

        showEmptyMessage();

        return;

    }


    hideStatusMessages();


    const fragment = document.createDocumentFragment();


    countries.forEach(country => {

        const card = createCountryCard(country);

        fragment.appendChild(card);

    });


    countriesContainer.appendChild(fragment);


    resultsCount.textContent =
        `Showing ${countries.length} countries`;

}


/* =========================================
   9. SEARCH AND REGION FILTER
========================================= */

function filterCountries() {

    const searchValue = searchInput.value
        .trim()
        .toLowerCase();

    const selectedRegion = regionFilter.value;


    clearSearch.classList.toggle(
        "visible",
        searchValue.length > 0
    );


    const filteredCountries = allCountries.filter(country => {

        const commonName = country.name.common.toLowerCase();

        const officialName = (
            country.name.official || ""
        ).toLowerCase();

        const capital = (
            country.capital?.join(" ") || ""
        ).toLowerCase();


        const matchesSearch =
            commonName.includes(searchValue) ||
            officialName.includes(searchValue) ||
            capital.includes(searchValue);


        const matchesRegion =
            selectedRegion === "all" ||
            country.region === selectedRegion;


        return matchesSearch && matchesRegion;

    });


    renderCountries(filteredCountries);

}


/* =========================================
   10. COUNTRY DETAILS PAGE
========================================= */

function renderCountryDetails(countryCode) {

    const country = allCountries.find(country => {

        return country.cca3.toLowerCase() === countryCode.toLowerCase();

    });


    if (!country) {

        showError("Country not found. Please return and try again.");

        return;

    }


    hideStatusMessages();

    countriesPage.classList.add("hidden");
    countryDetailsPage.classList.remove("hidden");


    const countryName = escapeHTML(country.name.common);

    const borders = country.borders || [];


    // Generate border country links.
    const borderHTML = borders.length

        ? borders.map(code => {

            const borderCountry = allCountries.find(item => {

                return item.cca3 === code;

            });


            if (!borderCountry) return "";


            return `

                <a
                    class="border-link"
                    href="?code=${encodeURIComponent(code)}"
                >
                    ${escapeHTML(borderCountry.name.common)}
                </a>

            `;

        }).join("")

        : `<span class="border-link">No bordering countries</span>`;


    // Country details HTML.
    const detailsHTML = `

        <div class="country-details">

            <img
                class="detail-flag"
                src="${escapeHTML(getFlag(country))}"
                alt="${countryName} flag"
            >

            <div class="detail-content">

                <h2>${countryName}</h2>

                <div class="detail-info">

                    <p>
                        <strong>Official Name:</strong>
                        ${escapeHTML(getOfficialName(country))}
                    </p>

                    <p>
                        <strong>Population:</strong>
                        ${formatPopulation(country.population)}
                    </p>

                    <p>
                        <strong>Region:</strong>
                        ${escapeHTML(country.region || "N/A")}
                    </p>

                    <p>
                        <strong>Sub Region:</strong>
                        ${escapeHTML(country.subregion || "N/A")}
                    </p>

                    <p>
                        <strong>Capital:</strong>
                        ${escapeHTML(getCapital(country))}
                    </p>

                    <p>
                        <strong>Country Code:</strong>
                        ${escapeHTML(country.cca3)}
                    </p>

                    <p>
                        <strong>Currencies:</strong>
                        ${escapeHTML(getCurrencies(country))}
                    </p>

                    <p>
                        <strong>Languages:</strong>
                        ${escapeHTML(getLanguages(country))}
                    </p>

                </div>

                <div class="border-countries">

                    <h3>Border Countries:</h3>

                    ${borderHTML}

                </div>

            </div>

        </div>

    `;


    countryDetailsContainer.innerHTML = detailsHTML;


    // Handle missing detail flag.
    const detailFlag = countryDetailsContainer.querySelector(".detail-flag");

    detailFlag.addEventListener("error", () => {

        detailFlag.alt = `${countryName} flag unavailable`;

        detailFlag.removeAttribute("src");

    }, { once: true });


    // Update browser tab title.
    document.title = `${countryName} | Country Explorer`;


    // Scroll to top.
    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}


/* =========================================
   11. DARK MODE
========================================= */

function initializeTheme() {

    let savedTheme = null;

    try {

        savedTheme = localStorage.getItem("countryExplorerTheme");

    } catch (error) {

        console.warn("Theme preference storage unavailable.");

    }


    const prefersDark = window.matchMedia &&

        window.matchMedia("(prefers-color-scheme: dark)").matches;


    const isDark = savedTheme

        ? savedTheme === "dark"

        : prefersDark;


    document.body.classList.toggle("dark-mode", isDark);

    updateThemeButton(isDark);

}


function updateThemeButton(isDark) {

    const icon = themeToggle.querySelector("i");

    const text = themeToggle.querySelector("span");


    if (isDark) {

        icon.className = "fa-regular fa-sun";

        text.textContent = "Light Mode";

    } else {

        icon.className = "fa-regular fa-moon";

        text.textContent = "Dark Mode";

    }

}


function toggleTheme() {

    const isDark = document.body.classList.toggle("dark-mode");

    updateThemeButton(isDark);


    try {

        localStorage.setItem(
            "countryExplorerTheme",
            isDark ? "dark" : "light"
        );

    } catch (error) {

        console.warn("Unable to save theme preference.");

    }

}


/* =========================================
   12. EVENT LISTENERS
========================================= */

// Search country.
searchInput.addEventListener("input", filterCountries);


// Filter by region.
regionFilter.addEventListener("change", filterCountries);


// Clear search.
clearSearch.addEventListener("click", () => {

    searchInput.value = "";

    filterCountries();

    searchInput.focus();

});


// Toggle dark mode.
themeToggle.addEventListener("click", toggleTheme);


// Retry API request.
retryButton.addEventListener("click", fetchCountries);


// Back to countries page.
backButton.addEventListener("click", () => {

    window.location.href = "index.html";

});


// Update copyright year.
currentYear.textContent = new Date().getFullYear();


/* =========================================
   13. INITIALIZE APPLICATION
========================================= */

initializeTheme();

fetchCountries();
