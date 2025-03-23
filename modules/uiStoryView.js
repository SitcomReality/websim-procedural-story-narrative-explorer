import { storyCoreInstance } from "./storyCore.js";
import { saveStory } from "./storyStorage.js";
import { timelineManagerInstance } from "./timelineManager.js";
import { narrativeChoicesInstance } from "./narrativeChoices.js";
import { createInfoPanel, getOptimalPanelPosition } from "./uiInfoPanel.js";

export function initStoryView() {
  const storyView = document.getElementById("story-view");
  const elementsList = document.getElementById("elements-list");
  const timelineContainer = document.getElementById("timeline-container");

  // Clear previous content
  storyView.innerHTML = "";
  elementsList.innerHTML = "";

  // Add collapsible toggle for story elements
  const elementsPanel = document.getElementById("story-elements");
  const toggleBtn = document.createElement("button");
  toggleBtn.className = "elements-toggle-btn";
  toggleBtn.innerHTML = "▶";  
  toggleBtn.title = "Toggle panel";
  toggleBtn.addEventListener("click", () => {
    elementsPanel.classList.toggle("collapsed");
    toggleBtn.innerHTML = elementsPanel.classList.contains("collapsed") ? "◀" : "▶";  
    // Update toggle button position based on panel width
    const panelWidth = elementsPanel.getBoundingClientRect().width;
    toggleBtn.style.right = elementsPanel.classList.contains("collapsed") ? "0px" : `${panelWidth}px`;
  });

  // Initial position setup
  setTimeout(() => {
    const panelWidth = elementsPanel.getBoundingClientRect().width;
    toggleBtn.style.right = `${panelWidth}px`;
  }, 100);

  elementsPanel.appendChild(toggleBtn);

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

  // Create narrative choices container - moved inside tab panes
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
  initializeNarrativeChoices(document.querySelector('.narrative-choices'), loadingIndicator, tabsContainer, tabsHeader, tabsContent);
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
  
  // Add an area for narrative choices inside the tab pane
  const choicesContainer = document.createElement("div");
  choicesContainer.className = "narrative-choices";
  choicesContainer.style.display = "none"; // Initially hidden
  
  if (isEmpty) {
    const placeholder = document.createElement("p");
    placeholder.textContent = content;
    placeholder.style.fontStyle = "italic";
    placeholder.style.color = "#777";
    placeholder.style.textAlign = "center";
    placeholder.style.marginTop = "40px";
    tabPane.appendChild(placeholder);
  } else {
    // Convert text with line breaks into paragraphs
    const paragraphs = content.split(/\n\n+/); // Split on double line breaks
    paragraphs.forEach(paragraph => {
      if (paragraph.trim()) {
        const p = document.createElement("p");
        // Handle single line breaks within paragraphs
        p.innerHTML = paragraph.replace(/\n/g, '<br>');
        tabPane.appendChild(p);
      }
    });
  }
  
  // Add the choices container to the tab pane
  tabPane.appendChild(choicesContainer);
  
  tabsHeader.appendChild(tab);
  tabsContent.appendChild(tabPane);
  
  return { tab, tabPane, choicesContainer };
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
  
  // Get the current active tab to place the choices
  const activeTabPane = document.querySelector('.tab-pane.active');
  if (!activeTabPane) {
    console.warn("No active tab pane found, creating a default one");
    const defaultTabPane = createNewTab(1, "Starting a new story...", tabsHeader, tabsContent);
    activateTab(0);
    
    // Get the newly created choices container
    const choicesContainer = document.querySelector('.tab-pane.active .narrative-choices');
    if (choicesContainer) {
      choicesContainer.style.display = "flex";
      // Try again with the new container
      setTimeout(() => {
        initializeNarrativeChoices(choicesContainer, loadingIndicator, tabsContainer, tabsHeader, tabsContent);
      }, 100);
    }
    return;
  }
  
  const activeChoicesContainer = activeTabPane.querySelector('.narrative-choices');
  if (!activeChoicesContainer) {
    console.warn("No choices container found in active tab");
    // Create one if it doesn't exist
    const newChoicesContainer = document.createElement('div');
    newChoicesContainer.className = 'narrative-choices';
    activeTabPane.appendChild(newChoicesContainer);
    
    // Try again with the new container
    setTimeout(() => {
      initializeNarrativeChoices(newChoicesContainer, loadingIndicator, tabsContainer, tabsHeader, tabsContent);
    }, 100);
    return;
  }
  
  activeChoicesContainer.style.display = "flex"; // Make visible
  
  // Render choices to the container inside the active tab
  narrativeChoicesInstance.renderChoices(activeChoicesContainer, async (choiceIndex) => {
    // Show loading indicator
    loadingIndicator.querySelector('#loading-message').textContent = 'Generating next page...';
    loadingIndicator.style.display = "flex";
    activeChoicesContainer.style.display = "none";
    
    // Create a new tab for the loading content
    const newPageNumber = storyCoreInstance.pages.length + 1;
    const { tab, tabPane, choicesContainer: newChoicesContainer } = createNewTab(newPageNumber, "Generating content...", tabsHeader, tabsContent, true);
    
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
      const paragraphs = newPage.split(/\n\n+/); // Split on double line breaks
      paragraphs.forEach(paragraph => {
        if (paragraph.trim()) {
          const newParagraph = document.createElement("p");
          // Handle single line breaks within paragraphs
          newParagraph.innerHTML = paragraph.replace(/\n/g, '<br>');
          tabPane.appendChild(newParagraph);
        }
      });
      
      // Update message to indicate we're now generating choices
      loadingIndicator.querySelector('#loading-message').textContent = 'Generating story options...';
      
      // Update story elements and timeline
      updateElementsList();
      updateTimelineView();
      
      // Generate new choices for the next page
      const newChoices = await narrativeChoicesInstance.generateChoices();
      
      narrativeChoicesInstance.renderChoices(newChoicesContainer, (nextChoiceIndex) => {
        // This will be handled by a fresh call to initializeNarrativeChoices
        // when the user clicks a choice button
        // Show loading indicator
        loadingIndicator.querySelector('#loading-message').textContent = 'Generating next page...';
        loadingIndicator.style.display = "flex";
        newChoicesContainer.style.display = "none";
        
        // Create a new tab for the loading content
        const nextPageNumber = storyCoreInstance.pages.length + 1;
        const { tab: nextTab, tabPane: nextTabPane, choicesContainer: nextChoicesContainer } = createNewTab(nextPageNumber, "Generating content...", tabsHeader, tabsContent, true);
        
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
            nextTabPane.innerHTML = '';
            const paragraphs = nextPage.split(/\n\n+/); // Split on double line breaks
            paragraphs.forEach(paragraph => {
              if (paragraph.trim()) {
                const newParagraph = document.createElement("p");
                // Handle single line breaks within paragraphs
                newParagraph.innerHTML = paragraph.replace(/\n/g, '<br>');
                nextTabPane.appendChild(newParagraph);
              }
            });
            
            // Update message to indicate we're now generating choices
            loadingIndicator.querySelector('#loading-message').textContent = 'Generating story options...';
            
            // Update story elements and timeline
            updateElementsList();
            updateTimelineView();
            
            // Set up the next set of choices in the new tab's choices container
            const nextActiveTabPane = document.querySelector('.tab-pane.active');
            const nextChoicesContainer = nextActiveTabPane.querySelector('.narrative-choices');
            nextChoicesContainer.style.display = "flex";
            
            initializeNarrativeChoices(nextChoicesContainer, loadingIndicator, tabsContainer, tabsHeader, tabsContent);
            
            saveStory();
          } catch (error) {
            console.error("Error generating page:", error);
            alert("There was an error generating the next page. Please try again.");
            
            // Remove the tab if there was an error
            nextTab.remove();
            nextTabPane.remove();
            
            // Activate the previous tab
            activateTab(nextPageNumber - 2);
            
            // Restore the choices
            loadingIndicator.style.display = "none";
            newChoicesContainer.style.display = "flex";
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
      newChoicesContainer.style.display = "flex";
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

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function showElementDetails(item, elementType) {
  console.log("showElementDetails called with:", item, elementType);
  console.log("Event object:", event);
  
  // Import the enhanced info panel dynamically to avoid circular dependencies
  import("./infoPanel.js").then(module => {
    try {
      // Create tooltip panel title
      const title = `${elementType === "characters" ? "Character" : elementType === "locations" ? "Location" : "Event"}: ${item.name}`;
      console.log("Panel title:", title);
      
      // Create content
      let content = `<p>${item.description || "No description available."}</p>`;
      
      // For characters, show their relationships
      if (elementType === "characters") {
        const relationships = storyCoreInstance.getCharacterRelationships(item.name);
        console.log("Character relationships:", relationships);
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
      
      console.log("Panel content:", content);
      
      // Create the panel at a position near the clicked element
      const position = { x: event.clientX + 10, y: event.clientY + 10 };
      console.log("Panel position:", position);
      
      try {
        // Use the enhanced info panel instead of the regular one
        const panel = module.createEnhancedInfoPanel(title, content, position);
        console.log("Info panel created successfully:", panel);
      } catch (error) {
        console.error("Error creating info panel:", error);
      }
    } catch (error) {
      console.error("Error in showElementDetails:", error);
    }
  }).catch(error => {
    console.error("Error importing infoPanel module:", error);
  });
}