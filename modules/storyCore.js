import { CONFIG } from '../config.js';
import { synopsisManagerInstance } from "./synopsisManager.js";

export class StoryCore {
  constructor() {
    this.title = "New Story";
    this.pages = [];
    this.events = [];
    this.locations = [];
    this.characters = [];
    this.settings = { ...CONFIG.initialSettings };
    this.relationships = [];
    this.finaleEvent = null; // Store the intended ending
  }

  // Track events, locations, and characters
  addEvent(event) {
    this.events.push(event);
  }
  
  addLocation(location) {
    this.locations.push(location);
  }
  
  addCharacter(character) {
    this.characters.push(character);
  }
  
  addRelationship(relationship) {
    this.relationships.push(relationship);
  }

  // Append a new page's prose
  addPage(prose) {
    this.pages.push(prose);
    return prose;
  }

  // Extract entities from generated text
  async extractEntities(text) {
    try {
      const completion = await websim.chat.completions.create({
        messages: [
          {
            role: "system",
            content: `Extract entities from the story text. 
            Consider existing entities and avoid creating duplicates or similar entries.
            If a character, location, or event seems similar to an existing one, use the existing name.
            Current entities:
            Characters: ${JSON.stringify(this.characters.map(c => c.name))}
            Locations: ${JSON.stringify(this.locations.map(l => l.name))}
            Events: ${JSON.stringify(this.events.map(e => e.name))}
            
            Respond directly with JSON, following this JSON schema, and no other text.
            {
              characters: [{name: string, description: string}],
              locations: [{name: string, description: string}],
              events: [{name: string, description: string, pageIndex: number}]
            }`
          },
          {
            role: "user",
            content: `The current page index is ${this.pages.length - 1}.
            Extract entities from this page text: ${text}`
          }
        ],
        json: true
      });
      
      let result;
      try {
        result = JSON.parse(completion.content);
      } catch (parseError) {
        console.error("Failed to parse entity extraction JSON:", parseError);
        // Provide a fallback structure
        result = {
          characters: [],
          locations: [],
          events: []
        };
      }
      
      // Add new entities to our tracking with enhanced deduplication
      if (Array.isArray(result.characters)) {
        result.characters.forEach(char => {
          // Check for duplicate or similar character names
          const existingChar = this.findSimilarEntity(this.characters, char.name);
          if (existingChar) {
            // Update description if needed
            if (char.description && char.description.length > existingChar.description.length) {
              existingChar.description = char.description;
            }
          } else {
            this.characters.push(char);
          }
        });
      }
      
      if (Array.isArray(result.locations)) {
        result.locations.forEach(loc => {
          const existingLoc = this.findSimilarEntity(this.locations, loc.name);
          if (existingLoc) {
            if (loc.description && loc.description.length > existingLoc.description.length) {
              existingLoc.description = loc.description;
            }
          } else {
            this.locations.push(loc);
          }
        });
      }
      
      if (Array.isArray(result.events)) {
        result.events.forEach(event => {
          // Set the current page index if not provided
          if (event.pageIndex === undefined) {
            event.pageIndex = this.pages.length - 1;
          }
          
          const existingEvent = this.findSimilarEntity(this.events, event.name);
          if (existingEvent) {
            if (event.description && event.description.length > existingEvent.description.length) {
              existingEvent.description = event.description;
            }
            // Update the page index if it's more specific now
            if (event.pageIndex !== undefined) {
              existingEvent.pageIndex = event.pageIndex;
            }
          } else {
            this.events.push(event);
          }
        });
      }
      
      // Generate relationships if we have multiple characters
      if (this.characters.length > 1) {
        this.generateRelationships();
      }
      
      return result;
    } catch (error) {
      console.error("Error extracting entities:", error);
      return { characters: [], locations: [], events: [] };
    }
  }
  
  // Helper method to find similar entity names
  findSimilarEntity(entities, name) {
    // First check for exact match
    let entity = entities.find(e => e.name.toLowerCase() === name.toLowerCase());
    if (entity) return entity;
    
    // Check if the name contains an existing entity name or vice versa
    entity = entities.find(e => 
      e.name.toLowerCase().includes(name.toLowerCase()) || 
      name.toLowerCase().includes(e.name.toLowerCase())
    );
    
    return entity;
  }

