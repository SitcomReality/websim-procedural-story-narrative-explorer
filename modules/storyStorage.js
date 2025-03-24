import { storyCoreInstance } from "./storyCore.js";
import { timelineManagerInstance } from "./timelineManager.js";
import { synopsisManagerInstance } from "./synopsisManager.js";

const STORAGE_KEY_PREFIX = "procedural_story_"; // New prefix for multiple saves
const STORAGE_INDEX_KEY = "procedural_story_index"; // For storing list of all saves
const CONFIG = {
  defaultTitle: "New Story"
};

export async function createNewStory(settings = {}) {
  // Generate a unique ID for the new story
  const storyId = Date.now().toString();
  const creationDate = new Date().toISOString();
  
  // Check if a story with this title already exists and adjust title if needed
  let storyTitle = settings.title || CONFIG.defaultTitle;
  storyTitle = ensureUniqueStoryTitle(storyTitle);
  
  // Initialize the story core
  storyCoreInstance.title = storyTitle;
  storyCoreInstance.pages = [];
  storyCoreInstance.events = [];
  storyCoreInstance.locations = [];
  storyCoreInstance.characters = [];
  storyCoreInstance.relationships = [];
  storyCoreInstance.creationDate = creationDate;
  storyCoreInstance.lastSaved = creationDate;
  storyCoreInstance.id = storyId;
  
  // Apply settings if provided
  if (settings.genre) storyCoreInstance.settings.genre = settings.genre;
  if (settings.setting) storyCoreInstance.settings.setting = settings.setting;
  if (settings.mood) storyCoreInstance.settings.mood = settings.mood;
  if (settings.archetypes) storyCoreInstance.settings.archetypes = settings.archetypes;
  if (settings.themes) storyCoreInstance.settings.themes = settings.themes;
  if (settings.proseStyle) storyCoreInstance.settings.proseStyle = settings.proseStyle;
  if (settings.initialNotes) storyCoreInstance.settings.initialNotes = settings.initialNotes;
  
  // Initialize timeline
  await timelineManagerInstance.initializeTimeline();
  
  // Generate first page and wait for completion
  if (settings.introduction && settings.introduction.trim()) {
    // Use introduction as first page
    storyCoreInstance.addPage(settings.introduction);
    await storyCoreInstance.extractEntities(settings.introduction);
  } else {
    // Generate the first page
    await storyCoreInstance.generateNextPage();
  }
  
  // Save the story after first page is generated
  saveStory();
  
  console.log("New story created with settings:", storyCoreInstance.settings);
  return storyCoreInstance;
}

export function loadStory(storyId) {
  // If no storyId provided, load the most recently used story
  if (!storyId) {
    const index = getStoryIndex();
    if (index.length === 0) {
      alert("No saved stories found. Starting a new story.");
      createNewStory();
      return;
    }
    // Sort by last modified and get the most recent
    storyId = index[0].id;
  }
  
  const data = localStorage.getItem(`${STORAGE_KEY_PREFIX}${storyId}`);
  
  if (data) {
    const parsed = JSON.parse(data);
    storyCoreInstance.id = parsed.id;
    storyCoreInstance.title = parsed.title || "Loaded Story";
    storyCoreInstance.pages = parsed.pages || [];
    storyCoreInstance.events = parsed.events || [];
    storyCoreInstance.locations = parsed.locations || [];
    storyCoreInstance.characters = parsed.characters || [];
    storyCoreInstance.settings = parsed.settings || {};
    storyCoreInstance.relationships = parsed.relationships || [];
    storyCoreInstance.creationDate = parsed.creationDate;
    storyCoreInstance.lastSaved = parsed.lastSaved;
    
    // Load synopsis data
    if (parsed.synopsis) {
      synopsisManagerInstance.synopsis = parsed.synopsis;
      synopsisManagerInstance.lastUpdated = parsed.synopsisLastUpdated ? new Date(parsed.synopsisLastUpdated) : null;
    }
    
    // Initialize timeline with loaded data
    timelineManagerInstance.initializeTimeline();
    
    console.log("Story loaded:", storyCoreInstance);
    
    // Update this story as the most recently accessed
    updateStoryIndex(storyId, storyCoreInstance.title, parsed.creationDate, true);
  } else {
    alert("Story not found. Starting a new story.");
    createNewStory();
  }
}

export function loadStoryData(storyId) {
  // Helper function to load story data without setting it as the current story
  if (!storyId) return null;
  
  const data = localStorage.getItem(`${STORAGE_KEY_PREFIX}${storyId}`);
  
  if (data) {
    return JSON.parse(data);
  }
  
  return null;
}

