import { CONFIG } from "../config.js";

export function initSplash(container, { onNewStory, onLoadStory }) {
  container.innerHTML = `
    <div class="splash-content">
      <h1>Story Narrative Explorer</h1>
      <p>Create procedurally generated stories with rich characters, events, and locations. Each story unfolds uniquely based on your settings.</p>
      <div class="splash-buttons">
        <button id="new-story-btn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          New Story
        </button>
        <button id="custom-story-btn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
          </svg>
          Custom Story
        </button>
        <button id="load-story-btn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          Load Story
        </button>
      </div>
    </div>
  `;

  container.querySelector("#new-story-btn").addEventListener("click", () => {
    showStorySettingsForm(container, { onNewStory, onLoadStory });
  });
  
  container.querySelector("#custom-story-btn").addEventListener("click", () => {
    showCustomStoryForm(container, { onNewStory, onLoadStory });
  });
  
  container.querySelector("#load-story-btn").addEventListener("click", () => {
    // Check if there's a saved story first
    const savedStory = localStorage.getItem("procedural_story_data");
    if (savedStory) {
      onLoadStory();
    } else {
      // Show a message if no story is found
      alert("No saved story found. Please create a new story.");
    }
  });
}

function showStorySettingsForm(container, { onNewStory, onLoadStory }) {
  // Clear container and add a form for configuring the new story
  const formContent = document.createElement("div");
  formContent.innerHTML = `
    <div class="story-settings-form">
      <h2>Configure Your New Story</h2>
      
      <div class="form-group">
        <label for="story-title">Story Title</label>
        <input type="text" id="story-title" value="${CONFIG.defaultTitle}" placeholder="Give your story a name">
      </div>
      
      <div class="form-group">
        <label for="story-genre">Genre</label>
        <select id="story-genre">
          ${CONFIG.genres.map(genre => 
            `<option value="${genre}" ${CONFIG.initialSettings.genre === genre ? "selected" : ""}>${capitalize(genre)}</option>`
          ).join('')}
        </select>
      </div>
      
      <div class="form-group">
        <label for="story-setting">Setting</label>
        <select id="story-setting">
          ${CONFIG.settings.map(setting => 
            `<option value="${setting}" ${CONFIG.initialSettings.setting === setting ? "selected" : ""}>${capitalize(setting)}</option>`
          ).join('')}
        </select>
      </div>
      
      <div class="form-group">
        <label for="story-mood">Mood</label>
        <select id="story-mood">
          ${CONFIG.moods.map(mood => 
            `<option value="${mood}" ${CONFIG.initialSettings.mood === mood ? "selected" : ""}>${capitalize(mood)}</option>`
          ).join('')}
        </select>
      </div>
      
      <div class="settings-buttons">
        <button id="start-story-btn">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M5 12h14M12 5l7 7-7 7"/>
          </svg>
          Begin Story
        </button>
        <button id="back-to-splash-btn">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
          Back
        </button>
      </div>
    </div>
  `;
  
  // Clear current content and add the form
  container.innerHTML = '';
  container.appendChild(formContent);
  
  // Handle form submission
  document.getElementById("start-story-btn").addEventListener("click", () => {
    const settings = {
      title: document.getElementById("story-title").value,
      genre: document.getElementById("story-genre").value,
      setting: document.getElementById("story-setting").value,
      mood: document.getElementById("story-mood").value
    };
    
    onNewStory(settings);
  });
  
  // Handle back button
  document.getElementById("back-to-splash-btn").addEventListener("click", () => {
    initSplash(container, { onNewStory, onLoadStory });
  });
}

function showCustomStoryForm(container, { onNewStory, onLoadStory }) {
  // Clear container first
  container.innerHTML = '';
  
  // Import and initialize the story setup wizard
  import('./storySetupWizard.js').then(module => {
    module.initStorySetupWizard(container, () => {
      onNewStory();
    });
  }).catch(error => {
    console.error("Error loading story setup wizard:", error);
    // Show error and return to splash
    container.innerHTML = `
      <div class="splash-content">
        <h1>Error</h1>
        <p>Failed to load the story setup wizard. Please try again.</p>
        <div class="splash-buttons">
          <button id="back-btn">Back to Splash</button>
        </div>
      </div>
    `;
    
    container.querySelector("#back-btn").addEventListener("click", () => {
      initSplash(container, { onNewStory, onLoadStory });
    });
  });
}

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}