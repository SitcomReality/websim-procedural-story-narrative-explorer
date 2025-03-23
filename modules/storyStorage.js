import { storyCoreInstance } from "./storyCore.js";
import { timelineManagerInstance } from "./timelineManager.js";
import { synopsisManagerInstance } from "./synopsisManager.js";

const STORAGE_KEY = "procedural_story_data";

export function createNewStory(settings = {}) {
  localStorage.removeItem(STORAGE_KEY);
  storyCoreInstance.title = settings.title || "New Story";
  storyCoreInstance.pages = [];
  storyCoreInstance.events = [];
  storyCoreInstance.locations = [];
  storyCoreInstance.characters = [];
  storyCoreInstance.relationships = [];
  
  // Apply settings if provided
  if (settings.genre) storyCoreInstance.settings.genre = settings.genre;
  if (settings.setting) storyCoreInstance.settings.setting = settings.setting;
  if (settings.mood) storyCoreInstance.settings.mood = settings.mood;
  
  // Initialize timeline
  timelineManagerInstance.initializeTimeline();
  
  console.log("New story created with settings:", storyCoreInstance.settings);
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
    storyCoreInstance.settings = parsed.settings || {};
    storyCoreInstance.relationships = parsed.relationships || [];
    
    // Load synopsis data
    if (parsed.synopsis) {
      synopsisManagerInstance.synopsis = parsed.synopsis;
      synopsisManagerInstance.lastUpdated = parsed.synopsisLastUpdated ? new Date(parsed.synopsisLastUpdated) : null;
    }
    
    // Initialize timeline with loaded data
    timelineManagerInstance.initializeTimeline();
    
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
    characters: storyCoreInstance.characters,
    settings: storyCoreInstance.settings,
    relationships: storyCoreInstance.relationships,
    timeline: timelineManagerInstance.timeline,
    synopsis: synopsisManagerInstance.synopsis,
    synopsisLastUpdated: synopsisManagerInstance.lastUpdated
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  console.log("Story saved.");
}

window.addEventListener("beforeunload", saveStory);