import { storyCoreInstance } from "./storyCore.js";
import { createEnhancedInfoPanel } from "./infoPanel.js";

/**
 * Shows details for a story element in an info panel
 * @param {Object} item - The element object (character, location, event)
 * @param {string} elementType - The type of element ("characters", "locations", "events")
 * @param {Event} event - The DOM event that triggered this display
 */
export function showElementDetails(item, elementType, event) {
  console.log("showElementDetails called with:", item, elementType);
  console.log("Event object:", event);
  
  try {
    // Create tooltip panel title
    let title = `${elementType === "characters" ? "Character" : elementType === "locations" ? "Location" : "Event"}: ${item.name}`;
    
    // Add page reference for events
    if (elementType === "events" && item.pageIndex !== undefined) {
      const currentPageIndex = storyCoreInstance.pages.length - 1;
      
      if (item.pageIndex < currentPageIndex) {
        title += ` (Page ${item.pageIndex + 1})`;
      } else if (item.pageIndex > currentPageIndex) {
        const pagesAhead = item.pageIndex - currentPageIndex;
        title += ` (${pagesAhead} page${pagesAhead !== 1 ? 's' : ''} ahead)`;
      } else {
        title += ` (Current Page)`;
      }
    }
    
    console.log("Panel title:", title);
    
    // Create content
    let content = `<p>${item.description || "No description available."}</p>`;
    
    // For events, show page reference
    if (elementType === "events" && item.pageIndex !== undefined) {
      const currentPageIndex = storyCoreInstance.pages.length - 1;
      let pageReference = "";
      
      if (item.pageIndex < currentPageIndex) {
        pageReference = `This event occurred on <strong>Page ${item.pageIndex + 1}</strong>`;
      } else if (item.pageIndex > currentPageIndex) {
        const pagesAhead = item.pageIndex - currentPageIndex;
        pageReference = `This event is predicted to occur <strong>${pagesAhead} page${pagesAhead !== 1 ? 's' : ''} ahead</strong>`;
      } else {
        pageReference = `This event is occurring on the <strong>current page</strong>`;
      }
      
      content = `<p class="event-page-reference">${pageReference}</p>${content}`;
    }
    
    // For characters, show their relationships
    if (elementType === "characters") {
      const relationships = storyCoreInstance.getCharacterRelationships(item.name);
      console.log("Character relationships:", relationships);
      if (relationships && relationships.length > 0) {
        content += `<h5>Relationships:</h5><div class="relationships">`;
        relationships.forEach(rel => {
          const otherCharacter = rel.character1 === item.name ? rel.character2 : rel.character1;
          content += `
            <div class="relationship-item">
              <strong>${otherCharacter}</strong>: ${rel.relationship}
              <p>${rel.description}</p>
            </div>
          `;
        });
        content += `</div>`;
      }
    }
    
    console.log("Panel content:", content);
    
    // Get correct position from the event parameter
    let position;
    if (event && event.clientX !== undefined) {
      position = { x: event.clientX + 10, y: event.clientY + 10 };
    } else {
      // Default position if no valid event
      position = { x: 100, y: 100 };
    }
    console.log("Panel position:", position);
    
    // Use the enhanced info panel
    const panel = createEnhancedInfoPanel(title, content, position);
    console.log("Info panel created successfully:", panel);
    
  } catch (error) {
    console.error("Error in showElementDetails:", error);
  }
}