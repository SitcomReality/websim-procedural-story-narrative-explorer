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
        </div>
      `;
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
        </div>
      `;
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
        </div>
      `;
      futureContainer.appendChild(eventEl);
    });
  }
}

export const timelineManagerInstance = new TimelineManager();