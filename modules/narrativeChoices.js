import { storyCoreInstance } from "./storyCore.js";
import { saveStory } from "./storyStorage.js";
import { timelineManagerInstance } from "./timelineManager.js";

export class NarrativeChoices {
  constructor() {
    this.currentChoices = [];
  }
  
  // Generate a set of narrative choices for the current story point
  async generateChoices() {
    try {
      // Add reference to finale for choice generation
      const finaleContext = storyCoreInstance.finaleEvent ? 
        `Intended finale: ${storyCoreInstance.finaleEvent.event}
        Finale achievable: ${storyCoreInstance.finaleEvent.achievable}` : 
        'No specific finale defined';
      
      const completion = await websim.chat.completions.create({
        messages: [
          {
            role: "system",
            content: `Generate 3 narrative choices for how the story could continue.
            Each choice should offer a distinct direction while remaining consistent with established characters and setting.
            If an intended finale exists, at least one choice should help progress toward that finale.
            Respond with JSON in this format:
            [
              {
                "choice": "Brief description of choice",
                "effect": "How this would affect the narrative",
                "direction": "tone shift or narrative direction",
                "toward_finale": boolean (if applicable)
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
            Story mood: ${storyCoreInstance.settings.mood}
            
            ${finaleContext}`
          }
        ],
        json: true
      });
      
      try {
        this.currentChoices = JSON.parse(completion.content);
      } catch (parseError) {
        console.error("Failed to parse narrative choices JSON:", parseError);
        // Provide fallback choices if parsing fails
        this.currentChoices = [
          {
            choice: "Continue the story",
            effect: "The narrative will progress naturally",
            direction: "neutral"
          },
          {
            choice: "Take a different approach",
            effect: "The story might introduce new elements",
            direction: "exploratory"
          },
          {
            choice: "Make a bold decision",
            effect: "The story could take an unexpected turn",
            direction: "dramatic"
          }
        ];
      }
      
      // Validate we have an array of choices
      if (!Array.isArray(this.currentChoices) || this.currentChoices.length === 0) {
        console.error("Invalid narrative choices format, using defaults");
        this.currentChoices = [{
          choice: "Continue the story",
          effect: "The story will proceed naturally",
          direction: "neutral"
        }];
      }
      
      return this.currentChoices;
    } catch (error) {
      console.error("Error generating narrative choices:", error);
      return [{
        choice: "Continue as planned",
        effect: "The story will proceed naturally",
        direction: "neutral"
      }];
    }
  }
  
  // Generate the next page based on the chosen narrative direction
  async generatePageFromChoice(choiceIndex) {
    try {
      const selectedChoice = this.currentChoices[choiceIndex];
      
      if (!selectedChoice) {
        // If no valid choice, fall back to standard generation
        return await storyCoreInstance.generateNextPage();
      }
      
      // Check if this is a finale-related choice
      const isFinaleChoice = selectedChoice.toward_finale || 
                            (selectedChoice.choice && selectedChoice.choice.toLowerCase().includes('finale'));
      
      let newPage;
      
      if (isFinaleChoice && storyCoreInstance.finaleEvent) {
        // Special handling for finale choices
        console.log("Generating finale page based on:", storyCoreInstance.finaleEvent);
        
        // Use the finale event to guide generation
        const completion = await websim.chat.completions.create({
          messages: [
            {
              role: "system",
              content: "You are a creative storyteller who writes engaging narrative prose and can create satisfying story conclusions."
            },
            {
              role: "user",
              content: `Write the finale of the story that concludes the narrative.
              
              The finale should be: "${storyCoreInstance.finaleEvent.event}"
              ${storyCoreInstance.finaleEvent.description ? `Description: ${storyCoreInstance.finaleEvent.description}` : ''}
              
              Previous content: ${storyCoreInstance.pages.slice(-1)[0] || "Story beginning"}
              
              Characters: ${JSON.stringify(storyCoreInstance.characters)}
              Locations: ${JSON.stringify(storyCoreInstance.locations)}
              Past events: ${JSON.stringify(storyCoreInstance.events)}
              
              Create a satisfying conclusion that resolves the main storylines.`
            }
          ]
        });
        
        newPage = completion.content;
      } else {
        // Standard choice generation
        const completion = await websim.chat.completions.create({
          messages: [
            {
              role: "system",
              content: "You are a creative storyteller who writes engaging narrative prose."
            },
            {
              role: "user",
              content: `Continue the story based on this narrative choice: "${selectedChoice.choice}"
              
              Previous content: ${storyCoreInstance.pages.slice(-1)[0] || "Story beginning"}
              
              Characters: ${JSON.stringify(storyCoreInstance.characters)}
              Locations: ${JSON.stringify(storyCoreInstance.locations)}
              Past events: ${JSON.stringify(storyCoreInstance.events)}
              
              The chosen direction is: ${selectedChoice.direction}
              The effect should be: ${selectedChoice.effect}
              
              Write the next page of the story that follows this choice.`
            }
          ]
        });
        
        newPage = completion.content;
      }
      
      // Add the page and extract entities
      storyCoreInstance.addPage(newPage);
      await storyCoreInstance.extractEntities(newPage);
      
      // Update the timeline immediately after adding page
      await timelineManagerInstance.updateTimelineAfterPageTurn();
      
      // Save progress
      saveStory();
      
      return newPage;
    } catch (error) {
      console.error("Error generating page from choice:", error);
      throw new Error(`Failed to generate story: ${error.message}`);
    }
  }
  
