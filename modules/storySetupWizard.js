/**
 * Story Setup Wizard Module
 * Provides a step-by-step interface for users to set up a detailed custom story
 */
import { storyCoreInstance } from "./storyCore.js";
import { CONFIG } from "../config.js";
import { createNewStory, saveStory, loadStoryData } from "./storyStorage.js";
import { timelineManagerInstance } from "./timelineManager.js";
import { synopsisManagerInstance } from "./synopsisManager.js";

export function initStorySetupWizard(container, onComplete, onCancel, templateStoryId = null) {
  const steps = [
    {
      title: "Story Basics",
      description: "Start with the general setup of your story",
      content: createBasicsStep
    },
    {
      title: "Story Introduction",
      description: "Provide the initial prose or story background",
      content: createIntroductionStep
    },
    {
      title: "Characters",
      description: "Define your main characters and their relationships",
      content: createCharactersStep
    },
    {
      title: "Locations",
      description: "Set up the key locations for your story",
      content: createLocationsStep
    },
    {
      title: "History",
      description: "Establish past events that influence your story",
      content: createHistoryStep
    },
    {
      title: "Finale",
      description: "Define your intended story finale (optional)",
      content: createFinaleStep
    },
    {
      title: "Review & Begin",
      description: "Review your story elements and begin your adventure",
      content: createReviewStep
    }
  ];

  // Build the wizard container
  container.innerHTML = `
    <div class="setup-wizard">
      <h2>Create Your Story</h2>
      <p class="wizard-description">Define the details of your story world or leave elements blank for the AI to fill in.</p>
      
      <div class="wizard-progress">
        ${steps.map((step, index) => `
          <div class="progress-step" data-step="${index}">
            <div class="step-indicator">${index + 1}</div>
            <div class="step-details">
              <div class="step-title">${step.title}</div>
              <div class="step-description">${step.description}</div>
            </div>
          </div>
        `).join('')}
      </div>
      
      <div class="wizard-content"></div>
      
      <div class="wizard-controls">
        <button id="prev-step" class="wizard-btn secondary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
          Previous
        </button>
        <button id="next-step" class="wizard-btn primary">
          Next
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M5 12h14M12 5l7 7-7 7"/>
          </svg>
        </button>
      </div>
    </div>
  `;

  let currentStep = 0;
  const storyData = {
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

  // If a template story ID was provided, load and populate the storyData
  if (templateStoryId) {
    loadTemplateStory(templateStoryId, storyData);
  }

  const wizardContent = container.querySelector('.wizard-content');
  const prevButton = container.querySelector('#prev-step');
  const nextButton = container.querySelector('#next-step');

  // Navigate between steps
  function navigateToStep(stepIndex) {
    if (stepIndex < 0 || stepIndex >= steps.length) return;
    
    // Save current step data before moving
    if (currentStep === 0) saveBasicsData();
    else if (currentStep === 1) saveIntroductionData();
    else if (currentStep === 2) saveCharactersData();
    else if (currentStep === 3) saveLocationsData();
    else if (currentStep === 4) saveHistoryData();
    else if (currentStep === 5) saveFinaleData();
    
    currentStep = stepIndex;
    
    // Update progress indicators
    container.querySelectorAll('.progress-step').forEach((step, index) => {
      if (index < currentStep) {
        step.classList.add('completed');
        step.classList.remove('active');
      } else if (index === currentStep) {
        step.classList.add('active');
        step.classList.remove('completed');
      } else {
        step.classList.remove('active', 'completed');
      }
    });
    
    // Update button states
    prevButton.style.visibility = currentStep === 0 ? 'hidden' : 'visible';
    
    if (currentStep === steps.length - 1) {
      nextButton.innerHTML = `
        Begin Story
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M5 12h14M12 5l7 7-7 7"/>
        </svg>
      `;
    } else {
      nextButton.innerHTML = `
        Next
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M5 12h14M12 5l7 7-7 7"/>
        </svg>
      `;
    }
    
    // Render the step content
    wizardContent.innerHTML = '';
    steps[currentStep].content(wizardContent, storyData);
    
    // Make steps clickable
    setupStepNavigation();
  }

  function setupStepNavigation() {
    container.querySelectorAll('.progress-step').forEach((step, index) => {
      step.addEventListener('click', () => {
        if (index <= currentStep || step.classList.contains('completed')) {
          navigateToStep(index);
        }
      });
    });
  }

  // Button click handlers
  prevButton.addEventListener('click', () => {
    if (currentStep > 0) navigateToStep(currentStep - 1);
  });
  
  nextButton.addEventListener('click', () => {
    if (currentStep < steps.length - 1) {
      navigateToStep(currentStep + 1);
    } else {
      // Complete the wizard and create the story
      finalizeStoryCreation();
    }
  });

  // Data saving functions for each step
  function saveBasicsData() {
    storyData.title = document.getElementById('story-title')?.value || CONFIG.defaultTitle;
    
    // Get checkbox selections
    const getSelectedCheckboxValues = (selector) => {
      const checkboxes = document.querySelectorAll(selector + ':checked');
      return Array.from(checkboxes).map(checkbox => checkbox.value);
    };
    
    storyData.genre = getSelectedCheckboxValues('.genre-checkbox');
    storyData.setting = getSelectedCheckboxValues('.setting-checkbox');
    storyData.mood = getSelectedCheckboxValues('.mood-checkbox');
    storyData.archetypes = getSelectedCheckboxValues('.archetype-checkbox');
    storyData.themes = getSelectedCheckboxValues('.theme-checkbox');
    storyData.proseStyle = getSelectedCheckboxValues('.prose-style-checkbox');
    
    // Custom fields
    storyData.customGenre = document.getElementById('custom-genre')?.value || '';
    storyData.customSetting = document.getElementById('custom-setting')?.value || '';
    storyData.customMood = document.getElementById('custom-mood')?.value || '';
    
    // Initial notes
    storyData.initialNotes = document.getElementById('initial-notes')?.value || '';
    
    // Fallback if nothing selected
    if (storyData.genre.length === 0) storyData.genre = [CONFIG.initialSettings.genre[0]];
    if (storyData.setting.length === 0) storyData.setting = [CONFIG.initialSettings.setting[0]];
    if (storyData.mood.length === 0) storyData.mood = [CONFIG.initialSettings.mood[0]];
  }
  
  function saveIntroductionData() {
    storyData.introduction = document.getElementById('story-introduction')?.value || '';
  }
  
  function saveCharactersData() {
    const characterElements = document.querySelectorAll('.character-entry');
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
    const relationshipElements = document.querySelectorAll('.relationship-entry');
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
  
  function saveLocationsData() {
    const locationElements = document.querySelectorAll('.location-entry');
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
  
  function saveHistoryData() {
    const eventElements = document.querySelectorAll('.event-entry');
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
  
  function saveFinaleData() {
    const finaleEvent = document.getElementById('finale-event')?.value.trim() || '';
    const finaleDescription = document.getElementById('finale-description')?.value.trim() || '';
    const characters = document.getElementById('finale-characters')?.value.trim() || '';
    const location = document.getElementById('finale-location')?.value.trim() || '';
    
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

  // Create story and move to main interface
  async function finalizeStoryCreation() {
    showLoadingState(container, "Creating your story world...");
    
    try {
      // Create the new story with basic settings
      const settings = {
        title: storyData.title,
        genre: storyData.customGenre || (Array.isArray(storyData.genre) ? storyData.genre.join(', ') : storyData.genre),
        setting: storyData.customSetting || (Array.isArray(storyData.setting) ? storyData.setting.join(', ') : storyData.setting),
        mood: storyData.customMood || (Array.isArray(storyData.mood) ? storyData.mood.join(', ') : storyData.mood)
      };
      
      // Create the story and setup all elements first
      createNewStory(settings);
      
      // Add characters
      storyData.characters.forEach(character => {
        storyCoreInstance.addCharacter(character);
      });
      
      // Add locations
      storyData.locations.forEach(location => {
        storyCoreInstance.addLocation(location);
      });
      
      // Add relationships
      storyData.relationships.forEach(relationship => {
        storyCoreInstance.addRelationship(relationship);
      });
      
      // Add past events
      storyData.pastEvents.forEach(event => {
        storyCoreInstance.addEvent(event);
      });
      
      // Set finale event if provided
      if (storyData.finaleEvent) {
        storyCoreInstance.finaleEvent = storyData.finaleEvent;
      } else if (CONFIG.timelineSettings.enableFinaleEvent) {
        await storyCoreInstance.setFinaleEvent();
      }
      
      // Generate first page from introduction if provided
      if (storyData.introduction && storyData.introduction.trim() !== '') {
        // Use the introduction as the first page
        storyCoreInstance.addPage(storyData.introduction);
        await storyCoreInstance.extractEntities(storyData.introduction);
      } else {
        // Generate the first page if no introduction
        await storyCoreInstance.generateNextPage();
      }
      
      // Initialize timeline
      await timelineManagerInstance.initializeTimeline();
      
      // Generate synopsis
      await synopsisManagerInstance.generateSynopsis();
      
      // Save story data once everything is set up
      saveStory();
      
      // Complete wizard and move to story view only after all generation is complete
      if (onComplete) onComplete();
      
    } catch (error) {
      console.error("Error creating custom story:", error);
      showErrorState(container, "Failed to create story. Please try again.");
    }
  }

  // Show loading state during story creation
  function showLoadingState(container, message) {
    const loadingEl = document.createElement('div');
    loadingEl.className = 'wizard-loading';
    loadingEl.innerHTML = `
      <div class="loading-spinner"></div>
      <p>${message}</p>
    `;
    
    const wizardEl = container.querySelector('.setup-wizard');
    wizardEl.style.opacity = '0.4';
    container.appendChild(loadingEl);
  }
  
  function showErrorState(container, errorMessage) {
    const errorEl = document.querySelector('.wizard-loading') || document.createElement('div');
    errorEl.className = 'wizard-error';
    errorEl.innerHTML = `
      <p>${errorMessage}</p>
      <button class="retry-button">Try Again</button>
    `;
    
    if (!container.contains(errorEl)) {
      container.appendChild(errorEl);
    }
    
    const wizardEl = container.querySelector('.setup-wizard');
    wizardEl.style.opacity = '1';
    
    errorEl.querySelector('.retry-button').addEventListener('click', () => {
      errorEl.remove();
    });
  }

  // Start at first step
  navigateToStep(0);

  // Add a cancel button to the wizard controls
  const wizardControls = container.querySelector('.wizard-controls');
  const cancelButton = document.createElement('button');
  cancelButton.id = 'cancel-wizard';
  cancelButton.className = 'wizard-btn secondary';
  cancelButton.innerHTML = `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <line x1="18" y1="6" x2="6" y2="18"></line>
      <line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
    Cancel
  `;
  
  // Insert cancel button at the beginning
  wizardControls.insertBefore(cancelButton, wizardControls.firstChild);
  
  // Handle cancel button click
  cancelButton.addEventListener('click', () => {
    if (confirm('Cancel story creation? All progress will be lost.')) {
      if (onCancel) onCancel();
    }
  });

  // Function to load template story data
  async function loadTemplateStory(storyId, storyData) {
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
  
  // Generate a new version title to avoid overwriting
  function generateNewVersionTitle(originalTitle) {
    if (!originalTitle) return CONFIG.defaultTitle;
    
    // Check if it ends with a version number like " v2"
    const versionMatch = originalTitle.match(/ v(\d+)$/);
    if (versionMatch) {
      // Increment the version number
      const versionNum = parseInt(versionMatch[1], 10);
      return originalTitle.replace(/ v\d+$/, ` v${versionNum + 1}`);
    } else {
      // Add v2 to the title
      return `${originalTitle} v2`;
    }
  }
}

// STEP 1: Basic story settings
function createBasicsStep(container, storyData) {
  container.innerHTML = `
    <div class="wizard-step-content">
      <h3>Story Basics</h3>
      <p class="step-description">Start by setting up the fundamental details of your story.</p>
      
      <div class="form-group">
        <label for="story-title">Story Title</label>
        <input type="text" id="story-title" value="${storyData.title}" placeholder="Enter a title for your story">
      </div>
      
      <div class="form-group">
        <label>Genre (Select multiple if desired)</label>
        <div class="checkbox-container">
          ${CONFIG.genres.map(genre => 
            `<label class="checkbox-label">
              <input type="checkbox" class="genre-checkbox" value="${genre}" ${storyData.genre && storyData.genre.includes(genre) ? "checked" : ""}>
              ${capitalize(genre)}
            </label>`
          ).join('')}
        </div>
        <div class="form-group custom-field" id="custom-genre-group">
          <label for="custom-genre">Custom Genre</label>
          <input type="text" id="custom-genre" value="${storyData.customGenre || ''}" placeholder="Describe your custom genre">
        </div>
      </div>
      
      <div class="form-group">
        <label>Setting (Select multiple if desired)</label>
        <div class="checkbox-container">
          ${CONFIG.settings.map(setting => 
            `<label class="checkbox-label">
              <input type="checkbox" class="setting-checkbox" value="${setting}" ${storyData.setting && storyData.setting.includes(setting) ? "checked" : ""}>
              ${capitalize(setting)}
            </label>`
          ).join('')}
        </div>
        <div class="form-group custom-field" id="custom-setting-group">
          <label for="custom-setting">Custom Setting</label>
          <input type="text" id="custom-setting" value="${storyData.customSetting || ''}" placeholder="Describe your custom setting">
        </div>
      </div>
      
      <div class="form-group">
        <label>Mood (Select multiple if desired)</label>
        <div class="checkbox-container">
          ${CONFIG.moods.map(mood => 
            `<label class="checkbox-label">
              <input type="checkbox" class="mood-checkbox" value="${mood}" ${storyData.mood && storyData.mood.includes(mood) ? "checked" : ""}>
              ${capitalize(mood)}
            </label>`
          ).join('')}
        </div>
        <div class="form-group custom-field" id="custom-mood-group">
          <label for="custom-mood">Custom Mood</label>
          <input type="text" id="custom-mood" value="${storyData.customMood || ''}" placeholder="Describe your custom mood">
        </div>
      </div>
      
      <div class="form-group">
        <label>Narrative Archetypes (Optional)</label>
        <div class="checkbox-container">
          ${CONFIG.archetypes.map(archetype => 
            `<label class="checkbox-label">
              <input type="checkbox" class="archetype-checkbox" value="${archetype}" ${storyData.archetypes && storyData.archetypes.includes(archetype) ? "checked" : ""}>
              ${capitalize(archetype)}
            </label>`
          ).join('')}
        </div>
      </div>
      
      <div class="form-group">
        <label>Themes (Optional)</label>
        <div class="checkbox-container">
          ${CONFIG.themes.map(theme => 
            `<label class="checkbox-label">
              <input type="checkbox" class="theme-checkbox" value="${theme}" ${storyData.themes && storyData.themes.includes(theme) ? "checked" : ""}>
              ${capitalize(theme)}
            </label>`
          ).join('')}
        </div>
      </div>
      
      <div class="form-group">
        <label>Prose Style (Optional)</label>
        <div class="checkbox-container">
          ${CONFIG.proseStyles.map(style => 
            `<label class="checkbox-label">
              <input type="checkbox" class="prose-style-checkbox" value="${style}" ${storyData.proseStyle && storyData.proseStyle.includes(style) ? "checked" : ""}>
              ${capitalize(style)}
            </label>`
          ).join('')}
        </div>
      </div>
      
      <div class="form-group">
        <label for="initial-notes">Initial Notes (Optional)</label>
        <textarea id="initial-notes" rows="4" placeholder="Add any additional notes or details for the AI to consider...">${storyData.initialNotes || ''}</textarea>
      </div>
      
      <div class="form-tip">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="16" x2="12" y2="12"></line>
          <line x1="12" y1="8" x2="12.01" y2="8"></line>
        </svg>
        <span>These settings will guide the AI in generating content that matches your preferences.</span>
      </div>
    </div>
  `;
  
  // ... existing code (handle custom fields if needed) ...
}

// STEP 2: Introduction text
function createIntroductionStep(container, storyData) {
  container.innerHTML = `
    <div class="wizard-step-content">
      <h3>Story Introduction</h3>
      <p class="step-description">Provide the opening paragraphs of your story, or a background context that the AI should use when creating the first page.</p>
      
      <div class="form-group">
        <label for="story-introduction">Introduction/Background (Optional)</label>
        <textarea id="story-introduction" rows="12" placeholder="Write your story opening here, or leave blank to let the AI create it based on your settings...">${storyData.introduction}</textarea>
      </div>
      
      <div class="form-row gap-small">
        <button id="generate-introduction" class="wizard-btn secondary small">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7 10 12 15 17 10"></polyline>
            <line x1="12" y1="15" x2="12" y2="3"></line>
          </svg>
          Generate Example
        </button>
        <div id="introduction-loading" class="inline-loading hidden">
          <div class="loading-spinner small"></div>
          <span>Generating...</span>
        </div>
      </div>
      
      <div class="form-tip">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="16" x2="12" y2="12"></line>
          <line x1="12" y1="8" x2="12.01" y2="8"></line>
        </svg>
        <span>This text will provide the AI with context and style for your story. You can write actual prose or simply describe your story's beginning situation.</span>
      </div>
    </div>
  `;
  
  // Generate example introduction
  const generateBtn = container.querySelector('#generate-introduction');
  const loadingEl = container.querySelector('#introduction-loading');
  const introTextarea = container.querySelector('#story-introduction');
  
  generateBtn.addEventListener('click', async () => {
    try {
      generateBtn.disabled = true;
      loadingEl.classList.remove('hidden');
      
      const completion = await websim.chat.completions.create({
        messages: [
          {
            role: "system",
            content: "You are a creative writer who generates compelling story introductions. Create an engaging opening paragraph for a story."
          },
          {
            role: "user",
            content: `Generate an introduction for a ${storyData.customGenre || (Array.isArray(storyData.genre) ? storyData.genre.join(', ') : storyData.genre)} story set in a ${storyData.customSetting || (Array.isArray(storyData.setting) ? storyData.setting.join(', ') : storyData.setting)} world with a ${storyData.customMood || (Array.isArray(storyData.mood) ? storyData.mood.join(', ') : storyData.mood)} mood.
            
            Make it 2-3 paragraphs long, compelling, and evocative. This will be the opening of a story titled "${storyData.title}".`
          }
        ]
      });
      
      introTextarea.value = completion.content;
      storyData.introduction = completion.content;
      
    } catch (error) {
      console.error("Error generating introduction:", error);
      showIntroError(container);
    } finally {
      generateBtn.disabled = false;
      loadingEl.classList.add('hidden');
    }
  });
  
  function showIntroError(container) {
    const errorEl = document.createElement('div');
    errorEl.className = 'inline-error';
    errorEl.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="12" y1="8" x2="12" y2="12"></line>
        <line x1="12" y1="16" x2="12.01" y2="16"></line>
      </svg>
      <span>Failed to generate introduction. Please try again.</span>
    `;
    
    const btnContainer = container.querySelector('.form-row');
    btnContainer.appendChild(errorEl);
    
    setTimeout(() => {
      errorEl.remove();
    }, 5000);
  }
}

// STEP 3: Characters and relationships
function createCharactersStep(container, storyData) {
  container.innerHTML = `
    <div class="wizard-step-content">
      <h3>Characters & Relationships</h3>
      <p class="step-description">Define the main characters that will appear in your story and their relationships.</p>
      
      <div class="section-header">
        <h4>Characters</h4>
        <button id="add-character" class="wizard-btn small secondary">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          Add Character
        </button>
      </div>
      
      <div id="characters-container">
        ${storyData.characters.length > 0 ? 
          storyData.characters.map((char, index) => createCharacterEntry(char, index)).join('') : 
          createCharacterEntry({name: '', description: ''}, 0)}
      </div>
      
      <div class="section-header">
        <h4>Relationships</h4>
        <button id="add-relationship" class="wizard-btn small secondary" ${storyData.characters.length < 2 ? 'disabled' : ''}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          Add Relationship
        </button>
      </div>
      
      <div id="relationships-container">
        ${storyData.relationships.length > 0 ? 
          storyData.relationships.map((rel, index) => createRelationshipEntry(rel, index, storyData.characters)).join('') : 
          storyData.characters.length >= 2 ? 
            createRelationshipEntry({character1: storyData.characters[0].name, character2: storyData.characters[1].name, relationship: '', description: ''}, 0, storyData.characters) : 
            '<p class="empty-message">Add at least two characters to define relationships between them.</p>'}
      </div>
      
      <div class="form-row gap-small">
        <button id="generate-characters" class="wizard-btn secondary small">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7 10 12 15 17 10"></polyline>
            <line x1="12" y1="15" x2="12" y2="3"></line>
          </svg>
          Generate Example Characters
        </button>
        <div id="characters-loading" class="inline-loading hidden">
          <div class="loading-spinner small"></div>
          <span>Generating...</span>
        </div>
      </div>
      
      <div class="form-tip">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="16" x2="12" y2="12"></line>
          <line x1="12" y1="8" x2="12.01" y2="8"></line>
        </svg>
        <span>If you leave these fields empty, the AI will create characters as your story progresses.</span>
      </div>
    </div>
  `;
  
  // Add character button
  container.querySelector('#add-character').addEventListener('click', () => {
    const charactersContainer = container.querySelector('#characters-container');
    const newIndex = document.querySelectorAll('.character-entry').length;
    charactersContainer.insertAdjacentHTML('beforeend', createCharacterEntry({name: '', description: ''}, newIndex));
    
    // Enable relationship button if we now have at least 2 characters
    if (newIndex >= 1) { // We just added one, so there's at least 2 now
      container.querySelector('#add-relationship').disabled = false;
      
      // If we just got to 2 characters and no relationships exist yet, add an empty relationship row
      const relationshipsContainer = container.querySelector('#relationships-container');
      if (newIndex === 1 && document.querySelectorAll('.relationship-entry').length === 0) {
        relationshipsContainer.innerHTML = createRelationshipEntry({character1: storyData.characters[0].name, character2: storyData.characters[1].name, relationship: '', description: ''}, 0, storyData.characters);
      }
    }
    
    // Add remove handler
    setupRemoveHandlers(container);
    updateRelationshipSelects(container);
  });
  
  // Add relationship button
  container.querySelector('#add-relationship').addEventListener('click', () => {
    const relationshipsContainer = container.querySelector('#relationships-container');
    const newIndex = document.querySelectorAll('.relationship-entry').length;
    const emptyMessage = relationshipsContainer.querySelector('.empty-message');
    
    if (emptyMessage) emptyMessage.remove();
    
    relationshipsContainer.insertAdjacentHTML('beforeend', 
      createRelationshipEntry({character1: '', character2: '', relationship: '', description: ''}, newIndex, getCharactersFromForm())
    );
    
    // Add remove handler
    setupRemoveHandlers(container);
  });
  
  // Generate example characters
  const generateBtn = container.querySelector('#generate-characters');
  const loadingEl = container.querySelector('#characters-loading');
  
  generateBtn.addEventListener('click', async () => {
    try {
      generateBtn.disabled = true;
      loadingEl.classList.remove('hidden');
      
      const completion = await websim.chat.completions.create({
        messages: [
          {
            role: "system",
            content: `Generate appropriate characters and relationships for a story.
            Respond directly with JSON, following this JSON schema, and no other text.
            {
              "characters": [
                {"name": string, "description": string},
                {"name": string, "description": string},
                {"name": string, "description": string}
              ],
              "relationships": [
                {"character1": string, "character2": string, "relationship": string, "description": string},
                {"character1": string, "character2": string, "relationship": string, "description": string}
              ]
            }`
          },
          {
            role: "user",
            content: `Generate 3-4 well-developed characters and 2-3 relationships between them for a ${storyData.customGenre || (Array.isArray(storyData.genre) ? storyData.genre.join(', ') : storyData.genre)} story set in a ${storyData.customSetting || (Array.isArray(storyData.setting) ? storyData.setting.join(', ') : storyData.setting)} world with a ${storyData.customMood || (Array.isArray(storyData.mood) ? storyData.mood.join(', ') : storyData.mood)} mood.
            
            The story is titled "${storyData.title}".
            
            ${storyData.introduction ? `Story introduction: ${storyData.introduction}` : ""}
            
            Make the characters diverse and interesting, with clear motivations. Ensure relationships are meaningful and have depth.`
          }
        ],
        json: true
      });
      
      try {
        const result = JSON.parse(completion.content);
        
        if (result.characters && Array.isArray(result.characters)) {
          const charactersContainer = container.querySelector('#characters-container');
          charactersContainer.innerHTML = '';
          
          result.characters.forEach((character, index) => {
            charactersContainer.insertAdjacentHTML('beforeend', createCharacterEntry(character, index));
          });
          
          // Enable relationship button if we have characters
          if (result.characters.length >= 2) {
            container.querySelector('#add-relationship').disabled = false;
          }
          
          if (result.relationships && Array.isArray(result.relationships)) {
            const relationshipsContainer = container.querySelector('#relationships-container');
            relationshipsContainer.innerHTML = '';
            
            result.relationships.forEach((relationship, index) => {
              relationshipsContainer.insertAdjacentHTML('beforeend', 
                createRelationshipEntry(relationship, index, result.characters)
              );
            });
          }
          
          // Setup remove handlers and update relationship selects
          setupRemoveHandlers(container);
          updateRelationshipSelects(container);
        }
      } catch (parseError) {
        console.error("Failed to parse characters JSON:", parseError);
        showCharacterError(container);
      }
      
    } catch (error) {
      console.error("Error generating characters:", error);
      showCharacterError(container);
    } finally {
      generateBtn.disabled = false;
      loadingEl.classList.add('hidden');
    }
  });
  
  // Remove handlers for character and relationship entries
  setupRemoveHandlers(container);
  
  // Update relationship selects when character names change
  container.addEventListener('input', (e) => {
    if (e.target.classList.contains('character-name')) {
      updateRelationshipSelects(container);
    }
  });
  
  function createCharacterEntry(character, index) {
    return `
      <div class="character-entry" data-index="${index}">
        <div class="entry-header">
          <h5>Character ${index + 1}</h5>
          <button class="remove-btn remove-character" data-index="${index}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Name</label>
            <input type="text" class="character-name" placeholder="Character name" value="${character.name || ''}">
          </div>
        </div>
        <div class="form-group">
          <label>Description</label>
          <textarea class="character-description" rows="3" placeholder="Describe this character...">${character.description || ''}</textarea>
        </div>
      </div>
    `;
  }
  
  function createRelationshipEntry(relationship, index, characters) {
    // Create options from current characters
    const characterOptions = characters.map(char => 
      `<option value="${char.name}" ${relationship.character1 === char.name ? 'selected' : ''}>${char.name}</option>`
    ).join('');
    
    const character2Options = characters.map(char => 
      `<option value="${char.name}" ${relationship.character2 === char.name ? 'selected' : ''}>${char.name}</option>`
    ).join('');
    
    // Define common relationship types
    const relationshipTypes = [
      'Friends', 'Family', 'Rivals', 'Siblings', 'Parent/Child', 'Mentor/Student', 
      'Allies', 'Enemies', 'Lovers', 'Exes', 'Colleagues', 'Neighbors', 'Acquaintances'
    ];
    
    const relationshipOptions = relationshipTypes.map(type => 
      `<option value="${type}" ${relationship.relationship === type ? 'selected' : ''}>${type}</option>`
    ).join('');
    
    return `
      <div class="relationship-entry" data-index="${index}">
        <div class="entry-header">
          <h5>Relationship ${index + 1}</h5>
          <button class="remove-btn remove-relationship" data-index="${index}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
        <div class="form-row three-col">
          <div class="form-group">
            <label>Character 1</label>
            <select class="relationship-char1">
              <option value="">Select character</option>
              ${characterOptions}
            </select>
          </div>
          <div class="form-group">
            <label>Relationship</label>
            <select class="relationship-type">
              <option value="">Select type</option>
              ${relationshipOptions}
              <option value="custom" ${!relationshipTypes.includes(relationship.relationship) && relationship.relationship ? 'selected' : ''}>Other (custom)</option>
            </select>
          </div>
          <div class="form-group">
            <label>Character 2</label>
            <select class="relationship-char2">
              <option value="">Select character</option>
              ${character2Options}
            </select>
          </div>
        </div>
        <div class="form-group">
          <label>Description</label>
          <textarea class="relationship-description" rows="2" placeholder="Describe their relationship...">${relationship.description || ''}</textarea>
        </div>
      </div>
    `;
  }
  
  function setupRemoveHandlers(container) {
    // Character remove buttons
    container.querySelectorAll('.remove-character').forEach(btn => {
      btn.addEventListener('click', () => {
        const characterEntry = btn.closest('.character-entry');
        characterEntry.remove();
        
        // Renumber remaining character entries
        container.querySelectorAll('.character-entry').forEach((entry, index) => {
          entry.dataset.index = index;
          entry.querySelector('h5').textContent = `Character ${index + 1}`;
          entry.querySelector('.remove-btn').dataset.index = index;
        });
        
        // Update relationship character selects
        updateRelationshipSelects(container);
        
        // Disable relationship button if fewer than 2 characters
        if (container.querySelectorAll('.character-entry').length < 2) {
          container.querySelector('#add-relationship').disabled = true;
          
          // Show empty message if needed
          const relationshipsContainer = container.querySelector('#relationships-container');
          if (relationshipsContainer.querySelectorAll('.relationship-entry').length === 0 && !relationshipsContainer.querySelector('.empty-message')) {
            relationshipsContainer.innerHTML = '<p class="empty-message">Add at least two characters to define relationships between them.</p>';
          }
        }
      });
    });
    
    // Relationship remove buttons
    container.querySelectorAll('.remove-relationship').forEach(btn => {
      btn.addEventListener('click', () => {
        const relationshipEntry = btn.closest('.relationship-entry');
        relationshipEntry.remove();
        
        // Renumber remaining relationship entries
        container.querySelectorAll('.relationship-entry').forEach((entry, index) => {
          entry.dataset.index = index;
          entry.querySelector('h5').textContent = `Relationship ${index + 1}`;
          entry.querySelector('.remove-btn').dataset.index = index;
        });
        
        // Show empty message if no relationships and we have fewer than 2 characters
        const relationshipsContainer = container.querySelector('#relationships-container');
        if (relationshipsContainer.querySelectorAll('.relationship-entry').length === 0 && 
            container.querySelectorAll('.character-entry').length < 2 &&
            !relationshipsContainer.querySelector('.empty-message')) {
          relationshipsContainer.innerHTML = '<p class="empty-message">Add at least two characters to define relationships between them.</p>';
        }
      });
    });
  }
  
  function getCharactersFromForm() {
    const characters = [];
    container.querySelectorAll('.character-entry').forEach(entry => {
      const name = entry.querySelector('.character-name').value.trim();
      if (name) {
        characters.push({
          name: name,
          description: entry.querySelector('.character-description').value.trim()
        });
      }
    });
    return characters;
  }
  
  function updateRelationshipSelects(container) {
    const characters = getCharactersFromForm();
    
    const characterOptions = characters.map(char => 
      `<option value="${char.name}">${char.name}</option>`
    ).join('');
    
    // Update all select options while preserving current value
    container.querySelectorAll('.relationship-char1, .relationship-char2').forEach(select => {
      const currentValue = select.value;
      select.innerHTML = `<option value="">Select character</option>${characterOptions}`;
      
      // Restore previous value if it still exists in options
      if (currentValue && characters.some(char => char.name === currentValue)) {
        select.value = currentValue;
      }
    });
  }
  
  function showCharacterError(container) {
    const errorEl = document.createElement('div');
    errorEl.className = 'inline-error';
    errorEl.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="12" y1="8" x2="12" y2="12"></line>
        <line x1="12" y1="16" x2="12.01" y2="16"></line>
      </svg>
      <span>Failed to generate characters. Please try again.</span>
    `;
    
    const btnContainer = container.querySelector('.form-row');
    btnContainer.appendChild(errorEl);
    
    setTimeout(() => {
      errorEl.remove();
    }, 5000);
  }
}

// STEP 4: Locations
function createLocationsStep(container, storyData) {
  container.innerHTML = `
    <div class="wizard-step-content">
      <h3>Story Locations</h3>
      <p class="step-description">Define key locations where your story will take place.</p>
      
      <div class="section-header">
        <h4>Locations</h4>
        <button id="add-location" class="wizard-btn small secondary">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          Add Location
        </button>
      </div>
      
      <div id="locations-container">
        ${storyData.locations.length > 0 ? 
          storyData.locations.map((loc, index) => createLocationEntry(loc, index)).join('') : 
          createLocationEntry({name: '', description: ''}, 0)}
      </div>
      
      <div class="form-row gap-small">
        <button id="generate-locations" class="wizard-btn secondary small">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7 10 12 15 17 10"></polyline>
            <line x1="12" y1="15" x2="12" y2="3"></line>
          </svg>
          Generate Example Locations
        </button>
        <div id="locations-loading" class="inline-loading hidden">
          <div class="loading-spinner small"></div>
          <span>Generating...</span>
        </div>
      </div>
      
      <div class="form-tip">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="16" x2="12" y2="12"></line>
          <line x1="12" y1="8" x2="12.01" y2="8"></line>
        </svg>
        <span>If you leave these fields empty, the AI will create locations as your story progresses.</span>
      </div>
    </div>
  `;
  
  // Add location button
  container.querySelector('#add-location').addEventListener('click', () => {
    const locationsContainer = container.querySelector('#locations-container');
    const newIndex = document.querySelectorAll('.location-entry').length;
    locationsContainer.insertAdjacentHTML('beforeend', createLocationEntry({name: '', description: ''}, newIndex));
    
    // Add remove handler
    setupLocationRemoveHandlers(container);
  });
  
  // Generate example locations
  const generateBtn = container.querySelector('#generate-locations');
  const loadingEl = container.querySelector('#locations-loading');
  
  generateBtn.addEventListener('click', async () => {
    try {
      generateBtn.disabled = true;
      loadingEl.classList.remove('hidden');
      
      const completion = await websim.chat.completions.create({
        messages: [
          {
            role: "system",
            content: `Generate appropriate locations for a story.
            Respond directly with JSON, following this JSON schema, and no other text.
            {
              "locations": [
                {"name": string, "description": string},
                {"name": string, "description": string},
                {"name": string, "description": string}
              ]
            }`
          },
          {
            role: "user",
            content: `Generate 3-4 interesting locations for a ${storyData.customGenre || (Array.isArray(storyData.genre) ? storyData.genre.join(', ') : storyData.genre)} story set in a ${storyData.customSetting || (Array.isArray(storyData.setting) ? storyData.setting.join(', ') : storyData.setting)} world with a ${storyData.customMood || (Array.isArray(storyData.mood) ? storyData.mood.join(', ') : storyData.mood)} mood.
            
            The story is titled "${storyData.title}".
            
            ${storyData.introduction ? `Story introduction: ${storyData.introduction}` : ""}
            
            ${storyData.characters.length > 0 ? 
              `Characters in the story: ${storyData.characters.map(c => c.name).join(', ')}` : ""}
            
            Make the locations atmospheric and appropriate for the story's setting.`
          }
        ],
        json: true
      });
      
      try {
        const result = JSON.parse(completion.content);
        
        if (result.locations && Array.isArray(result.locations)) {
          const locationsContainer = container.querySelector('#locations-container');
          locationsContainer.innerHTML = '';
          
          result.locations.forEach((location, index) => {
            locationsContainer.insertAdjacentHTML('beforeend', createLocationEntry(location, index));
          });
          
          // Setup remove handlers
          setupLocationRemoveHandlers(container);
        }
      } catch (parseError) {
        console.error("Failed to parse locations JSON:", parseError);
        showLocationError(container);
      }
      
    } catch (error) {
      console.error("Error generating locations:", error);
      showLocationError(container);
    } finally {
      generateBtn.disabled = false;
      loadingEl.classList.add('hidden');
    }
  });
  
  // Remove handlers for location entries
  setupLocationRemoveHandlers(container);
  
  function createLocationEntry(location, index) {
    return `
      <div class="location-entry" data-index="${index}">
        <div class="entry-header">
          <h5>Location ${index + 1}</h5>
          <button class="remove-btn remove-location" data-index="${index}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Name</label>
            <input type="text" class="location-name" placeholder="Location name" value="${location.name || ''}">
          </div>
        </div>
        <div class="form-group">
          <label>Description</label>
          <textarea class="location-description" rows="3" placeholder="Describe this location...">${location.description || ''}</textarea>
        </div>
      </div>
    `;
  }
  
  function setupLocationRemoveHandlers(container) {
    container.querySelectorAll('.remove-location').forEach(btn => {
      btn.addEventListener('click', () => {
        const locationEntry = btn.closest('.location-entry');
        locationEntry.remove();
        
        // Renumber remaining location entries
        container.querySelectorAll('.location-entry').forEach((entry, index) => {
          entry.dataset.index = index;
          entry.querySelector('h5').textContent = `Location ${index + 1}`;
          entry.querySelector('.remove-btn').dataset.index = index;
        });
      });
    });
  }
  
  function showLocationError(container) {
    const errorEl = document.createElement('div');
    errorEl.className = 'inline-error';
    errorEl.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="12" y1="8" x2="12" y2="12"></line>
        <line x1="12" y1="16" x2="12.01" y2="16"></line>
      </svg>
      <span>Failed to generate locations. Please try again.</span>
    `;
    
    const btnContainer = container.querySelector('.form-row');
    btnContainer.appendChild(errorEl);
    
    setTimeout(() => {
      errorEl.remove();
    }, 5000);
  }
}

// STEP 5: History/backstory events
function createHistoryStep(container, storyData) {
  container.innerHTML = `
    <div class="wizard-step-content">
      <h3>Story History & Backstory</h3>
      <p class="step-description">Define key events that happened before your story begins.</p>
      
      <div class="section-header">
        <h4>Past Events</h4>
        <button id="add-event" class="wizard-btn small secondary">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          Add Event
        </button>
      </div>
      
      <div id="events-container">
        ${storyData.pastEvents.length > 0 ? 
          storyData.pastEvents.map((event, index) => createEventEntry(event, index)).join('') : 
          createEventEntry({name: '', description: ''}, 0)}
      </div>
      
      <div class="form-row gap-small">
        <button id="generate-events" class="wizard-btn secondary small">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7 10 12 15 17 10"></polyline>
            <line x1="12" y1="15" x2="12" y2="3"></line>
          </svg>
          Generate Example Events
        </button>
        <div id="events-loading" class="inline-loading hidden">
          <div class="loading-spinner small"></div>
          <span>Generating...</span>
        </div>
      </div>
      
      <div class="form-tip">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="16" x2="12" y2="12"></line>
          <line x1="12" y1="8" x2="12.01" y2="8"></line>
        </svg>
        <span>These events will populate your story's timeline and provide context for the narrative.</span>
      </div>
    </div>
  `;
  
  // Add event button
  container.querySelector('#add-event').addEventListener('click', () => {
    const eventsContainer = container.querySelector('#events-container');
    const newIndex = document.querySelectorAll('.event-entry').length;
    eventsContainer.insertAdjacentHTML('beforeend', createEventEntry({name: '', description: ''}, newIndex));
    
    // Add remove handler
    setupEventRemoveHandlers(container);
  });
  
  // Generate example events
  const generateBtn = container.querySelector('#generate-events');
  const loadingEl = container.querySelector('#events-loading');
  
  generateBtn.addEventListener('click', async () => {
    try {
      generateBtn.disabled = true;
      loadingEl.classList.remove('hidden');
      
      const completion = await websim.chat.completions.create({
        messages: [
          {
            role: "system",
            content: `Generate appropriate past events for a story.
            Respond directly with JSON, following this JSON schema, and no other text.
            {
              "events": [
                {"name": string, "description": string},
                {"name": string, "description": string},
                {"name": string, "description": string}
              ]
            }`
          },
          {
            role: "user",
            content: `Generate 3-4 significant past events for a ${storyData.customGenre || (Array.isArray(storyData.genre) ? storyData.genre.join(', ') : storyData.genre)} story set in a ${storyData.customSetting || (Array.isArray(storyData.setting) ? storyData.setting.join(', ') : storyData.setting)} world with a ${storyData.customMood || (Array.isArray(storyData.mood) ? storyData.mood.join(', ') : storyData.mood)} mood.
            
            The story is titled "${storyData.title}".
            
            ${storyData.introduction ? `Story introduction: ${storyData.introduction}` : ""}
            
            ${storyData.characters.length > 0 ? 
              `Characters in the story: ${storyData.characters.map(c => c.name).join(', ')}` : ""}
              
            ${storyData.locations.length > 0 ? 
              `Locations in the story: ${storyData.locations.map(l => l.name).join(', ')}` : ""}
            
            These events should have occurred before the story begins and provide important backstory.`
          }
        ],
        json: true
      });
      
      try {
        const result = JSON.parse(completion.content);
        
        if (result.events && Array.isArray(result.events)) {
          const eventsContainer = container.querySelector('#events-container');
          eventsContainer.innerHTML = '';
          
          result.events.forEach((event, index) => {
            eventsContainer.insertAdjacentHTML('beforeend', createEventEntry(event, index));
          });
          
          // Setup remove handlers
          setupEventRemoveHandlers(container);
        }
      } catch (parseError) {
        console.error("Failed to parse events JSON:", parseError);
        showEventError(container);
      }
      
    } catch (error) {
      console.error("Error generating events:", error);
      showEventError(container);
    } finally {
      generateBtn.disabled = false;
      loadingEl.classList.add('hidden');
    }
  });
  
  // Remove handlers for event entries
  setupEventRemoveHandlers(container);
  
  function createEventEntry(event, index) {
    return `
      <div class="event-entry" data-index="${index}">
        <div class="entry-header">
          <h5>Event ${index + 1}</h5>
          <button class="remove-btn remove-event" data-index="${index}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Event Name</label>
            <input type="text" class="event-name" placeholder="Event name" value="${event.name || ''}">
          </div>
        </div>
        <div class="form-group">
          <label>Description</label>
          <textarea class="event-description" rows="3" placeholder="Describe what happened...">${event.description || ''}</textarea>
        </div>
      </div>
    `;
  }
  
  function setupEventRemoveHandlers(container) {
    container.querySelectorAll('.remove-event').forEach(btn => {
      btn.addEventListener('click', () => {
        const eventEntry = btn.closest('.event-entry');
        eventEntry.remove();
        
        // Renumber remaining event entries
        container.querySelectorAll('.event-entry').forEach((entry, index) => {
          entry.dataset.index = index;
          entry.querySelector('h5').textContent = `Event ${index + 1}`;
          entry.querySelector('.remove-btn').dataset.index = index;
        });
      });
    });
  }
  
  function showEventError(container) {
    const errorEl = document.createElement('div');
    errorEl.className = 'inline-error';
    errorEl.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="12" y1="8" x2="12" y2="12"></line>
        <line x1="12" y1="16" x2="12.01" y2="16"></line>
      </svg>
      <span>Failed to generate events. Please try again.</span>
    `;
    
    const btnContainer = container.querySelector('.form-row');
    btnContainer.appendChild(errorEl);
    
    setTimeout(() => {
      errorEl.remove();
    }, 5000);
  }
}

// STEP 6: Finale/ending
function createFinaleStep(container, storyData) {
  container.innerHTML = `
    <div class="wizard-step-content">
      <h3>Story Finale</h3>
      <p class="step-description">Define how you'd like your story to conclude (optional).</p>
      
      <div class="form-group">
        <label for="finale-event">Finale Event (Optional)</label>
        <input type="text" id="finale-event" placeholder="Describe the climactic event of your story" value="${storyData.finaleEvent ? storyData.finaleEvent.event : ''}">
      </div>
      
      <div class="form-group">
        <label for="finale-description">Detailed Description</label>
        <textarea id="finale-description" rows="4" placeholder="Provide details about how the story should end...">${storyData.finaleEvent ? storyData.finaleEvent.description : ''}</textarea>
      </div>
      
      <div class="form-row">
        <div class="form-group">
          <label for="finale-characters">Key Characters Involved</label>
          <input type="text" id="finale-characters" placeholder="Character names (comma separated)" value="${storyData.finaleEvent && storyData.finaleEvent.characters ? Array.isArray(storyData.finaleEvent.characters) ? storyData.finaleEvent.characters.join(', ') : storyData.finaleEvent.characters : ''}">
        </div>
        
        <div class="form-group">
          <label for="finale-location">Location</label>
          <input type="text" id="finale-location" placeholder="Where will this finale take place?" value="${storyData.finaleEvent ? storyData.finaleEvent.location || '' : ''}">
        </div>
      </div>
      
      <div class="form-row gap-small">
        <button id="generate-finale" class="wizard-btn secondary small">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7 10 12 15 17 10"></polyline>
            <line x1="12" y1="15" x2="12" y2="3"></line>
          </svg>
          Generate Example Finale
        </button>
        <div id="finale-loading" class="inline-loading hidden">
          <div class="loading-spinner small"></div>
          <span>Generating...</span>
        </div>
      </div>
      
      <div class="form-tip">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="16" x2="12" y2="12"></line>
          <line x1="12" y1="8" x2="12.01" y2="8"></line>
        </svg>
        <span>If you provide a finale, the AI will try to guide the story toward this ending. Leave blank for the AI to determine the ending naturally.</span>
      </div>
    </div>
  `;
  
  // Generate example finale
  const generateBtn = container.querySelector('#generate-finale');
  const loadingEl = container.querySelector('#finale-loading');
  
  generateBtn.addEventListener('click', async () => {
    try {
      generateBtn.disabled = true;
      loadingEl.classList.remove('hidden');
      
      const completion = await websim.chat.completions.create({
        messages: [
          {
            role: "system",
            content: `Generate an appropriate finale for a story.
            Respond directly with JSON, following this JSON schema, and no other text.
            {
              "event": string,
              "description": string,
              "characters": [string],
              "location": string
            }`
          },
          {
            role: "user",
            content: `Generate a compelling finale for a ${storyData.customGenre || (Array.isArray(storyData.genre) ? storyData.genre.join(', ') : storyData.genre)} story set in a ${storyData.customSetting || (Array.isArray(storyData.setting) ? storyData.setting.join(', ') : storyData.setting)} world with a ${storyData.customMood || (Array.isArray(storyData.mood) ? storyData.mood.join(', ') : storyData.mood)} mood.
            
            The story is titled "${storyData.title}".
            
            ${storyData.introduction ? `Story introduction: ${storyData.introduction}` : ""}
            
            ${storyData.characters.length > 0 ? 
              `Characters in the story: ${storyData.characters.map(c => c.name).join(', ')}` : ""}
              
            ${storyData.locations.length > 0 ? 
              `Locations in the story: ${storyData.locations.map(l => l.name).join(', ')}` : ""}
              
            ${storyData.pastEvents.length > 0 ? 
              `Past events: ${storyData.pastEvents.map(e => e.name).join(', ')}` : ""}
            
            The finale should provide a satisfying conclusion to the narrative.`
          }
        ],
        json: true
      });
      
      try {
        const result = JSON.parse(completion.content);
        
        if (result) {
          document.getElementById('finale-event').value = result.event || '';
          document.getElementById('finale-description').value = result.description || '';
          
          if (result.characters && Array.isArray(result.characters)) {
            document.getElementById('finale-characters').value = result.characters.join(', ');
          }
          
          document.getElementById('finale-location').value = result.location || '';
        }
      } catch (parseError) {
        console.error("Failed to parse finale JSON:", parseError);
        showFinaleError(container);
      }
      
    } catch (error) {
      console.error("Error generating finale:", error);
      showFinaleError(container);
    } finally {
      generateBtn.disabled = false;
      loadingEl.classList.add('hidden');
    }
  });
  
  function showFinaleError(container) {
    const errorEl = document.createElement('div');
    errorEl.className = 'inline-error';
    errorEl.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="12" y1="8" x2="12" y2="12"></line>
        <line x1="12" y1="16" x2="12.01" y2="16"></line>
      </svg>
      <span>Failed to generate finale. Please try again.</span>
    `;
    
    const btnContainer = container.querySelector('.form-row');
    btnContainer.appendChild(errorEl);
    
    setTimeout(() => {
      errorEl.remove();
    }, 5000);
  }
}

// STEP 7: Review & Begin
function createReviewStep(container, storyData) {
  // Prepare summary data for review
  const characterSummary = storyData.characters.length > 0 ? 
    storyData.characters.map(c => `<li><strong>${c.name}</strong>: ${c.description.substring(0, 60)}${c.description.length > 60 ? '...' : ''}</li>`).join('') :
    '<li><em>No characters defined - AI will generate them.</em></li>';
    
  const locationSummary = storyData.locations.length > 0 ?
    storyData.locations.map(l => `<li><strong>${l.name}</strong>: ${l.description.substring(0, 60)}${l.description.length > 60 ? '...' : ''}</li>`).join('') :
    '<li><em>No locations defined - AI will generate them.</em></li>';
    
  const eventSummary = storyData.pastEvents.length > 0 ?
    storyData.pastEvents.map(e => `<li><strong>${e.name}</strong>: ${e.description.substring(0, 60)}${e.description.length > 60 ? '...' : ''}</li>`).join('') :
    '<li><em>No past events defined - story will begin fresh.</em></li>';
  
  const finaleSummary = storyData.finaleEvent ? 
    `<p><strong>${storyData.finaleEvent.event}</strong></p><p>${storyData.finaleEvent.description.substring(0, 100)}${storyData.finaleEvent.description.length > 100 ? '...' : ''}</p>` :
    '<p><em>No finale defined - AI will determine the ending naturally.</em></p>';
  
  const archetypesSummary = storyData.archetypes && storyData.archetypes.length > 0 ? 
    storyData.archetypes.map(a => `<li>${capitalize(a)}</li>`).join('') :
    '<li><em>No narrative archetypes selected</em></li>';
    
  const themesSummary = storyData.themes && storyData.themes.length > 0 ?
    storyData.themes.map(t => `<li>${capitalize(t)}</li>`).join('') :
    '<li><em>No themes selected</em></li>';
    
  const proseStyleSummary = storyData.proseStyle && storyData.proseStyle.length > 0 ?
    storyData.proseStyle.map(p => `<li>${capitalize(p)}</li>`).join('') :
    '<li><em>No prose style selected</em></li>';
  
  container.innerHTML = `
    <div class="wizard-step-content">
      <h3>Review Your Story Setup</h3>
      <p class="step-description">Here's a summary of your story configuration. When you're ready, click "Begin Story" to start your adventure.</p>
      
      <div class="review-container">
        <div class="review-section">
          <h4>Story Basics</h4>
          <p><strong>Title:</strong> ${storyData.title}</p>
          <p><strong>Genre:</strong> ${Array.isArray(storyData.genre) ? storyData.genre.join(", ") : storyData.customGenre || storyData.genre}</p>
          <p><strong>Setting:</strong> ${Array.isArray(storyData.setting) ? storyData.setting.join(", ") : storyData.customSetting || storyData.setting}</p>
          <p><strong>Mood:</strong> ${Array.isArray(storyData.mood) ? storyData.mood.join(", ") : storyData.customMood || storyData.mood}</p>
        </div>
        
        <div class="review-section">
          <h4>Narrative Archetypes</h4>
          <ul>${archetypesSummary}</ul>
        </div>
        
        <div class="review-section">
          <h4>Themes</h4>
          <ul>${themesSummary}</ul>
        </div>
        
        <div class="review-section">
          <h4>Prose Style</h4>
          <ul>${proseStyleSummary}</ul>
        </div>
        
        ${storyData.initialNotes ? `
        <div class="review-section">
          <h4>Initial Notes</h4>
          <p>${storyData.initialNotes}</p>
        </div>
        ` : ''}
        
        <div class="review-section">
          <h4>Introduction</h4>
          ${storyData.introduction ? 
            `<p>${storyData.introduction.substring(0, 200)}${storyData.introduction.length > 200 ? '...' : ''}</p>` : 
            '<p><em>No introduction provided - AI will generate the opening.</em></p>'}
        </div>
        
        <div class="review-section">
          <h4>Characters (${storyData.characters.length})</h4>
          <ul>${characterSummary}</ul>
        </div>
        
        <div class="review-section">
          <h4>Locations (${storyData.locations.length})</h4>
          <ul>${locationSummary}</ul>
        </div>
        
        <div class="review-section">
          <h4>Past Events (${storyData.pastEvents.length})</h4>
          <ul>${eventSummary}</ul>
        </div>
        
        <div class="review-section">
          <h4>Intended Finale</h4>
          ${finaleSummary}
        </div>
      </div>
      
      <div class="form-tip">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="16" x2="12" y2="12"></line>
          <line x1="12" y1="8" x2="12.01" y2="8"></line>
        </svg>
        <span>Click "Begin Story" to create your story with these settings. You can always modify the story as it progresses.</span>
      </div>
    </div>
  `;
}

// Helper function to capitalize first letter
function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}