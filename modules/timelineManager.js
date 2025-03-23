import { storyCoreInstance } from "./storyCore.js";
import { CONFIG } from "../config.js";
import { createInfoPanel, getOptimalPanelPosition } from "./uiInfoPanel.js";

export class TimelineManager {
  constructor() {
    this.timeline = {
      past: [],    // Historical events 
      present: {}, // Current story point
      future: [],  // Predicted future events
      finale: null // The intended ending
    };
  }

  // Initialize the timeline based on current story state
  async initializeTimeline() {
    try {
      // Set present point based on current story state
      this.timeline.present = {
        pageIndex: storyCoreInstance.pages.length - 1,
        summary: "Current story point"
      };
      
      // Initialize timeline with empty arrays if undefined
      if (!this.timeline.past) this.timeline.past = [];
      if (!this.timeline.future) this.timeline.future = [];
      
      // Generate or retrieve finale event if enabled
      if (CONFIG.timelineSettings.enableFinaleEvent) {
        if (!storyCoreInstance.finaleEvent) {
          await storyCoreInstance.setFinaleEvent();
        }
        
        this.timeline.finale = storyCoreInstance.finaleEvent;
      }
      
      // Generate predicted future events
      await this.predictFutureEvents();
      
      // Populate past events from story history
      this.populatePastEvents();
      
      return this.timeline;
    } catch (error) {
      console.error("Error initializing timeline:", error);
      // Ensure timeline has valid structure even after errors
      this.timeline = {
        past: [],
        present: { summary: "Error initializing timeline" },
        future: [],
        finale: null
      };
      return this.timeline;
    }
  }
  
  // Generate a prediction of future story events
  async predictFutureEvents() {
    try {
      const completion = await websim.chat.completions.create({
        messages: [
          {
            role: "system",
            content: `Based on the current story state, predict the next ${CONFIG.timelineSettings.futurePredictionCount} major story events.
            Consider all characters, locations, and story elements provided.
            Respond with JSON in this format:
            [
              {
                "event": "Brief event description",
                "pagesAway": number,
                "characters": ["character names involved"],
                "location": "location name",
                "importance": number from 1-10
              }
            ]`
          },
          {
            role: "user",
            content: `Current story context: ${storyCoreInstance.pages.slice(-1)[0] || "Story beginning"}
            
            Characters: ${JSON.stringify(storyCoreInstance.characters)}
            Locations: ${JSON.stringify(storyCoreInstance.locations)}
            Past events: ${JSON.stringify(storyCoreInstance.events)}
            Story genre: ${storyCoreInstance.settings.genre}
            Story setting: ${storyCoreInstance.settings.setting}
            Story mood: ${storyCoreInstance.settings.mood}`
          }
        ],
        json: true
      });
      
      try {
        this.timeline.future = JSON.parse(completion.content);
      } catch (parseError) {
        console.error("Failed to parse future timeline JSON, using content directly:", parseError);
        // If we can't parse the JSON, create a dummy structure to avoid breaking the timeline
        this.timeline.future = [];
        for (let i = 0; i < 3; i++) {
          this.timeline.future.push({
            event: "Upcoming story event",
            pagesAway: i + 1,
            characters: [],
            location: "Unknown location",
            importance: 5
          });
        }
      }
      
      // Validate that we got an array back
      if (!Array.isArray(this.timeline.future)) {
        console.error("Future timeline data is not an array, resetting to empty array");
        this.timeline.future = [];
      }
      
      return this.timeline.future;
    } catch (error) {
      console.error("Error predicting future events:", error);
      this.timeline.future = [{ 
        event: "Error predicting future events", 
        pagesAway: 1,
        importance: 5 
      }];
      return this.timeline.future;
    }
  }
  
  // Update timeline after advancing the story
  async updateTimelineAfterPageTurn() {
    // Move "present" to past
    if (this.timeline.present) {
      this.timeline.past.push(this.timeline.present);
    }
    
    // If we had future predictions, take the next one as present
    if (this.timeline.future.length > 0) {
      this.timeline.present = this.timeline.future.shift();
    } else {
      this.timeline.present = {
        pageIndex: storyCoreInstance.pages.length - 1,
        summary: "Current point in story"
      };
    }
    
    // Update future predictions to account for new story state
    await this.predictFutureEvents();
    
    // Evaluate if finale is still achievable
    if (this.timeline.finale) {
      await storyCoreInstance.evaluateFinaleAchievability();
      this.timeline.finale = storyCoreInstance.finaleEvent;
    }
    
    return this.timeline;
  }
  
