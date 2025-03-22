import { initSplash } from "uiSplash";
import { initStoryView } from "uiStoryView";
import { createNewStory, loadStory } from "storyStorage";
import { storyCoreInstance } from "storyCore";
import { CONFIG } from "config";

const splashScreen = document.getElementById("splash-screen");
const appContainer = document.getElementById("app-container");
const backToSplashBtn = document.getElementById("back-to-splash");
const themeToggleBtn = document.getElementById("theme-toggle");
const lightTheme = document.getElementById("theme-light");
const darkTheme = document.getElementById("theme-dark");

// Initialize theme based on user preference or system setting
function initTheme() {
  const isDarkMode = localStorage.getItem('darkMode') === 'true' || 
                   (localStorage.getItem('darkMode') === null && CONFIG.theme.prefersDarkMode);
  
  if (isDarkMode) {
    document.body.classList.add('dark-mode');
    lightTheme.disabled = true;
    darkTheme.disabled = false;
  } else {
    document.body.classList.remove('dark-mode');
    lightTheme.disabled = false;
    darkTheme.disabled = true;
  }
}

// Toggle between light and dark themes
function toggleTheme() {
  const isDarkMode = document.body.classList.contains('dark-mode');
  localStorage.setItem('darkMode', !isDarkMode);
  
  if (isDarkMode) {
    document.body.classList.remove('dark-mode');
    lightTheme.disabled = false;
    darkTheme.disabled = true;
  } else {
    document.body.classList.add('dark-mode');
    lightTheme.disabled = true;
    darkTheme.disabled = false;
  }
}

// Initialize the theme
initTheme();

// Theme toggle event listener
themeToggleBtn.addEventListener('click', toggleTheme);

// Initialize the splash screen with callbacks for actions.
initSplash(splashScreen, {
  onNewStory: (settings) => {
    createNewStory(settings);
    showApp();
  },
  onLoadStory: () => {
    loadStory();
    showApp();
  }
});

function showApp() {
  splashScreen.classList.add("hidden");
  appContainer.classList.remove("hidden");
  // Update the title in the header
  document.querySelector("header h1").textContent = storyCoreInstance.title;
  initStoryView();
}

backToSplashBtn.addEventListener("click", () => {
  if (confirm("Return to Splash? Unsaved progress might be lost.")) {
    appContainer.classList.add("hidden");
    splashScreen.classList.remove("hidden");
  }
});

// Utility function to create info panels
function createInfoPanel(title) {
  const panel = document.createElement('div');
  panel.className = 'info-panel';
  panel.innerHTML = `
    <button class="info-panel-close" aria-label="Close">×</button>
    <h4>${title}</h4>
    <div class="info-panel-content"></div>
  `;
  
  // Close button handler
  panel.querySelector('.info-panel-close').addEventListener('click', () => {
    panel.remove();
  });
  
  // Close when clicking outside
  document.addEventListener('click', function closePanel(e) {
    if (!panel.contains(e.target) && document.body.contains(panel)) {
      panel.remove();
      document.removeEventListener('click', closePanel);
    }
  });
  
  return panel;
}

// Make it globally available
window.createInfoPanel = createInfoPanel;