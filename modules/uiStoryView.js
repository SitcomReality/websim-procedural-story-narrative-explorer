import { storyCoreInstance } from "./storyCore.js";
import { saveStory } from "./storyStorage.js";
import { timelineManagerInstance } from "./timelineManager.js";
import { narrativeChoicesInstance } from "./narrativeChoices.js";

export function initStoryView() {
  const storyView = document.getElementById("story-view");
  const elementsList = document.getElementById("elements-list");

  // Clear previous content
  storyView.innerHTML = "";
  elementsList.innerHTML = "";

  // Container for story pages and controls
  const pageContainer = document.createElement("div");
  pageContainer.id = "page-container";

  // Container to hold the narrative pages
  const storyContent = document.createElement("div");
  storyContent.id = "story-content";
  
  if (storyCoreInstance.pages.length > 0) {
    storyCoreInstance.pages.forEach(page => {
      const p = document.createElement("p");
      p.textContent = page;
      storyContent.appendChild(p);
    });
  } else {
    const p = document.createElement("p");
    p.textContent = "Your story will begin here...";
    p.style.fontStyle = "italic";
    p.style.color = "#777";
    p.style.textAlign = "center";
    p.style.marginTop = "40px";
    storyContent.appendChild(p);
  }
  pageContainer.appendChild(storyContent);

  // Create timeline section
  const timelineSection = document.createElement("div");
  timelineSection.className = "timeline-section";
  timelineSection.innerHTML = `
    <h3 class="timeline-title">Story Timeline</h3>
    <div id="timeline-container"></div>
  `;
  pageContainer.appendChild(timelineSection);

  // Initialize the timeline visualization
  initializeTimelineView(timelineSection.querySelector("#timeline-container"));

  // Create container for narrative choices
  const choicesContainer = document.createElement("div");
  choicesContainer.className = "narrative-choices";
  pageContainer.appendChild(choicesContainer);

  // Loading indicator with spinner
  const loadingIndicator = document.createElement("div");
  loadingIndicator.id = "loading-indicator";
  loadingIndicator.innerHTML = `
    <div class="loading-spinner"></div>
    <span>Generating next page...</span>
  `;
  loadingIndicator.style.display = "none";
  pageContainer.appendChild(loadingIndicator);

  storyView.appendChild(pageContainer);
  updateElementsList();
  
  // Initialize narrative choices
  initializeNarrativeChoices(choicesContainer, loadingIndicator, storyContent);
}

async function initializeTimelineView(container) {
  // Initialize the timeline if not already done
  await timelineManagerInstance.initializeTimeline();
  
  // Render the timeline to the container
  timelineManagerInstance.renderTimeline(container);
}

async function initializeNarrativeChoices(container, loadingIndicator, storyContent) {
  // Generate narrative choices
  const choices = await narrativeChoicesInstance.generateChoices();
  
  // Render choices to the container
  narrativeChoicesInstance.renderChoices(container, async (choiceIndex) => {
    // Show loading indicator
    loadingIndicator.style.display = "flex";
    container.style.display = "none";
    
    try {
      let newPage;
      
      if (choiceIndex === -1) {
        // Director's choice (standard flow)
        newPage = await storyCoreInstance.generateNextPage();
        
        // Update timeline after page turn
        await timelineManagerInstance.updateTimelineAfterPageTurn();
      } else {
        // User selected a specific narrative choice
        newPage = await narrativeChoicesInstance.generatePageFromChoice(choiceIndex);
      }
      
      // Add the new page to the story content
      const newParagraph = document.createElement("p");
      newParagraph.textContent = newPage;
      
      // Add a fade-in animation
      newParagraph.style.opacity = "0";
      newParagraph.style.transition = "opacity 0.5s ease";
      storyContent.appendChild(newParagraph);
      
      // Trigger fade-in after adding to DOM
      setTimeout(() => {
        newParagraph.style.opacity = "1";
        storyContent.scrollTop = storyContent.scrollHeight;
      }, 10);
      
      // Update story elements and timeline
      updateElementsList();
      updateTimelineView();
      
      // Generate new choices for the next page
      await narrativeChoicesInstance.generateChoices();
      narrativeChoicesInstance.renderChoices(container, arguments.callee);
      
      saveStory();
    } catch (error) {
      console.error("Error generating page:", error);
      alert("There was an error generating the next page. Please try again.");
    } finally {
      loadingIndicator.style.display = "none";
      container.style.display = "flex";
    }
  });
}

function updateTimelineView() {
  const timelineContainer = document.getElementById("timeline-container");
  if (timelineContainer) {
    timelineManagerInstance.renderTimeline(timelineContainer);
  }
}

function updateElementsList() {
  const elementsList = document.getElementById("elements-list");
  elementsList.innerHTML = `
    <div class="elements-header">
      <h2>Story Elements</h2>
      <p class="elements-subtitle">Click on any item to view details</p>
    </div>
  `;
  const storyElements = storyCoreInstance.getStoryElements();

  for (let key in storyElements) {
    const section = document.createElement("div");
    section.className = "element-section";
    section.innerHTML = `<h3>${capitalize(key)}</h3>`;
    const list = document.createElement("ul");

    if (storyElements[key].length === 0) {
      const listItem = document.createElement("li");
      listItem.textContent = "None yet";
      listItem.style.color = "#999";
      listItem.style.fontStyle = "italic";
      list.appendChild(listItem);
    } else {
      storyElements[key].forEach((item, index) => {
        const listItem = document.createElement("li");
        listItem.textContent = item.name || `${key} ${index + 1}`;
        listItem.addEventListener("click", () => {
          showElementDetails(item, key);
        });
        list.appendChild(listItem);
      });
    }

    section.appendChild(list);
    elementsList.appendChild(section);
  }
}

function showElementDetails(item, elementType) {
  // Remove any existing details panel
  const existingPanel = document.querySelector(".element-details");
  if (existingPanel) existingPanel.remove();
  
  const detailsPanel = document.createElement("div");
  detailsPanel.className = "element-details";
  
  let detailsHTML = `<h4>${item.name}</h4>`;
  
  if (item.description) {
    detailsHTML += `<p>${item.description}</p>`;
  }
  
  // For characters, show their relationships
  if (elementType === "characters") {
    const relationships = storyCoreInstance.getCharacterRelationships(item.name);
    if (relationships.length > 0) {
      detailsHTML += `<h5>Relationships:</h5><div class="relationships">`;
      relationships.forEach(rel => {
        const otherCharacter = rel.character1 === item.name ? rel.character2 : rel.character1;
        detailsHTML += `
          <div class="relationship-item">
            <strong>${otherCharacter}</strong>: ${rel.relationship}
            <p>${rel.description}</p>
          </div>
        `;
      });
      detailsHTML += `</div>`;
    }
  }
  
  detailsPanel.innerHTML = detailsHTML;
  
  // Close button
  const closeBtn = document.createElement("button");
  closeBtn.textContent = "Close";
  closeBtn.style.marginTop = "10px";
  closeBtn.addEventListener("click", () => detailsPanel.remove());
  detailsPanel.appendChild(closeBtn);
  
  // Add the panel to the elements section
  document.getElementById("elements-list").appendChild(detailsPanel);
}

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}