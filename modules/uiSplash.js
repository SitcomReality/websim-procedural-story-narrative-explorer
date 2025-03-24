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
      <div class="storage-info">
        <p>Storage usage: <span id="storage-percentage">Calculating...</span></p>
      </div>
    </div>
  `;

  // Update storage usage information
  updateStorageInfo();

  container.querySelector("#new-story-btn").addEventListener("click", async () => {
    showStorySettingsForm(container, { onNewStory, onLoadStory });
  });
  
  container.querySelector("#custom-story-btn").addEventListener("click", () => {
    showCustomStoryForm(container, { onNewStory, onLoadStory });
  });
  
  container.querySelector("#load-story-btn").addEventListener("click", () => {
    showStoriesList(container, { onNewStory, onLoadStory });
  });
}

function updateStorageInfo() {
  import('./storyStorage.js').then(module => {
    const storageInfo = module.calculateStorageUsage();
    const storageEl = document.getElementById("storage-percentage");
    
    if (storageEl) {
      if (storageInfo.error) {
        storageEl.textContent = "Unable to calculate";
      } else {
        storageEl.textContent = `${storageInfo.percentage}% (${storageInfo.used}KB / ${storageInfo.limit}KB)`;
      }
    }
  }).catch(err => {
    console.error("Error loading storage module:", err);
    const storageEl = document.getElementById("storage-percentage");
    if (storageEl) {
      storageEl.textContent = "Unable to calculate";
    }
  });
}

function showStoriesList(container, { onNewStory, onLoadStory }) {
  import('./storyStorage.js').then(module => {
    const storyIndex = module.getStoryIndex();
    
    if (!storyIndex || storyIndex.length === 0) {
      alert("No saved stories found. Please create a new story.");
      return;
    }
    
    // Format date for display
    const formatDate = (dateStr) => {
      const date = new Date(dateStr);
      return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
    };
    
    const listContent = document.createElement("div");
    listContent.className = "stories-list-container";
    listContent.innerHTML = `
      <div class="story-settings-form stories-list">
        <h2>Your Stories</h2>
        <div class="stories-grid">
          ${storyIndex.map(story => `
            <div class="story-card" data-id="${story.id}">
              <h3>${story.title}</h3>
              <p class="story-date">Created: ${formatDate(story.creationDate || 'Unknown')}</p>
              <div class="story-actions">
                <button class="load-story-action" data-id="${story.id}">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M5 12h14M12 5l7 7-7 7"/>
                  </svg>
                  Load
                </button>
                <button class="import-to-wizard-action" data-id="${story.id}">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M16 16v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h2"/>
                    <rect x="8" y="2" width="13" height="13" rx="2"/>
                  </svg>
                  Use as Template
                </button>
                <button class="delete-story-action" data-id="${story.id}">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                    <line x1="10" y1="11" x2="10" y2="17"/>
                    <line x1="14" y1="11" x2="14" y2="17"/>
                  </svg>
                  Delete
                </button>
              </div>
            </div>
          `).join('')}
        </div>
        <div class="settings-buttons">
          <button id="back-to-splash-btn">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7"/>
            </svg>
            Back
          </button>
        </div>
      </div>
    `;
    
    // Clear current content and add the list
    container.innerHTML = '';
    container.appendChild(listContent);
    
    // Handle load story button clicks
    listContent.querySelectorAll('.load-story-action').forEach(btn => {
      btn.addEventListener('click', () => {
        const storyId = btn.getAttribute('data-id');
        module.loadStory(storyId);
        onLoadStory();
      });
    });

    // Handle import to wizard button clicks
    listContent.querySelectorAll('.import-to-wizard-action').forEach(btn => {
      btn.addEventListener('click', () => {
        const storyId = btn.getAttribute('data-id');
        showCustomStoryForm(container, { onNewStory, onLoadStory }, storyId);
      });
    });
    
    // Handle delete story button clicks
    listContent.querySelectorAll('.delete-story-action').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation(); // Prevent bubbling to parent which might trigger load
        
        const storyId = btn.getAttribute('data-id');
        const storyTitle = storyIndex.find(s => s.id === storyId)?.title || 'this story';
        
        if (confirm(`Are you sure you want to delete "${storyTitle}"? This cannot be undone.`)) {
          module.deleteStory(storyId);
          
          // Refresh the list to show updated stories
          showStoriesList(container, { onNewStory, onLoadStory });
          
          // Update storage info
          updateStorageInfo();
        }
      });
    });
    
    // Handle back button
    listContent.querySelector("#back-to-splash-btn").addEventListener("click", () => {
      initSplash(container, { onNewStory, onLoadStory });
    });
    
  }).catch(err => {
    console.error("Error loading story storage module:", err);
    alert("An error occurred while loading your stories. Please try again.");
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
        <label>Genre (Select multiple if desired)</label>
        <div class="checkbox-container">
          ${CONFIG.genres.map(genre => 
            `<label class="checkbox-label">
              <input type="checkbox" name="genre" value="${genre}" ${CONFIG.initialSettings.genre.includes(genre) ? "checked" : ""}>
              ${capitalize(genre)}
            </label>`
          ).join('')}
        </div>
      </div>
      
      <div class="form-group">
        <label>Setting (Select multiple if desired)</label>
        <div class="checkbox-container">
          ${CONFIG.settings.map(setting => 
            `<label class="checkbox-label">
              <input type="checkbox" name="setting" value="${setting}" ${CONFIG.initialSettings.setting.includes(setting) ? "checked" : ""}>
              ${capitalize(setting)}
            </label>`
          ).join('')}
        </div>
      </div>
      
      <div class="form-group">
        <label>Mood (Select multiple if desired)</label>
        <div class="checkbox-container">
          ${CONFIG.moods.map(mood => 
            `<label class="checkbox-label">
              <input type="checkbox" name="mood" value="${mood}" ${CONFIG.initialSettings.mood.includes(mood) ? "checked" : ""}>
              ${capitalize(mood)}
            </label>`
          ).join('')}
        </div>
      </div>
      
      <div class="form-group">
        <label>Narrative Archetypes (Optional)</label>
        <div class="checkbox-container">
          ${CONFIG.archetypes.map(archetype => 
            `<label class="checkbox-label">
              <input type="checkbox" name="archetypes" value="${archetype}">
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
              <input type="checkbox" name="themes" value="${theme}">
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
              <input type="checkbox" name="proseStyle" value="${style}">
              ${capitalize(style)}
            </label>`
          ).join('')}
        </div>
      </div>
      
      <div class="form-group">
        <label for="initial-notes">Initial Notes (Optional)</label>
        <textarea id="initial-notes" rows="4" placeholder="Add any additional notes or details for the AI to consider..."></textarea>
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
  document.getElementById("start-story-btn").addEventListener("click", async () => {
    // Get checkbox selections
    const getSelectedCheckboxValues = (name) => {
      const checkboxes = document.querySelectorAll(`input[name="${name}"]:checked`);
      return Array.from(checkboxes).map(checkbox => checkbox.value);
    };
    
    const settings = {
      title: document.getElementById("story-title").value,
      genre: getSelectedCheckboxValues("genre"),
      setting: getSelectedCheckboxValues("setting"),
      mood: getSelectedCheckboxValues("mood"),
      archetypes: getSelectedCheckboxValues("archetypes"),
      themes: getSelectedCheckboxValues("themes"),
      proseStyle: getSelectedCheckboxValues("proseStyle"),
      initialNotes: document.getElementById("initial-notes").value
    };
    
    // Fallback if nothing selected
    if (settings.genre.length === 0) settings.genre = [CONFIG.initialSettings.genre[0]];
    if (settings.setting.length === 0) settings.setting = [CONFIG.initialSettings.setting[0]];
    if (settings.mood.length === 0) settings.mood = [CONFIG.initialSettings.mood[0]];
    
    // Show loading indicator
    const loadingIndicator = document.createElement('div');
    loadingIndicator.className = 'wizard-loading';
    loadingIndicator.innerHTML = `
      <div class="loading-spinner"></div>
      <p>Creating your story and generating first page...</p>
    `;
    container.appendChild(loadingIndicator);
    
    try {
      // Create the new story
      import('./storyStorage.js').then(async module => {
        // Create the new story with settings
        module.createNewStory(settings);
        
        // Generate the first page
        await import('./storyCore.js').then(async coreModule => {
          await coreModule.storyCoreInstance.generateNextPage();
          
          // Save the story with the first page
          module.saveStory();
          
          // Remove loading indicator
          loadingIndicator.remove();
          
          // Continue to the story view
          onNewStory(settings);
        });
      });
    } catch (error) {
      console.error("Error creating story:", error);
      loadingIndicator.innerHTML = `
        <p>Error creating story. Please try again.</p>
        <button class="retry-button">Retry</button>
      `;
      
      loadingIndicator.querySelector('.retry-button').addEventListener('click', () => {
        loadingIndicator.remove();
      });
    }
  });
  
  // Handle back button
  document.getElementById("back-to-splash-btn").addEventListener("click", () => {
    initSplash(container, { onNewStory, onLoadStory });
  });
}

function showCustomStoryForm(container, { onNewStory, onLoadStory }, storyId = null) {
  // Clear container first
  container.innerHTML = '';
  
  // Import and initialize the story setup wizard
  import('./storySetupWizard.js').then(module => {
    module.initStorySetupWizard(container, () => {
      onNewStory();
    }, () => {
      // This is the cancel callback - go back to splash
      initSplash(container, { onNewStory, onLoadStory });
    }, storyId);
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