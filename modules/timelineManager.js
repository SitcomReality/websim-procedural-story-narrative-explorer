import { storyCoreInstance } from "./storyCore.js";
import { CONFIG } from "../config.js";

export class TimelineManager {
  constructor() {
    this.timeline = {
      past: [],    // Historical events 
      present: {}, // Current story point
      future: []   // Predicted future events
    };
  }

  // Initialize the timeline based on current story state
  async initializeTimeline() {
    // Set present point based on current story state
    this.timeline.present = {
      pageIndex: storyCoreInstance.pages.length - 1,
      summary: "Current story point"
    };
    
    // Generate predicted future events
    await this.predictFutureEvents();
    
    // Populate past events from story history
    this.populatePastEvents();
    
    return this.timeline;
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
      
      this.timeline.future = JSON.parse(completion.content);
      return this.timeline.future;
    } catch (error) {
      console.error("Error predicting future events:", error);
      return [];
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
      </div>
    `;
    
    const pastContainer = container.querySelector('.timeline-past');
    const presentContainer = container.querySelector('.timeline-present');
    const futureContainer = container.querySelector('.timeline-future');
    
    // Render past events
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
      
      // Make timeline content expandable on click
      const content = eventEl.querySelector('.timeline-content');
      content.addEventListener('click', () => {
        content.classList.toggle('expanded');
      });
      
      pastContainer.appendChild(eventEl);
    });
    
    // Render present
    if (this.timeline.present) {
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
      
      // Make timeline content expandable on click
      const content = presentEl.querySelector('.timeline-content');
      content.addEventListener('click', () => {
        content.classList.toggle('expanded');
      });
      
      presentContainer.appendChild(presentEl);
    }
    
    // Render future events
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
      
      // Make timeline content expandable on click
      const content = eventEl.querySelector('.timeline-content');
      content.addEventListener('click', () => {
        content.classList.toggle('expanded');
      });
      
      futureContainer.appendChild(eventEl);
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