import { storyCoreInstance } from "./storyCore.js";
import { saveStory } from "./storyStorage.js";
import { timelineManagerInstance } from "./timelineManager.js";
import { narrativeChoicesInstance } from "./narrativeChoices.js";

export function initStoryView() {
  const storyView = document.getElementById("story-view");
  const elementsList = document.getElementById("elements-list");
  const timelineContainer = document.getElementById("timeline-container");

  // Clear previous content
  storyView.innerHTML = "";
  elementsList.innerHTML = "";

  // Create tabs container 
  const tabsContainer = document.createElement("div");
  tabsContainer.className = "tabs-container";
  
  // Tabs header
  const tabsHeader = document.createElement("div");
  tabsHeader.className = "tabs-header";
  
  // Tabs content
  const tabsContent = document.createElement("div");
  tabsContent.className = "tabs-content";
  
  tabsContainer.appendChild(tabsHeader);
  tabsContainer.appendChild(tabsContent);
  storyView.appendChild(tabsContainer);

  // Create narrative choices container
  const choicesContainer = document.createElement("div");
  choicesContainer.className = "narrative-choices";
  storyView.appendChild(choicesContainer);
  
  // Loading indicator with spinner
  const loadingIndicator = document.createElement("div");
  loadingIndicator.id = "loading-indicator";
  loadingIndicator.innerHTML = `
    <div class="loading-spinner"></div>
    <span id="loading-message">Generating next page...</span>
  `;
  loadingIndicator.style.display = "none";
  storyView.appendChild(loadingIndicator);

  // Initialize story elements panel
  updateElementsList();
  
  // Initialize the timeline
  initializeTimelineView(timelineContainer);
  
  // If we have existing pages, create tabs for them
  if (storyCoreInstance.pages.length > 0) {
    storyCoreInstance.pages.forEach((page, index) => {
      createNewTab(index + 1, page, tabsHeader, tabsContent);
    });
    
    // Set the last tab as active
    activateTab(storyCoreInstance.pages.length - 1);
  } else {
    // Create initial empty tab
    createNewTab(1, "Your story will begin here...", tabsHeader, tabsContent, true);
  }
  
  // Initialize narrative choices
  initializeNarrativeChoices(choicesContainer, loadingIndicator, tabsContainer, tabsHeader, tabsContent);
}

function createNewTab(pageNumber, content, tabsHeader, tabsContent, isEmpty = false) {
  // Create tab button
  const tab = document.createElement("div");
  tab.className = "tab";
  tab.dataset.tabId = pageNumber - 1; // 0-based index
  tab.textContent = `Page ${pageNumber}`;
  tab.addEventListener("click", (e) => {
    activateTab(parseInt(e.target.dataset.tabId));
  });
  
  // Create tab content
  const tabPane = document.createElement("div");
  tabPane.className = "tab-pane";
  tabPane.dataset.tabId = pageNumber - 1;
  
  if (isEmpty) {
    const placeholder = document.createElement("p");
    placeholder.textContent = content;
    placeholder.style.fontStyle = "italic";
    placeholder.style.color = "#777";
    placeholder.style.textAlign = "center";
    placeholder.style.marginTop = "40px";
    tabPane.appendChild(placeholder);
  } else {
    const paragraph = document.createElement("p");
    paragraph.textContent = content;
    tabPane.appendChild(paragraph);
  }
  
  tabsHeader.appendChild(tab);
  tabsContent.appendChild(tabPane);
  
  return { tab, tabPane };
}

function activateTab(tabIndex) {
  // Deactivate all tabs
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
  
  // Activate the selected tab
  document.querySelector(`.tab[data-tab-id="${tabIndex}"]`).classList.add('active');
  document.querySelector(`.tab-pane[data-tab-id="${tabIndex}"]`).classList.add('active');
}

async function initializeTimelineView(container) {
  // Initialize the timeline if not already done
  await timelineManagerInstance.initializeTimeline();
  
  // Render the timeline to the container
  timelineManagerInstance.renderTimeline(container);
  
  // Set initial height from localStorage if available
  const savedHeight = localStorage.getItem('timeline_height');
  if (savedHeight) {
    container.closest('.timeline-container-wrapper').style.height = `${savedHeight}px`;
  }
}

