import { storyCoreInstance } from "./storyCore.js";
import { CONFIG } from "../config.js";
import { renderTimeline } from "./timelineRenderer.js";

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
            content: `Based on the current story state, predict the next ${CONFIG.timelineSettings.futurePredictionCount} future story pages.
            Consider all characters, locations, and story elements provided.
            Respond with JSON in this format:
            [
              {
                "event": "Brief description of what happens on this page",
                "pagesAway": number,
                "characters": ["character names present"],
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
          event => event.pageIndex === index
        );
        
        this.timeline.past.push({
          pageIndex: index,
          summary: this.generateSummaryFromPage(page),
          events: relatedEvents
        });
      }
    });
    
    // Set present with related events
    const currentPageIndex = storyCoreInstance.pages.length - 1;
    if (this.timeline.present) {
      this.timeline.present.pageIndex = currentPageIndex;
      this.timeline.present.events = storyCoreInstance.events.filter(
        event => event.pageIndex === currentPageIndex
      );
    }
    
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
    
    // Use the extracted render function from timelineRenderer.js
    renderTimeline(this.timeline, container);
  }

}

export const timelineManagerInstance = new TimelineManager();