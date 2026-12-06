const STORAGE_KEY = "chromaui-theme-preference";

// DOM Elements
const htmlElement = document.documentElement;
const bodyElement = document.body;
const themeToggleBtn = document.getElementById("theme-toggle");
const themeIcon = document.getElementById("theme-icon");
const themeLabel = document.getElementById("theme-label");

const statusIcon = document.getElementById("status-icon");
const statusText = document.getElementById("status-text");

const lightModeBtn = document.getElementById("light-mode-btn");
const darkModeBtn = document.getElementById("dark-mode-btn");
const resetStorageBtn = document.getElementById("reset-storage-btn");

// Diagnostics Elements
const storagePill = document.getElementById("storage-pill");
const diagMode = document.getElementById("diag-mode");
const diagOs = document.getElementById("diag-os");
const diagStorage = document.getElementById("diag-storage");

// Toast Elements
const toastEl = document.getElementById("toast");
const toastIcon = document.getElementById("toast-icon");
const toastMessage = document.getElementById("toast-message");

let toastTimeout;

// Media query for detecting OS color scheme preference
const systemDarkQuery = window.matchMedia("(prefers-color-scheme: dark)");

/** Returns the current OS preference ('dark' or 'light'). **/
function getSystemTheme() {
  return systemDarkQuery.matches ? "dark" : "light";
}

/** Retrieves saved theme from Local Storage, if available. **/
function getSavedTheme() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    console.warn("Local Storage is unavailable:", error);
    return null;
  }
}

/** Saves or clears theme preference in Local Storage. **/
function saveThemePreference(theme) {
  try {
    if (theme) {
      localStorage.setItem(STORAGE_KEY, theme);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch (error) {
    console.warn("Unable to write to Local Storage:", error);
  }
}

/** Displays a temporary visual notification when the theme changes. **/
function showToast(message, iconClass) {
  clearTimeout(toastTimeout);
  toastMessage.textContent = message;
  toastIcon.className = `fa-solid ${iconClass}`;
  toastEl.classList.add("show");

  toastTimeout = setTimeout(() => {
    toastEl.classList.remove("show");
  }, 2400);
}

/**
 * Applies the selected theme to the DOM and updates all UI controls.
 * @param {'light' | 'dark'} theme
 * @param {boolean} persist - Whether to save this choice to Local Storage
 * @param {boolean} notify - Whether to display a toast message
 */
function applyTheme(theme, { persist = false, notify = false } = {}) {
  const isDark = theme === "dark";

  // Update HTML data-attribute & body classList
  htmlElement.setAttribute("data-theme", theme);
  bodyElement.classList.toggle("dark-theme", isDark);
  bodyElement.classList.toggle("light-theme", !isDark);

  // Persist if requested
  if (persist) {
    saveThemePreference(theme);
  }

  // Update primary toggle button & ARIA states
  themeToggleBtn.setAttribute("aria-pressed", String(isDark));
  themeToggleBtn.setAttribute(
    "aria-label",
    isDark ? "Switch to light mode" : "Switch to dark mode"
  );
  themeIcon.className = isDark ? "fa-solid fa-moon" : "fa-solid fa-sun";
  themeLabel.textContent = isDark ? "Dark Mode" : "Light Mode";

  // Update Hero Banner Badge
  statusIcon.className = isDark ? "fa-solid fa-moon" : "fa-solid fa-sun";
  statusText.textContent = isDark
    ? "Active Theme: Midnight Indigo"
    : "Active Theme: Daylight Warmth";

  // Update Quick Action Buttons
  lightModeBtn.classList.toggle("active", !isDark);
  darkModeBtn.classList.toggle("active", isDark);

  // Update Diagnostics Panel
  const savedPreference = getSavedTheme();
  const osPreference = getSystemTheme();

  diagMode.textContent = isDark ? "Dark" : "Light";
  diagOs.textContent = osPreference === "dark" ? "Dark" : "Light";
  diagStorage.textContent = savedPreference
    ? savedPreference.charAt(0).toUpperCase() + savedPreference.slice(1)
    : "Not Set";
  storagePill.textContent = savedPreference
    ? "Source: Local Storage"
    : "Source: System Default";

  // Visual feedback toast
  if (notify) {
    showToast(
      `Switched to ${isDark ? "Dark Mode" : "Light Mode"}`,
      isDark ? "fa-moon" : "fa-sun"
    );
  }
}

/** Toggles between light and dark themes. **/
function toggleTheme() {
  const currentTheme = htmlElement.getAttribute("data-theme");
  const nextTheme = currentTheme === "dark" ? "light" : "dark";
  applyTheme(nextTheme, { persist: true, notify: true });
}

// Event Listeners
themeToggleBtn.addEventListener("click", toggleTheme);

lightModeBtn.addEventListener("click", () => {
  applyTheme("light", { persist: true, notify: true });
});

darkModeBtn.addEventListener("click", () => {
  applyTheme("dark", { persist: true, notify: true });
});

resetStorageBtn.addEventListener("click", () => {
  saveThemePreference(null);
  const systemTheme = getSystemTheme();
  applyTheme(systemTheme, { persist: false, notify: false });
  showToast(
    `Preference reset (${systemTheme === "dark" ? "Dark" : "Light"} Mode)`,
    "fa-rotate-left"
  );
});

// Listen for real-time OS theme changes when no manual override is saved
systemDarkQuery.addEventListener("change", (event) => {
  if (!getSavedTheme()) {
    const newOsTheme = event.matches ? "dark" : "light";
    applyTheme(newOsTheme, { persist: false, notify: true });
  } else {
    // Still refresh the OS indicator in diagnostics
    diagOs.textContent = event.matches ? "Dark" : "Light";
  }
});

// Keyboard shortcut: Press 'T' (when not typing in an input) to toggle theme
document.addEventListener("keydown", (event) => {
  const tag = document.activeElement?.tagName.toLowerCase();
  if (tag === "input" || tag === "textarea") return;

  if (event.key.toLowerCase() === "t" && !event.ctrlKey && !event.metaKey) {
    toggleTheme();
  }
});

// Initialize Theme on Page Load
(function initTheme() {
  const savedTheme = getSavedTheme();
  const initialTheme = savedTheme || getSystemTheme();
  applyTheme(initialTheme, { persist: false, notify: false });
})();