export function saveStory() {
  const storyId = storyCoreInstance.id || Date.now().toString();
  
  // If the story doesn't have an ID yet, generate one
  if (!storyCoreInstance.id) {
    storyCoreInstance.id = storyId;
  }
  
  // Update last saved time
  storyCoreInstance.lastSaved = new Date().toISOString();
  
  const data = {
    id: storyId,
    title: storyCoreInstance.title,
    pages: storyCoreInstance.pages,
    events: storyCoreInstance.events,
    locations: storyCoreInstance.locations,
    characters: storyCoreInstance.characters,
    settings: storyCoreInstance.settings,
    relationships: storyCoreInstance.relationships,
    timeline: timelineManagerInstance.timeline,
    synopsis: synopsisManagerInstance.synopsis,
    synopsisLastUpdated: synopsisManagerInstance.lastUpdated,
    creationDate: storyCoreInstance.creationDate || storyCoreInstance.lastSaved,
    lastSaved: storyCoreInstance.lastSaved
  };
  
  // Save the story to its own key
  localStorage.setItem(`${STORAGE_KEY_PREFIX}${storyId}`, JSON.stringify(data));
  console.log(`Story saved with ID: ${storyId}`);
  
  // Update the story index AFTER successfully saving the complete story
  updateStoryIndex(storyId, storyCoreInstance.title, storyCoreInstance.creationDate);
}

export function getStoryIndex() {
  const indexData = localStorage.getItem(STORAGE_INDEX_KEY);
  if (indexData) {
    try {
      return JSON.parse(indexData);
    } catch (e) {
      console.error("Error parsing story index:", e);
      return [];
    }
  }
  return [];
}

export function updateStoryIndex(storyId, title, creationDate, moveToTop = false) {
  let index = getStoryIndex();
  
  // Find if this story is already in the index
  const existingIndex = index.findIndex(entry => entry.id === storyId);
  
  if (existingIndex >= 0) {
    // Update existing entry
    index[existingIndex].title = title;
    
    // If moveToTop is true, move this story to the top of the list
    if (moveToTop && existingIndex !== 0) {
      const entry = index.splice(existingIndex, 1)[0];
      index.unshift(entry);
    }
  } else {
    // Add new entry at the beginning
    index.unshift({
      id: storyId,
      title: title,
      creationDate: creationDate
    });
  }
  
  localStorage.setItem(STORAGE_INDEX_KEY, JSON.stringify(index));
}

export function deleteStory(storyId) {
  // Remove the story data
  localStorage.removeItem(`${STORAGE_KEY_PREFIX}${storyId}`);
  
  // Update the index
  let index = getStoryIndex();
  index = index.filter(entry => entry.id !== storyId);
  localStorage.setItem(STORAGE_INDEX_KEY, JSON.stringify(index));
  
  console.log(`Story ${storyId} deleted`);
  return index;
}

export function calculateStorageUsage() {
  let totalSize = 0;
  let storageLimit = 0;
  
  try {
    // Calculate total size of all items in localStorage
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      const value = localStorage.getItem(key);
      totalSize += (key.length + value.length) * 2; // Multiply by 2 for UTF-16 encoding
    }
    
    // Convert to KB
    totalSize = (totalSize / 1024).toFixed(2);
    
    // Approximate storage limit (5MB for most browsers)
    storageLimit = 5 * 1024;
    
    // Calculate percentage used
    const percentageUsed = ((totalSize / storageLimit) * 100).toFixed(1);
    
    return {
      used: totalSize,
      limit: storageLimit,
      percentage: percentageUsed
    };
  } catch (e) {
    console.error("Error calculating storage usage:", e);
    return {
      used: 0,
      limit: 0,
      percentage: 0,
      error: e.message
    };
  }
}

function ensureUniqueStoryTitle(title) {
  const index = getStoryIndex();
  const existingTitles = index.map(entry => entry.title);
  
  // If title doesn't exist, return it unchanged
  if (!existingTitles.includes(title)) {
    return title;
  }
  
  // Check if it already has a version number
  const versionMatch = title.match(/ v(\d+)$/);
  if (versionMatch) {
    // Try incrementing the version number until we find an unused title
    let version = parseInt(versionMatch[1], 10);
    let baseTitle = title.replace(/ v\d+$/, '');
    let newTitle;
    
    do {
      version++;
      newTitle = `${baseTitle} v${version}`;
    } while (existingTitles.includes(newTitle));
    
    return newTitle;
  } else {
    // Add v2 to the title
    let version = 2;
    let newTitle = `${title} v${version}`;
    
    // Keep incrementing until we find an unused version
    while (existingTitles.includes(newTitle)) {
      version++;
      newTitle = `${title} v${version}`;
    }
    
    return newTitle;
  }
}

window.addEventListener("beforeunload", saveStory);