  // Extract past events from story history
  populatePastEvents() {
    // Start with a fresh set of past events
    this.timeline.past = [];
    
    // For each past page, create a timeline entry
    storyCoreInstance.pages.forEach((page, index) => {
      if (index < storyCoreInstance.pages.length - 1) { // All except current page
        const relatedEvents = storyCoreInstance.events.filter(
          event => event.pageIndex === index || event.pageIndex === undefined
        );
        
        this.timeline.past.push({
          pageIndex: index,
          summary: this.generateSummaryFromPage(page),
          events: relatedEvents
        });
      }
    });
    
    return this.timeline.past;
  }
  
  // Generate a brief summary from page content
  generateSummaryFromPage(pageContent) {
    // Simple summary generation - just take first 40 characters
    // In a real implementation, this would use the AI to generate a proper summary
    return pageContent.substring(0, 40) + "...";
  }
  
  // Render the timeline into a provided container
  renderTimeline(container) {
    if (!container) return;
    
    container.innerHTML = `
      <div class="timeline-resize-handle" title="Drag to resize"></div>
      <button class="timeline-collapse-toggle">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="7 11 12 6 17 11"></polyline>
          <polyline points="7 17 12 12 17 17"></polyline>
        </svg>
        Minimize
      </button>
      <h3 class="timeline-title">Story Timeline</h3>
      <div class="timeline-container">
        <div class="timeline-past"></div>
        <div class="timeline-present"></div>
        <div class="timeline-future"></div>
        ${CONFIG.timelineSettings.enableFinaleEvent && this.timeline.finale ? 
          `<div class="timeline-finale"></div>` : ''}
      </div>
    `;
    
    const pastContainer = container.querySelector('.timeline-past');
    const presentContainer = container.querySelector('.timeline-present');
    const futureContainer = container.querySelector('.timeline-future');
    const finaleContainer = container.querySelector('.timeline-finale');
    
    // Render past events
    if (Array.isArray(this.timeline.past) && this.timeline.past.length > 0) {
      this.timeline.past.forEach(event => {
        const eventEl = document.createElement('div');
        eventEl.className = 'timeline-event past-event';
        eventEl.innerHTML = `
          <div class="timeline-point"></div>
          <div class="timeline-content">
            <span class="timeline-page">Page ${event.pageIndex + 1}</span>
            <p>${event.summary}</p>
            <div class="timeline-details">
              ${event.events && event.events.length ? 
                `<strong>Events:</strong> ${event.events.map(e => e.name).join(', ')}` : ''}
            </div>
          </div>
        `;
        
        pastContainer.appendChild(eventEl);
      });
    } else {
      // Display message when no past events exist
      const emptyPast = document.createElement('div');
      emptyPast.className = 'timeline-event empty-event';
      emptyPast.innerHTML = `
        <div class="timeline-point"></div>
        <div class="timeline-content">
          <p>No past events</p>
        </div>
      `;
      pastContainer.appendChild(emptyPast);
    }
    
    // Render present
    if (this.timeline.present && Object.keys(this.timeline.present).length > 0) {
      const presentEl = document.createElement('div');
      presentEl.className = 'timeline-event present-event';
      presentEl.innerHTML = `
        <div class="timeline-point present-point"></div>
        <div class="timeline-content">
          <span class="timeline-page">Current</span>
          <p>${this.timeline.present.summary || "Present moment"}</p>
          ${this.timeline.present.characters ? 
            `<div class="timeline-details">
              <strong>Characters:</strong> ${this.timeline.present.characters ? this.timeline.present.characters.join(', ') : ''}
              ${this.timeline.present.location ? `<br><strong>Location:</strong> ${this.timeline.present.location}` : ''}
            </div>` : ''}
        </div>
      `;
      
      presentContainer.appendChild(presentEl);
    } else {
      // Display placeholder for empty present
      const emptyPresent = document.createElement('div');
      emptyPresent.className = 'timeline-event present-event';
      emptyPresent.innerHTML = `
        <div class="timeline-point present-point"></div>
        <div class="timeline-content">
          <span class="timeline-page">Current</span>
          <p>Story beginning</p>
        </div>
      `;
      presentContainer.appendChild(emptyPresent);
    }
    
    // Render future events with null check
    if (Array.isArray(this.timeline.future) && this.timeline.future.length > 0) {
      this.timeline.future.forEach((event, index) => {
        const eventEl = document.createElement('div');
        eventEl.className = 'timeline-event future-event';
        eventEl.innerHTML = `
          <div class="timeline-point"></div>
          <div class="timeline-content">
            <span class="timeline-page">In ${event.pagesAway} page${event.pagesAway !== 1 ? 's' : ''}</span>
            <p>${event.event}</p>
            <div class="timeline-details">
              ${event.characters ? `<strong>Characters:</strong> ${event.characters.join(', ')}<br>` : ''}
              ${event.location ? `<strong>Location:</strong> ${event.location}<br>` : ''}
              ${event.importance ? `<strong>Importance:</strong> ${event.importance}/10` : ''}
            </div>
          </div>
        `;
        
        futureContainer.appendChild(eventEl);
      });
    } else {
      // Display message when future predictions failed or don't exist
      const emptyFuture = document.createElement('div');
      emptyFuture.className = 'timeline-event empty-event';
      emptyFuture.innerHTML = `
        <div class="timeline-point"></div>
        <div class="timeline-content">
          <p>Future predictions loading...</p>
        </div>
      `;
      futureContainer.appendChild(emptyFuture);
    }
    
    // Render finale event if it exists
    if (finaleContainer && this.timeline.finale) {
      const finaleEl = document.createElement('div');
      finaleEl.className = `timeline-event finale-event ${this.timeline.finale.achievable ? 'achievable' : 'unachievable'}`;
      finaleEl.innerHTML = `
        <div class="timeline-point finale-point"></div>
        <div class="timeline-content finale-content">
          <span class="timeline-page">Finale</span>
          <p>${this.timeline.finale.event}</p>
          <div class="timeline-details">
            ${this.timeline.finale.characters ? 
              `<strong>Characters:</strong> ${Array.isArray(this.timeline.finale.characters) ? 
                this.timeline.finale.characters.join(', ') : this.timeline.finale.characters}<br>` : ''}
            ${this.timeline.finale.location ? 
              `<strong>Location:</strong> ${this.timeline.finale.location}<br>` : ''}
            ${this.timeline.finale.achievable === false ? 
              `<span class="unachievable-reason">Unachievable: ${this.timeline.finale.achievabilityReason || 'Current trajectory diverges from this ending'}</span>` : ''}
          </div>
        </div>
      `;
      
      finaleContainer.appendChild(finaleEl);
      
      // Add click handler for finale event
      finaleEl.querySelector('.timeline-content').addEventListener('click', (e) => {
        e.stopPropagation();
        this.showFinaleEventDetails(this.timeline.finale, e);
      });
    }
    
    // Modify the click handlers for timeline content
    container.querySelectorAll('.timeline-content').forEach(content => {
      content.addEventListener('click', (e) => {
        e.stopPropagation();
        
        // Get the event data
        const eventEl = content.closest('.timeline-event');
        const eventType = eventEl.classList.contains('past-event') ? 'past' : 
                        eventEl.classList.contains('present-event') ? 'present' : 
                        eventEl.classList.contains('future-event') ? 'future' : 'finale';
        
        // Determine which timeline item was clicked
        let eventData;
        if (eventType === 'past') {
          const index = Array.from(pastContainer.children).indexOf(eventEl);
          eventData = this.timeline.past[index];
        } else if (eventType === 'present') {
          eventData = this.timeline.present;
        } else if (eventType === 'future') {
          const index = Array.from(futureContainer.children).indexOf(eventEl);
          eventData = this.timeline.future[index];
        } else {
          eventData = this.timeline.finale;
        }
        
        // Show details in a tooltip panel
        if (eventType === 'finale') {
          this.showFinaleEventDetails(eventData, e);
        } else {
          this.showTimelineEventDetails(eventData, eventType, e);
        }
      });
    });
    
    // Add resize functionality
    this.setupTimelineResize(container);
    
    // Add click handler for document to close expanded timeline contents
    document.addEventListener('click', (e) => {
      // If the click is not on a timeline content element
      if (!e.target.closest('.timeline-content')) {
        // Close all expanded timeline contents
        document.querySelectorAll('.timeline-content.expanded').forEach(el => {
          el.classList.remove('expanded');
        });
      }
    });
  }

