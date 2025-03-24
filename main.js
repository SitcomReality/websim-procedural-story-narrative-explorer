import { initSplash } from "uiSplash";
import { initStoryView } from "uiStoryView";
import { createNewStory, loadStory, saveStory } from "storyStorage";
import { storyCoreInstance } from "storyCore";
import { CONFIG } from "config";
import { createInfoPanel } from "./modules/uiInfoPanel.js";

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
  onNewStory: async (settings) => {
    try {
      // Create new story and await page generation before showing the app
      await createNewStory(settings);
      showApp();
    } catch (error) {
      console.error("Error creating new story:", error);
      alert("Error creating new story. Please try again.");
    }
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
    // Save current story before returning to splash
    saveStory();
    
    // Clear the current app display
    appContainer.classList.add("hidden");
    
    // Reinitialize the splash screen
    initSplash(splashScreen, {
      onNewStory: async (settings) => {
        try {
          // Create new story and await page generation before showing the app
          await createNewStory(settings);
          showApp();
        } catch (error) {
          console.error("Error creating new story:", error);
          alert("Error creating new story. Please try again.");
        }
      },
      onLoadStory: () => {
        loadStory();
        showApp();
      }
    });
    
    // Show the splash screen
    splashScreen.classList.remove("hidden");
  }
});

window.createInfoPanel = createInfoPanel;