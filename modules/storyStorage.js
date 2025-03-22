import { storyCoreInstance } from "storyCore";

const STORAGE_KEY = "procedural_story_data";

export function createNewStory() {
  localStorage.removeItem(STORAGE_KEY);
  storyCoreInstance.title = "New Story";
  storyCoreInstance.pages = [];
  storyCoreInstance.events = [];
  storyCoreInstance.locations = [];
  storyCoreInstance.characters = [];
  console.log("New story created.");
  saveStory();
}

export function loadStory() {
  const data = localStorage.getItem(STORAGE_KEY);
  if (data) {
    const parsed = JSON.parse(data);
    storyCoreInstance.title = parsed.title || "Loaded Story";
    storyCoreInstance.pages = parsed.pages || [];
    storyCoreInstance.events = parsed.events || [];
    storyCoreInstance.locations = parsed.locations || [];
    storyCoreInstance.characters = parsed.characters || [];
    console.log("Story loaded:", storyCoreInstance);
  } else {
    alert("No saved story found. Starting a new story.");
    createNewStory();
  }
}

export function saveStory() {
  const data = {
    title: storyCoreInstance.title,
    pages: storyCoreInstance.pages,
    events: storyCoreInstance.events,
    locations: storyCoreInstance.locations,
    characters: storyCoreInstance.characters
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  console.log("Story saved.");
}

window.addEventListener("beforeunload", saveStory);