  // Show timeline event details
  showTimelineEventDetails(event, eventType, clickEvent) {
    // Import the enhanced info panel dynamically
    import("./infoPanel.js").then(module => {
      // Create info panel content
      let title;
      if (eventType === 'past') {
        title = `Past Event - Page ${event.pageIndex + 1}`;
      } else if (eventType === 'present') {
        title = 'Current Story Point';
      } else {
        title = `Future Event (${event.pagesAway} page${event.pagesAway !== 1 ? 's' : ''} ahead)`;
      }
      
      // Build content based on event type
      let content = '';
      
      if (eventType === 'past' || eventType === 'present') {
        content += `<p>${event.summary || "No summary available."}</p>`;
        
        if (event.events && event.events.length) {
          content += `<h5>Associated Events:</h5>`;
          event.events.forEach(e => {
            content += `<p><span class="highlight-event">${e.name}</span>: ${e.description || "No description"}</p>`;
          });
        }
      } else {
        // Future event
        content += `<p><strong>Event:</strong> ${event.event}</p>`;
        
        if (event.characters && event.characters.length) {
          content += `<h5>Characters Involved:</h5>`;
          content += `<p>${event.characters.map(c => `<span class="highlight-character">${c}</span>`).join(', ')}</p>`;
        }
        
        if (event.location) {
          content += `<p><strong>Location:</strong> <span class="highlight-location">${event.location}</span></p>`;
        }
        
        if (event.importance) {
          content += `<p><strong>Significance:</strong> ${event.importance}/10</p>`;
        }
      }
      
      // Get position based on the click event
      const position = {
        x: clickEvent.clientX,
        y: clickEvent.clientY
      };
      
      // Create the panel with content and position using the enhanced version
      module.createEnhancedInfoPanel(title, content, position);
    }).catch(error => {
      console.error("Error importing infoPanel module:", error);
      // Fallback to original createInfoPanel
      createInfoPanel(title, content, position);
    });
  }