  // Render choice buttons to a container
  renderChoices(container, onChoiceSelected) {
    if (!container) return;
    
    container.innerHTML = "";
    
    // Add details container
    const detailsContainer = document.createElement("div");
    detailsContainer.className = "choice-details-container";
    detailsContainer.innerHTML = `
      <div class="choice-details-title"></div>
      <div class="choice-details-description"></div>
      <div class="choice-details-effect"></div>
    `;
    
    // Add "director's choice" button
    const directorChoiceBtn = document.createElement("button");
    directorChoiceBtn.className = "choice-btn directors-choice";
    directorChoiceBtn.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M8 3L4 7l4 4"/>
        <path d="M4 7h16"/>
        <path d="M16 21l4-4-4-4"/>
        <path d="M20 17H4"/>
      </svg>
      Follow Story's Course
    `;
    directorChoiceBtn.addEventListener("click", () => {
      onChoiceSelected(-1); // -1 indicates "director's choice"
    });
    container.appendChild(directorChoiceBtn);
    
    // Add narrative choice buttons
    this.currentChoices.forEach((choice, index) => {
      const isFinaleChoice = choice.toward_finale || 
                            (choice.choice && choice.choice.toLowerCase().includes('finale'));
      
      const choiceBtn = document.createElement("button");
      choiceBtn.className = `choice-btn ${isFinaleChoice ? 'toward-finale' : ''}`;
      
      // Clearer icon for finale choices
      const icon = isFinaleChoice ? 
        `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
        </svg>` :
        `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M5 12h14M12 5l7 7-7 7"/>
        </svg>`;
      
      // Truncate choice text for button display
      let truncatedChoice = choice.choice;
      if (truncatedChoice.length > 30) {
        truncatedChoice = truncatedChoice.substring(0, 27) + "...";
      }
      
      choiceBtn.innerHTML = `
        ${icon}
        ${truncatedChoice}
        ${isFinaleChoice ? '<span class="toward-finale-indicator">→ Finale</span>' : ''}
      `;
      
      choiceBtn.title = choice.effect;
      
      // Mouse events for showing details
      choiceBtn.addEventListener("mouseenter", () => {
        detailsContainer.querySelector(".choice-details-title").textContent = choice.choice;
        detailsContainer.querySelector(".choice-details-effect").textContent = choice.effect || "";
        
        // Add additional details if available
        let descriptionText = "";
        if (choice.direction) {
          descriptionText += `Direction: ${choice.direction}`;
        }
        detailsContainer.querySelector(".choice-details-description").textContent = descriptionText;
      });
      
      choiceBtn.addEventListener("click", () => {
        onChoiceSelected(index);
      });
      
      container.appendChild(choiceBtn);
    });
    
    // Add the details container at the end
    container.appendChild(detailsContainer);
    
    // Set initial empty state text if no choices have been hovered
    if (this.currentChoices.length > 0) {
      detailsContainer.querySelector(".choice-details-title").textContent = "Hover over a choice to see details";
    } else {
      detailsContainer.querySelector(".choice-details-title").textContent = "No choices available";
    }
  }
}

export const narrativeChoicesInstance = new NarrativeChoices();