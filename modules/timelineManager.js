import { storyCoreInstance } from "./storyCore.js";
import { CONFIG } from "../config.js";
import { renderTimeline } from "./timelineRenderer.js";
import { removeDuplicateTimelinePages, areTimelinePagesEqual } from "./timelineHelpers.js";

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
      const currentPageIndex = storyCoreInstance.pages.length - 1;
      const currentPage = storyCoreInstance.pages[currentPageIndex];
      this.timeline.present = {
        pageIndex: currentPageIndex,
        summary: await this.generateBriefSynopsis(currentPage),
        events: storyCoreInstance.events.filter(
          event => event.pageIndex === currentPageIndex
        )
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
      await this.populatePastEvents();
      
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
    // Check if the current 'present' is already in the past
    const isDuplicate = this.timeline.past.some(pastPage => 
      areTimelinePagesEqual(pastPage, this.timeline.present)
    );
    
    // Only add present to past if it's not a duplicate
    if (this.timeline.present && !isDuplicate) {
      this.timeline.past.push(this.timeline.present);
    }
    
    // Also clean up any other duplicates that might have accumulated
    this.timeline.past = removeDuplicateTimelinePages(this.timeline.past);
    
    // Get the current page
    const currentPageIndex = storyCoreInstance.pages.length - 1;
    const currentPage = storyCoreInstance.pages[currentPageIndex];
    
    // Create new present with synopsized content
    this.timeline.present = {
      pageIndex: currentPageIndex,
      summary: await this.generateBriefSynopsis(currentPage),
      events: storyCoreInstance.events.filter(
        event => event.pageIndex === currentPageIndex
      )
    };
    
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
  async populatePastEvents() {
    // Start with a fresh set of past events
    this.timeline.past = [];
    
    // For each past page, create a timeline entry
    for (let index = 0; index < storyCoreInstance.pages.length - 1; index++) {
      const page = storyCoreInstance.pages[index];
      const relatedEvents = storyCoreInstance.events.filter(
        event => event.pageIndex === index
      );
      
      this.timeline.past.push({
        pageIndex: index,
        summary: await this.generateBriefSynopsis(page),
        events: relatedEvents
      });
    }
    
    // Set present with related events
    const currentPageIndex = storyCoreInstance.pages.length - 1;
    if (this.timeline.present) {
      this.timeline.present.pageIndex = currentPageIndex;
      this.timeline.present.summary = await this.generateBriefSynopsis(storyCoreInstance.pages[currentPageIndex]);
      this.timeline.present.events = storyCoreInstance.events.filter(
        event => event.pageIndex === currentPageIndex
      );
    }
    
    return this.timeline.past;
  }
  
  // Generate a brief summary from page content
  generateSummaryFromPage(pageContent) {
    // Instead of simply taking first 40 characters, generate a proper synopsis
    return this.generateBriefSynopsis(pageContent);
  }
  
  // New method to generate a short synopsis
  async generateBriefSynopsis(pageContent) {
    try {
      const completion = await websim.chat.completions.create({
        messages: [
          {
            role: "system",
            content: "Create a very brief synopsis (maximum 100 characters) of the following text."
          },
          {
            role: "user",
            content: pageContent
          }
        ]
      });
      
      return completion.content;
    } catch (error) {
      console.error("Error generating brief synopsis:", error);
      // Fall back to the simple truncation approach if AI generation fails
      return pageContent.substring(0, 40) + "...";
    }
  }
  
  // Render the timeline into a provided container
  renderTimeline(container) {
    if (!container) return;
    
    // Use the extracted render function from timelineRenderer.js
    renderTimeline(this.timeline, container);
  }

}

export const timelineManagerInstance = new TimelineManager();