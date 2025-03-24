/**
 * Story Setup Wizard - Step Content
 * This file contains the content and logic for each step in the story setup wizard.
 */
import { CONFIG } from "../../config.js";
import { storyData } from './wizardData.js';
import { createCharacterEntry, createRelationshipEntry, setupRemoveHandlers, updateRelationshipSelects } from './characterHelpers.js';
import { createLocationEntry, setupLocationRemoveHandlers } from './locationHelpers.js';
import { createEventEntry, setupEventRemoveHandlers } from './historyHelpers.js';
import { generateExampleIntroduction } from './promptGenerators.js';
import { generateExampleCharacters } from './promptGenerators.js';
import { generateExampleLocations } from './promptGenerators.js';
import { generateExampleEvents } from './promptGenerators.js';
import { generateExampleFinale } from './promptGenerators.js';
import { showCharacterError, showIntroError, showLocationError, showEventError, showFinaleError } from './uiHelpers.js';
import { getCharactersFromForm } from './characterHelpers.js';

// STEP 1: Basic story settings
export function createBasicsStep(container, storyData) {
  container.innerHTML = `
    <div class="wizard-step-content">
      <h3>Story Basics</h3>
      <p class="step-description">Start by setting up the fundamental details of your story.</p>
      
      <div class="form-group">
        <label for="story-title">Story Title</label>
        <input type="text" id="story-title" value="${storyData.title}" placeholder="Enter a title for your story">
      </div>
      
      <div class="form-row">
        <div class="form-group">
          <label for="story-genre">Genre</label>
          <select id="story-genre">
            <option value="custom">Custom Genre</option>
            ${CONFIG.genres.map(genre => 
              `<option value="${genre}" ${storyData.genre === genre ? "selected" : ""}>${capitalize(genre)}</option>`
            ).join('')}
          </select>
        </div>
        
        <div class="form-group custom-field ${storyData.genre === 'custom' ? '' : 'hidden'}" id="custom-genre-group">
          <label for="custom-genre">Custom Genre</label>
          <input type="text" id="custom-genre" value="${storyData.customGenre || ''}" placeholder="Describe your custom genre">
        </div>
      </div>
      
      <div class="form-row">
        <div class="form-group">
          <label for="story-setting">Setting</label>
          <select id="story-setting">
            <option value="custom">Custom Setting</option>
            ${CONFIG.settings.map(setting => 
              `<option value="${setting}" ${storyData.setting === setting ? "selected" : ""}>${capitalize(setting)}</option>`
            ).join('')}
          </select>
        </div>
        
        <div class="form-group custom-field ${storyData.setting === 'custom' ? '' : 'hidden'}" id="custom-setting-group">
          <label for="custom-setting">Custom Setting</label>
          <input type="text" id="custom-setting" value="${storyData.customSetting || ''}" placeholder="Describe your custom setting">
        </div>
      </div>
      
      <div class="form-row">
        <div class="form-group">
          <label for="story-mood">Mood</label>
          <select id="story-mood">
            <option value="custom">Custom Mood</option>
            ${CONFIG.moods.map(mood => 
              `<option value="${mood}" ${storyData.mood === mood ? "selected" : ""}>${capitalize(mood)}</option>`
            ).join('')}
          </select>
        </div>
        
        <div class="form-group custom-field ${storyData.mood === 'custom' ? '' : 'hidden'}" id="custom-mood-group">
          <label for="custom-mood">Custom Mood</label>
          <input type="text" id="custom-mood" value="${storyData.customMood || ''}" placeholder="Describe your custom mood">
        </div>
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
  
  // Toggle custom fields visibility based on selection
  const genreSelect = container.querySelector('#story-genre');
  const settingSelect = container.querySelector('#story-setting');
  const moodSelect = container.querySelector('#story-mood');
  
  genreSelect.addEventListener('change', function() {
    container.querySelector('#custom-genre-group').classList.toggle('hidden', this.value !== 'custom');
  });
  
  settingSelect.addEventListener('change', function() {
    container.querySelector('#custom-setting-group').classList.toggle('hidden', this.value !== 'custom');
  });
  
  moodSelect.addEventListener('change', function() {
    container.querySelector('#custom-mood-group').classList.toggle('hidden', this.value !== 'custom');
  });
}

// STEP 2: Introduction text
export function createIntroductionStep(container, storyData) {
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
        await generateExampleIntroduction(container, storyData)
  });
}

// STEP 3: Characters and relationships
export function createCharactersStep(container, storyData) {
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
    await generateExampleCharacters(container, storyData)
  });
  
  // Remove handlers for character and relationship entries
  setupRemoveHandlers(container);
  
  // Update relationship selects when character names change
  container.addEventListener('input', (e) => {
    if (e.target.classList.contains('character-name')) {
      updateRelationshipSelects(container);
    }
  });
}

// STEP 4: Locations
export function createLocationsStep(container, storyData) {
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
    await generateExampleLocations(container, storyData)
  });
  
  // Remove handlers for location entries
  setupLocationRemoveHandlers(container);
}

// STEP 5: History/backstory events
export function createHistoryStep(container, storyData) {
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
    await generateExampleEvents(container, storyData)
  });
  
  // Remove handlers for event entries
  setupEventRemoveHandlers(container);
}

// STEP 6: Finale/ending
export function createFinaleStep(container, storyData) {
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
    await generateExampleFinale(container, storyData)
  });
}

// STEP 7: Review & Begin
export function createReviewStep(container, storyData) {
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
  
  container.innerHTML = `
    <div class="wizard-step-content">
      <h3>Review Your Story Setup</h3>
      <p class="step-description">Here's a summary of your story configuration. When you're ready, click "Begin Story" to start your adventure.</p>
      
      <div class="review-container">
        <div class="review-section">
          <h4>Story Basics</h4>
          <p><strong>Title:</strong> ${storyData.title}</p>
          <p><strong>Genre:</strong> ${storyData.customGenre || storyData.genre}</p>
          <p><strong>Setting:</strong> ${storyData.customSetting || storyData.setting}</p>
          <p><strong>Mood:</strong> ${storyData.customMood || storyData.mood}</p>
        </div>
        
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