  // Generate relationships between characters
  async generateRelationships() {
    if (this.characters.length < 2) return;
    
    try {
      const charNames = this.characters.map(c => c.name).join(", ");
      
      const completion = await websim.chat.completions.create({
        messages: [
          {
            role: "system",
            content: `Generate believable relationships between these characters: ${charNames}.
            Consider the story genre (${this.settings.genre}) and setting (${this.settings.setting}).
            Respond directly with JSON, following this schema, and no other text:
            [{character1: string, character2: string, relationship: string, description: string}]`
          },
          {
            role: "user",
            content: `Characters: ${charNames}
            Current story context: ${this.pages.slice(-1)[0] || "Beginning of story"}`
          }
        ],
        json: true
      });
      
      let relationships;
      try {
        relationships = JSON.parse(completion.content);
      } catch (parseError) {
        console.error("Failed to parse relationships JSON:", parseError);
        // Return empty array on parse error
        return [];
      }
      
      // Ensure relationships is an array
      if (!Array.isArray(relationships)) {
        console.error("Relationships is not an array, skipping");
        return [];
      }
      
      // Add only new relationships
      relationships.forEach(rel => {
        if (!this.relationships.find(r => 
          (r.character1 === rel.character1 && r.character2 === rel.character2) ||
          (r.character1 === rel.character2 && r.character2 === rel.character1)
        )) {
          this.relationships.push(rel);
        }
      });
      
      return this.relationships;
    } catch (error) {
      console.error("Error generating relationships:", error);
      return [];
    }
  }

  // Generate the next page using previous page context and story elements
  async generateNextPage() {
    try {
      // Show currently generating message for better user feedback
      const generatingMessage = "Crafting the next part of your tale...";
      
      // Construct prompt with all relevant story information
      const previousPages = this.pages.slice(-2).join("\n\n");
      const charactersInfo = this.characters.map(c => `${c.name}: ${c.description}`).join("\n");
      const locationsInfo = this.locations.map(l => `${l.name}: ${l.description}`).join("\n");
      const eventsInfo = this.events.map(e => `${e.name}: ${e.description}`).join("\n");
      
      // Prepare array settings for prompt
      const genreStr = Array.isArray(this.settings.genre) ? this.settings.genre.join(", ") : this.settings.genre;
      const settingStr = Array.isArray(this.settings.setting) ? this.settings.setting.join(", ") : this.settings.setting;
      const moodStr = Array.isArray(this.settings.mood) ? this.settings.mood.join(", ") : this.settings.mood;
      
      // Add new settings to prompt if they exist
      let additionalSettings = "";
      if (this.settings.archetypes && this.settings.archetypes.length > 0) {
        additionalSettings += `\nNarrative Archetypes: ${this.settings.archetypes.join(", ")}`;
      }
      if (this.settings.themes && this.settings.themes.length > 0) {
        additionalSettings += `\nThemes: ${this.settings.themes.join(", ")}`;
      }
      if (this.settings.proseStyle && this.settings.proseStyle.length > 0) {
        additionalSettings += `\nProse Style: ${this.settings.proseStyle.join(", ")}`;
      }
      if (this.settings.initialNotes) {
        additionalSettings += `\nAdditional Notes: ${this.settings.initialNotes}`;
      }
      
      const prompt = `Generate the next page of a ${genreStr} story set in a ${settingStr} world with a ${moodStr} mood.${additionalSettings}
      
Previous content:
${previousPages || "This is the beginning of the story."}

Characters:
${charactersInfo || "No established characters yet."}

Locations:
${locationsInfo || "No established locations yet."}

Key events:
${eventsInfo || "No established events yet."}

Continue the story with a compelling new page that advances the narrative. Introduce new characters, locations, or events as appropriate. Be descriptive and maintain the established tone.`;

      const completion = await websim.chat.completions.create({
        messages: [
          {
            role: "system",
            content: "You are a creative storyteller who writes engaging narrative prose."
          },
          {
            role: "user",
            content: prompt
          }
        ]
      });
      
      const newPage = completion.content;
      
      // Add the page to story BEFORE extracting entities
      this.addPage(newPage);
      
      // Extract entities from the new content
      await this.extractEntities(newPage);
      
      // Update the story synopsis
      await synopsisManagerInstance.updateSynopsis();
      
      return newPage;
    } catch (error) {
      console.error("Error generating next page:", error);
      throw new Error(`Failed to generate story: ${error.message}`);
    }
  }

  // Retrieve a summary of story elements for display.
  getStoryElements() {
    return {
      events: this.events,
      locations: this.locations,
      characters: this.characters,
      relationships: this.relationships
    };
  }
  
  // Get relationships for a specific character
  getCharacterRelationships(characterName) {
    return this.relationships.filter(r => 
      r.character1 === characterName || r.character2 === characterName
    );
  }

