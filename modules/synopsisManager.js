/**
 * Synopsis Manager Module
 * Handles generation and management of story synopsis
 */
import { storyCoreInstance } from "./storyCore.js";

export class SynopsisManager {
  constructor() {
    this.synopsis = "";
    this.lastUpdated = null;
  }

  // Generate a new synopsis based on current story state
  async generateSynopsis() {
    try {
      const completion = await websim.chat.completions.create({
        messages: [
          {
            role: "system",
            content: `Create a concise synopsis of the story so far.
            The synopsis should capture the main narrative arc, key characters, 
            and central conflicts in around 100-200 words.`
          },
          {
            role: "user",
            content: `Current story pages: 
            ${storyCoreInstance.pages.join("\n\n")}
            
            Characters: ${JSON.stringify(storyCoreInstance.characters)}
            Locations: ${JSON.stringify(storyCoreInstance.locations)}
            Events: ${JSON.stringify(storyCoreInstance.events)}
            Genre: ${storyCoreInstance.settings.genre}
            Setting: ${storyCoreInstance.settings.setting}
            Mood: ${storyCoreInstance.settings.mood}`
          }
        ]
      });
      
      this.synopsis = completion.content;
      this.lastUpdated = new Date();
      return this.synopsis;
    } catch (error) {
      console.error("Error generating synopsis:", error);
      if (!this.synopsis) {
        this.synopsis = "Failed to generate synopsis. Please try again later.";
      }
      return this.synopsis;
    }
  }

  // Update existing synopsis based on new content
  async updateSynopsis() {
    // If no synopsis exists, generate a new one
    if (!this.synopsis) {
      return await this.generateSynopsis();
    }

    try {
      const completion = await websim.chat.completions.create({
        messages: [
          {
            role: "system",
            content: `Update the existing story synopsis to incorporate new developments.
            The synopsis should remain concise (100-200 words) while capturing the 
            updated narrative arc, characters, and central conflicts.`
          },
          {
            role: "user",
            content: `Current synopsis: ${this.synopsis}
            
            Latest story page: ${storyCoreInstance.pages.slice(-1)[0]}
            
            Characters: ${JSON.stringify(storyCoreInstance.characters)}
            Locations: ${JSON.stringify(storyCoreInstance.locations)}
            Events: ${JSON.stringify(storyCoreInstance.events)}
            Genre: ${storyCoreInstance.settings.genre}
            Setting: ${storyCoreInstance.settings.setting}
            Mood: ${storyCoreInstance.settings.mood}`
          }
        ]
      });
      
      this.synopsis = completion.content;
      this.lastUpdated = new Date();
      return this.synopsis;
    } catch (error) {
      console.error("Error updating synopsis:", error);
      return this.synopsis; // Return existing synopsis if update fails
    }
  }

  // Display synopsis in an info panel
  showSynopsis(event) {
    import("./infoPanel.js").then(module => {
      // Format last updated time if available
      let lastUpdatedText = "";
      if (this.lastUpdated) {
        lastUpdatedText = `<p class="synopsis-updated">Last updated: ${this.lastUpdated.toLocaleString()}</p>`;
      }

      const title = "Story Synopsis";
      const content = `
        <div class="synopsis-content">
          ${this.synopsis ? this.synopsis : "<p><em>No synopsis available yet.</em></p>"}
          ${lastUpdatedText}
        </div>
      `;

      // Determine optimal position from event or default
      let position;
      if (event && event.clientX !== undefined) {
        position = { x: event.clientX + 10, y: event.clientY + 10 };
      } else {
        // Center in viewport if no event provided
        position = {
          x: window.innerWidth / 2 - 200,
          y: window.innerHeight / 3
        };
      }

      module.createEnhancedInfoPanel(title, content, position);
    }).catch(error => {
      console.error("Error showing synopsis:", error);
    });
  }
}

export const synopsisManagerInstance = new SynopsisManager();