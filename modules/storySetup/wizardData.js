/**
 * Story Setup Wizard - Data Management
 * Handles initialization, saving, and loading of story data during the wizard process.
 */

import { CONFIG } from "../../config.js";
import { loadStoryData } from "../storyStorage.js";
import { generateNewVersionTitle } from "../storyStorage.js";

export const storyData = {
    title: CONFIG.defaultTitle,
    genre: CONFIG.initialSettings.genre,
    setting: CONFIG.initialSettings.setting,
    mood: CONFIG.initialSettings.mood,
    archetypes: CONFIG.initialSettings.archetypes || [],
    themes: CONFIG.initialSettings.themes || [],
    proseStyle: CONFIG.initialSettings.proseStyle || [],
    initialNotes: CONFIG.initialSettings.initialNotes || "",
    introduction: "",
    characters: [],
    locations: [],
    pastEvents: [],
    relationships: [],
    finaleEvent: null
  };

  // Save data from step 1
  export function saveBasicsData(currentDoc) {
    storyData.title = currentDoc.getElementById('story-title')?.value || CONFIG.defaultTitle;
    storyData.genre = currentDoc.getElementById('story-genre')?.value || CONFIG.initialSettings.genre;
    storyData.setting = currentDoc.getElementById('story-setting')?.value || CONFIG.initialSettings.setting;
    storyData.mood = currentDoc.getElementById('story-mood')?.value || CONFIG.initialSettings.mood;

    // Custom fields
    storyData.customGenre = currentDoc.getElementById('custom-genre')?.value;
    storyData.customSetting = currentDoc.getElementById('custom-setting')?.value;
    storyData.customMood = currentDoc.getElementById('custom-mood')?.value;
  }

    // Save data from step 2
    export function saveIntroductionData(currentDoc) {
        storyData.introduction = currentDoc.getElementById('story-introduction')?.value || '';
    }

    // Save data from step 3
    export function saveCharactersData(currentDoc){
    const characterElements = currentDoc.querySelectorAll('.character-entry');
    storyData.characters = [];
    
    characterElements.forEach(element => {
      const name = element.querySelector('.character-name').value.trim();
      const description = element.querySelector('.character-description').value.trim();
      
      if (name) {
        storyData.characters.push({
          name: name,
          description: description
        });
      }
    });
    
    // Save relationships
    const relationshipElements = currentDoc.querySelectorAll('.relationship-entry');
    storyData.relationships = [];
    
    relationshipElements.forEach(element => {
      const char1 = element.querySelector('.relationship-char1').value;
      const char2 = element.querySelector('.relationship-char2').value;
      const type = element.querySelector('.relationship-type').value;
      const description = element.querySelector('.relationship-description').value.trim();
      
      if (char1 && char2 && char1 !== char2) {
        storyData.relationships.push({
          character1: char1,
          character2: char2,
          relationship: type,
          description: description
        });
      }
    });
    }

    // Save data from step 4
    export function saveLocationsData(currentDoc) {
        const locationElements = currentDoc.querySelectorAll('.location-entry');
    storyData.locations = [];
    
    locationElements.forEach(element => {
      const name = element.querySelector('.location-name').value.trim();
      const description = element.querySelector('.location-description').value.trim();
      
      if (name) {
        storyData.locations.push({
          name: name,
          description: description
        });
      }
    });
    }

    // Save data from step 5
    export function saveHistoryData(currentDoc) {
        const eventElements = currentDoc.querySelectorAll('.event-entry');
    storyData.pastEvents = [];
    
    eventElements.forEach(element => {
      const name = element.querySelector('.event-name').value.trim();
      const description = element.querySelector('.event-description').value.trim();
      
      if (name) {
        storyData.pastEvents.push({
          name: name,
          description: description,
          pageIndex: 0 // Set to 0 for pre-story events
        });
      }
    });
    }

    // Save data from step 6
    export function saveFinaleData(currentDoc) {
        const finaleEvent = currentDoc.getElementById('finale-event')?.value.trim() || '';
    const finaleDescription = currentDoc.getElementById('finale-description')?.value.trim() || '';
    const characters = currentDoc.getElementById('finale-characters')?.value.trim() || '';
    const location = currentDoc.getElementById('finale-location')?.value.trim() || '';
    
    if (finaleEvent) {
      storyData.finaleEvent = {
        event: finaleEvent,
        description: finaleDescription,
        characters: characters.split(',').map(c => c.trim()).filter(c => c),
        location: location,
        userProvided: true,
        achievable: true
      };
    } else {
      storyData.finaleEvent = null;
    }
    }

    // Function to load template story data
  export async function loadTemplateStory(storyId, container, storyData) {
    try {
      showLoadingState(container, "Loading template story...");
      
      const templateData = await loadStoryData(storyId);
      
      if (templateData) {
        // Update the title to indicate it's a new version
        storyData.title = generateNewVersionTitle(templateData.title);
        
        // Copy genre, setting, mood
        storyData.genre = templateData.settings?.genre || CONFIG.initialSettings.genre;
        storyData.setting = templateData.settings?.setting || CONFIG.initialSettings.setting;
        storyData.mood = templateData.settings?.mood || CONFIG.initialSettings.mood;
        
        // Create introduction from the most recent page
        if (templateData.pages && templateData.pages.length > 0) {
          storyData.introduction = templateData.pages[templateData.pages.length - 1];
        }
        
        // Copy characters
        if (templateData.characters && templateData.characters.length > 0) {
          storyData.characters = [...templateData.characters];
        }
        
        // Copy locations
        if (templateData.locations && templateData.locations.length > 0) {
          storyData.locations = [...templateData.locations];
        }
        
        // Copy past events
        if (templateData.events && templateData.events.length > 0) {
          storyData.pastEvents = [...templateData.events];
        }
        
        // Copy relationships
        if (templateData.relationships && templateData.relationships.length > 0) {
          storyData.relationships = [...templateData.relationships];
        }
        
        // Copy finale if exists
        if (templateData.finaleEvent) {
          storyData.finaleEvent = {...templateData.finaleEvent};
        }
        
        // Remove loading state
        const loadingEl = container.querySelector('.wizard-loading');
        if (loadingEl) loadingEl.remove();
        
        const wizardEl = container.querySelector('.setup-wizard');
        if (wizardEl) wizardEl.style.opacity = '1';
      }
    } catch (error) {
      console.error("Error loading template story:", error);
      showErrorState(container, "Failed to load template story. Starting with default values.");
      
      // After a short delay, remove the error
      setTimeout(() => {
        const errorEl = container.querySelector('.wizard-error');
        if (errorEl) errorEl.remove();
        
        const wizardEl = container.querySelector('.setup-wizard');
        if (wizardEl) wizardEl.style.opacity = '1';
      }, 3000);
    }
  }

  export function getStoryData() {
    return storyData;
  }