  // Add a new method to set or update the finale event
  async setFinaleEvent(userProvided = false) {
    try {
      // If user provided is false, generate a finale based on current story state
      if (!userProvided) {
        const completion = await websim.chat.completions.create({
          messages: [
            {
              role: "system",
              content: `Based on the current story trajectory, predict a compelling finale or climax.
              Consider all established characters, locations, and plot elements.
              Respond with JSON in this format:
              {
                "event": "Brief description of the finale event",
                "characters": ["characters involved"],
                "location": "where it takes place",
                "description": "detailed description of the finale",
                "achievable": true
              }`
            },
            {
              role: "user",
              content: `Current story context: ${this.pages.slice(-1)[0] || "Story beginning"}
              
              Characters: ${JSON.stringify(this.characters)}
              Locations: ${JSON.stringify(this.locations)}
              Past events: ${JSON.stringify(this.events)}
              Story genre: ${this.settings.genre}
              Story setting: ${this.settings.setting}
              Story mood: ${this.settings.mood}`
            }
          ],
          json: true
        });
        
        try {
          this.finaleEvent = JSON.parse(completion.content);
          this.finaleEvent.userProvided = false;
        } catch (parseError) {
          console.error("Failed to parse finale event JSON:", parseError);
          // Create a basic finale if parsing fails
          this.finaleEvent = {
            event: "Story reaches its conclusion",
            description: "The narrative threads will resolve in a satisfying way",
            achievable: true,
            userProvided: false
          };
        }
      } else {
        // For future implementation: UI to let user define their own finale
        // For now, just mark the current one (if it exists) as user-provided
        if (this.finaleEvent) {
          this.finaleEvent.userProvided = true;
        }
      }
      
      return this.finaleEvent;
    } catch (error) {
      console.error("Error setting finale event:", error);
      return null;
    }
  }
  
  // Add a method to evaluate if the finale is still achievable
  async evaluateFinaleAchievability() {
    if (!this.finaleEvent) return true;
    
    try {
      const completion = await websim.chat.completions.create({
        messages: [
          {
            role: "system",
            content: `Given the current story state and intended finale, determine if the finale is still plausibly achievable.
            Consider narrative coherence, character motivations, and plot trajectory.
            Respond with JSON in this format:
            {
              "achievable": boolean,
              "reason": "explanation of why it is or isn't achievable",
              "alternativeFinale": "suggestion for an alternative finale if original is unachievable"
            }`
          },
          {
            role: "user",
            content: `Current story context: ${this.pages.slice(-1)[0] || "Story beginning"}
            
            Characters: ${JSON.stringify(this.characters)}
            Locations: ${JSON.stringify(this.locations)}
            Past events: ${JSON.stringify(this.events)}
            
            Intended finale: ${this.finaleEvent.event}
            Finale details: ${this.finaleEvent.description || ""}`
          }
        ],
        json: true
      });
      
      let result;
      try {
        result = JSON.parse(completion.content);
      } catch (parseError) {
        console.error("Failed to parse finale achievability JSON:", parseError);
        return { achievable: true, reason: "Error evaluating achievability" };
      }
      
      // Update the finale achievability
      this.finaleEvent.achievable = result.achievable;
      this.finaleEvent.achievabilityReason = result.reason;
      
      // If user didn't provide the finale and it's not achievable, replace it
      if (!this.finaleEvent.userProvided && !result.achievable && result.alternativeFinale) {
        this.finaleEvent.event = result.alternativeFinale;
        this.finaleEvent.description = `Updated finale: ${result.alternativeFinale}`;
        this.finaleEvent.achievable = true;
      }
      
      return result;
    } catch (error) {
      console.error("Error evaluating finale achievability:", error);
      return { achievable: true, reason: "Error in evaluation" };
    }
  }
}

export const storyCoreInstance = new StoryCore();

// Add these utility function to the global scope
window.setupElementEventHighlighting = function() {
  document.querySelectorAll('#elements-list li[data-page-index]').forEach(eventItem => {
    eventItem.addEventListener('mouseenter', () => {
      const pageIndex = eventItem.dataset.pageIndex;
      document.querySelectorAll(`.timeline-page[data-page-index="${pageIndex}"]`).forEach(page => {
        page.classList.add('page-highlighted');
      });
    });
    
    eventItem.addEventListener('mouseleave', () => {
      document.querySelectorAll('.page-highlighted').forEach(page => {
        page.classList.remove('page-highlighted');
      });
    });
  });
};

window.setupTimelinePageHighlighting = function() {
  document.querySelectorAll('.timeline-page[data-page-index]').forEach(page => {
    page.addEventListener('mouseenter', () => {
      const pageIndex = page.dataset.pageIndex;
      document.querySelectorAll(`#elements-list li[data-page-index="${pageIndex}"]`).forEach(eventItem => {
        eventItem.classList.add('event-highlighted');
      });
      
      // Also highlight any event references in the page details
      page.querySelectorAll('.page-event-reference').forEach(ref => {
        const eventName = ref.dataset.eventName;
        document.querySelectorAll(`#elements-list li[data-event-name="${eventName}"]`).forEach(eventItem => {
          eventItem.classList.add('event-highlighted');
        });
      });
    });
    
    page.addEventListener('mouseleave', () => {
      document.querySelectorAll('#elements-list li.event-highlighted').forEach(eventItem => {
        eventItem.classList.remove('event-highlighted');
      });
    });
  });
};