  // Show finale event details
  showFinaleEventDetails(finaleEvent, clickEvent) {
    import("./infoPanel.js").then(module => {
      // Create title
      const title = `Story Finale: ${finaleEvent.userProvided ? '(User Defined)' : '(AI Generated)'}`;
      
      // Build content
      let content = `
        <p><strong>Event:</strong> ${finaleEvent.event}</p>
        <p>${finaleEvent.description || 'No detailed description available.'}</p>
      `;
      
      if (finaleEvent.characters && (typeof finaleEvent.characters === 'string' || finaleEvent.characters.length)) {
        content += `<h5>Key Characters:</h5>`;
        if (typeof finaleEvent.characters === 'string') {
          content += `<p><span class="highlight-character">${finaleEvent.characters}</span></p>`;
        } else {
          content += `<p>${finaleEvent.characters.map(c => `<span class="highlight-character">${c}</span>`).join(', ')}</p>`;
        }
      }
      
      if (finaleEvent.location) {
        content += `<p><strong>Location:</strong> <span class="highlight-location">${finaleEvent.location}</span></p>`;
      }
      
      if (finaleEvent.achievable === false) {
        content += `
          <div class="unachievable-finale">
            <h5>⚠️ Currently Unachievable</h5>
            <p>${finaleEvent.achievabilityReason || 'The current story trajectory makes this ending difficult to reach naturally.'}</p>
            ${finaleEvent.userProvided ? 
              `<p><em>Since this is a user-defined ending, the story will try to work toward it, but may not reach it exactly as specified.</em></p>` : 
              `<p><em>The system will generate a new potential ending that aligns with the current narrative direction.</em></p>`}
          </div>
        `;
      }
      
      // Get position based on the click event
      const position = {
        x: clickEvent.clientX,
        y: clickEvent.clientY
      };
      
      // Create the panel with content and position
      module.createEnhancedInfoPanel(title, content, position);
    }).catch(error => {
      console.error("Error importing infoPanel module for finale:", error);
    });
  }

  // Setup timeline resize handler
  setupTimelineResize(container) {
    const timelineWrapper = container.closest('.timeline-container-wrapper');
    const resizeHandle = container.querySelector('.timeline-resize-handle');
    const collapseToggle = container.querySelector('.timeline-collapse-toggle');
    
    let startY, startHeight;
    
    function onMouseDown(e) {
      startY = e.clientY;
      startHeight = parseInt(document.defaultView.getComputedStyle(timelineWrapper).height, 10);
      
      document.documentElement.addEventListener('mousemove', onMouseMove);
      document.documentElement.addEventListener('mouseup', onMouseUp);
      
      e.preventDefault(); // Prevent text selection during drag
    }
    
    function onMouseMove(e) {
      const newHeight = startHeight - (e.clientY - startY);
      if (newHeight > 40 && newHeight < window.innerHeight / 2) {
        timelineWrapper.style.height = `${newHeight}px`;
      }
    }
    
    function onMouseUp() {
      document.documentElement.removeEventListener('mousemove', onMouseMove);
      document.documentElement.removeEventListener('mouseup', onMouseUp);
    }
    
    // Handle collapse/expand
    collapseToggle.addEventListener('click', () => {
      const isMinimized = timelineWrapper.classList.toggle('minimized-timeline');
      
      // Update button text and icon
      if (isMinimized) {
        collapseToggle.innerHTML = `
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="7 13 12 18 17 13"></polyline>
          </svg>
          Expand
        `;
      } else {
        collapseToggle.innerHTML = `
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="7 11 12 6 17 11"></polyline>
            <polyline points="7 17 12 12 17 17"></polyline>
          </svg>
          Minimize
        `;
      }
    });
    
    resizeHandle.addEventListener('mousedown', onMouseDown);
  }
}

export const timelineManagerInstance = new TimelineManager();