async function initializeNarrativeChoices(container, loadingIndicator, tabsContainer, tabsHeader, tabsContent) {
  // Generate narrative choices
  const choices = await narrativeChoicesInstance.generateChoices();
  
  // Render choices to the container
  narrativeChoicesInstance.renderChoices(container, async (choiceIndex) => {
    // Show loading indicator
    loadingIndicator.querySelector('#loading-message').textContent = 'Generating next page...';
    loadingIndicator.style.display = "flex";
    container.style.display = "none";
    
    // Create a new tab for the loading content
    const newPageNumber = storyCoreInstance.pages.length + 1;
    const { tab, tabPane } = createNewTab(newPageNumber, "Generating content...", tabsHeader, tabsContent, true);
    
    // Activate the new tab
    activateTab(newPageNumber - 1);
    
    try {
      let newPage;
      
      if (choiceIndex === -1) {
        // Director's choice (standard flow)
        newPage = await storyCoreInstance.generateNextPage();
        storyCoreInstance.addPage(newPage); // This line was missing - we need to add the page to the story
        
        // Update timeline after page turn
        await timelineManagerInstance.updateTimelineAfterPageTurn();
      } else {
        // User selected a specific narrative choice
        newPage = await narrativeChoicesInstance.generatePageFromChoice(choiceIndex);
      }
      
      // Update the content of the new tab
      tabPane.innerHTML = '';
      const newParagraph = document.createElement("p");
      newParagraph.textContent = newPage;
      tabPane.appendChild(newParagraph);
      
      // Update message to indicate we're now generating choices
      loadingIndicator.querySelector('#loading-message').textContent = 'Generating story options...';
      
      // Update story elements and timeline
      updateElementsList();
      updateTimelineView();
      
      // Generate new choices for the next page
      const newChoices = await narrativeChoicesInstance.generateChoices();
      
      // FIXED: Removed the recursive call pattern that caused the issue
      narrativeChoicesInstance.renderChoices(container, (nextChoiceIndex) => {
        // This will be handled by a fresh call to initializeNarrativeChoices
        // when the user clicks a choice button
        // Show loading indicator
        loadingIndicator.querySelector('#loading-message').textContent = 'Generating next page...';
        loadingIndicator.style.display = "flex";
        container.style.display = "none";
        
        // Create a new tab for the loading content
        const nextPageNumber = storyCoreInstance.pages.length + 1;
        const { tab, tabPane } = createNewTab(nextPageNumber, "Generating content...", tabsHeader, tabsContent, true);
        
        // Activate the new tab
        activateTab(nextPageNumber - 1);
        
        // Process the choice (either director's choice or user choice)
        (async () => {
          try {
            let nextPage;
            
            if (nextChoiceIndex === -1) {
              // Director's choice (standard flow)
              nextPage = await storyCoreInstance.generateNextPage();
              storyCoreInstance.addPage(nextPage);
              
              // Update timeline after page turn
              await timelineManagerInstance.updateTimelineAfterPageTurn();
            } else {
              // User selected a specific narrative choice
              nextPage = await narrativeChoicesInstance.generatePageFromChoice(nextChoiceIndex);
            }
            
            // Update the content of the new tab
            tabPane.innerHTML = '';
            const newParagraph = document.createElement("p");
            newParagraph.textContent = nextPage;
            tabPane.appendChild(newParagraph);
            
            // Update message to indicate we're now generating choices
            loadingIndicator.querySelector('#loading-message').textContent = 'Generating story options...';
            
            // Update story elements and timeline
            updateElementsList();
            updateTimelineView();
            
            // Set up the next set of choices
            initializeNarrativeChoices(container, loadingIndicator, tabsContainer, tabsHeader, tabsContent);
            
            saveStory();
          } catch (error) {
            console.error("Error generating page:", error);
            alert("There was an error generating the next page. Please try again.");
            
            // Remove the tab if there was an error
            tab.remove();
            tabPane.remove();
            
            // Activate the previous tab
            activateTab(nextPageNumber - 2);
            
            // Restore the choices
            loadingIndicator.style.display = "none";
            container.style.display = "flex";
          }
        })();
      });
      
      saveStory();
    } catch (error) {
      console.error("Error generating page:", error);
      alert("There was an error generating the next page. Please try again.");
      
      // Remove the tab if there was an error
      tab.remove();
      tabPane.remove();
      
      // Activate the previous tab
      activateTab(newPageNumber - 2);
    } finally {
      loadingIndicator.style.display = "none";
      container.style.display = "flex";
    }
  });
}

function updateTimelineView() {
  const timelineContainer = document.getElementById("timeline-container");
  if (timelineContainer) {
    // Save current height before re-rendering
    const wrapper = timelineContainer.closest('.timeline-container-wrapper');
    const currentHeight = wrapper.style.height;
    if (currentHeight && currentHeight !== '200px') {
      localStorage.setItem('timeline_height', parseInt(currentHeight));
    }
    
    timelineManagerInstance.renderTimeline(timelineContainer);
    
    // Restore height after re-rendering
    if (currentHeight) {
      wrapper.style.height = currentHeight;
    }
    
    // Restore minimized state if needed
    const isMinimized = wrapper.classList.contains('minimized-timeline');
    if (isMinimized) {
      const collapseToggle = timelineContainer.querySelector('.timeline-collapse-toggle');
      collapseToggle.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="7 13 12 18 17 13"></polyline>
        </svg>
        Expand
      `;
    }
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

function createInfoPanel(title) {
  const panel = document.createElement("div");
  panel.className = "info-panel";
  panel.innerHTML = `
    <div class="info-panel-header">
      <h4>${title}</h4>
      <button class="close-button">Close</button>
    </div>
    <div class="info-panel-content"></div>
  `;
  return panel;
}

function showElementDetails(item, elementType) {
  // Remove any existing info panels
  document.querySelectorAll(".info-panel").forEach(panel => panel.remove());
  
  // Create tooltip panel
  const panel = createInfoPanel(`${elementType === "characters" ? "Character" : elementType === "locations" ? "Location" : "Event"}: ${item.name}`);
  
  let content = `<p>${item.description || "No description available."}</p>`;
  
  // For characters, show their relationships
  if (elementType === "characters") {
    const relationships = storyCoreInstance.getCharacterRelationships(item.name);
    if (relationships.length > 0) {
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
  
  panel.querySelector('.info-panel-content').innerHTML = content;
  
  // Position panel next to the element
  const element = event.target;
  const rect = element.getBoundingClientRect();
  
  // Position to the right of the element if possible, otherwise to the left
  const spaceRight = window.innerWidth - rect.right;
  const panelWidth = 350; // max-width from CSS
  
  if (spaceRight >= panelWidth + 20) {
    panel.style.left = `${rect.right + 10}px`;
  } else {
    panel.style.right = `${window.innerWidth - rect.left + 10}px`;
  }
  
  panel.style.top = `${rect.top}px`;
  
  // Ensure panel doesn't go off-screen vertically
  setTimeout(() => {
    const panelRect = panel.getBoundingClientRect();
    if (panelRect.bottom > window.innerHeight) {
      panel.style.top = `${window.innerHeight - panelRect.height - 20}px`;
    }
  }, 0);

  document.body.appendChild(panel);
}

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}