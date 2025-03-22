import { initSplash } from "uiSplash";
import { initStoryView } from "uiStoryView";
import { createNewStory, loadStory } from "storyStorage";
import { storyCoreInstance } from "storyCore";

const splashScreen = document.getElementById("splash-screen");
const appContainer = document.getElementById("app-container");
const backToSplashBtn = document.getElementById("back-to-splash");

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