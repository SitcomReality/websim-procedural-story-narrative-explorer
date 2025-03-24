// New module to handle finalizing story creation
export async function finalizeStoryCreation(container, onComplete, storyData) {
  try {
    showLoadingState(container, "Finalizing story setup...");
    
    // Create the new story with expanded settings
    const settings = {
      title: storyData.title,
      genre: storyData.genre,
      setting: storyData.setting,
      mood: storyData.mood,
      archetypes: storyData.archetypes,
      themes: storyData.themes,
      proseStyle: storyData.proseStyle,
      initialNotes: storyData.initialNotes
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

// Helper function to show loading state
function showLoadingState(container, message) {
  const loadingEl = document.createElement('div');
  loadingEl.className = 'wizard-loading';
  loadingEl.innerHTML = `
    <div class="loading-spinner"></div>
    <p>${message}</p>
  `;
  
  container.appendChild(loadingEl);
}

// Helper function to show error state
function showErrorState(container, errorMessage) {
  const errorEl = document.createElement('div');
  errorEl.className = 'wizard-error';
  errorEl.innerHTML = `
    <p>${errorMessage}</p>
    <button class="retry-button">Try Again</button>
  `;
  
  container.appendChild(errorEl);
  
  errorEl.querySelector('.retry-button').addEventListener('click', () => {
    errorEl.remove();
  });
}