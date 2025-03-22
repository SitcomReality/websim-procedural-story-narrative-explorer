import { initSplash } from "uiSplash";
import { initStoryView } from "uiStoryView";
import { createNewStory, loadStory } from "storyStorage";

const splashScreen = document.getElementById("splash-screen");
const appContainer = document.getElementById("app-container");
const backToSplashBtn = document.getElementById("back-to-splash");

// Initialize the splash screen with callbacks for actions.
initSplash(splashScreen, {
  onNewStory: () => {
    createNewStory();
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
  initStoryView();
}

backToSplashBtn.addEventListener("click", () => {
  if (confirm("Return to Splash? Unsaved progress might be lost.")) {
    appContainer.classList.add("hidden");
    splashScreen.classList.remove("hidden");
  }
});

