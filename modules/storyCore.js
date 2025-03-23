import { CONFIG } from '../config.js';

export class StoryCore {
  constructor() {
    this.title = "New Story";
    this.pages = [];
    this.events = [];
    this.locations = [];
    this.characters = [];
    this.settings = { ...CONFIG.initialSettings };
    this.relationships = [];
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
            Respond directly with JSON, following this JSON schema, and no other text.
            {
              characters: [{name: string, description: string}],
              locations: [{name: string, description: string}],
              events: [{name: string, description: string}]
            }`
          },
          {
            role: "user",
            content: text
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
      
      // Add new entities to our tracking
      if (Array.isArray(result.characters)) {
        result.characters.forEach(char => {
          if (!this.characters.find(c => c.name === char.name)) {
            this.characters.push(char);
          }
        });
      }
      
      if (Array.isArray(result.locations)) {
        result.locations.forEach(loc => {
          if (!this.locations.find(l => l.name === loc.name)) {
            this.locations.push(loc);
          }
        });
      }
      
      if (Array.isArray(result.events)) {
        result.events.forEach(event => {
          if (!this.events.find(e => e.name === event.name)) {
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
      
      const prompt = `Generate the next page of a ${this.settings.genre} story set in a ${this.settings.setting} world with a ${this.settings.mood} mood.
      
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
}

export const storyCoreInstance = new StoryCore();