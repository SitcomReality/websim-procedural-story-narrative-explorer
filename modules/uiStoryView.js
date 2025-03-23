import { storyCoreInstance } from "./storyCore.js";
import { saveStory } from "./storyStorage.js";
import { timelineManagerInstance } from "./timelineManager.js";
import { narrativeChoicesInstance } from "./narrativeChoices.js";
import { createInfoPanel, getOptimalPanelPosition } from "./uiInfoPanel.js";
import { showElementDetails } from "./elementDetails.js";
import { CONFIG } from "../config.js";
import { synopsisManagerInstance } from "./synopsisManager.js";

export function initStoryView() {
  const storyView = document.getElementById("story-view");
  const elementsList = document.getElementById("elements-list");
  const timelineContainer = document.getElementById("timeline-container");

  // Clear previous content
  storyView.innerHTML = "";
  elementsList.innerHTML = "";

  // Add resize handle for story elements panel
  const elementsPanel = document.getElementById("story-elements");
  const resizeHandle = document.createElement("div");
  resizeHandle.className = "elements-resize-handle";
  resizeHandle.title = "Drag to resize";
  elementsPanel.appendChild(resizeHandle);
  
  // Setup resizing functionality for elements panel
  setupElementsPanelResize(elementsPanel, resizeHandle);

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
  
  // Initialize synopsis if not already done
  if (!synopsisManagerInstance.synopsis && storyCoreInstance.pages.length > 0) {
    synopsisManagerInstance.generateSynopsis();
  }
  
  // If we have existing pages, create tabs for them
  if (storyCoreInstance.pages.length > 0) {
    storyCoreInstance.pages.forEach((page, index) => {
      createNewTab(index + 1, page, tabsHeader, tabsContent);
    });
    
    // Set the last tab as active
    activateTab(storyCoreInstance.pages.length - 1);
    
    // For the last page, show narrative choices
    const lastTabPane = document.querySelector(`.tab-pane[data-tab-id="${storyCoreInstance.pages.length - 1}"]`);
    if (lastTabPane) {
      const choicesContainer = lastTabPane.querySelector('.narrative-choices');
      if (choicesContainer) {
        choicesContainer.style.display = "flex";
        initializeNarrativeChoices(choicesContainer, loadingIndicator, tabsContainer, tabsHeader, tabsContent);
      }
    }
  } else {
    // Only create one initial empty tab for new stories
    const { tabPane, choicesContainer } = createNewTab(1, "Your story is about to begin. Click the button below to start your journey...", tabsHeader, tabsContent, true);
    activateTab(0);
    
    // Generate first page automatically for new stories
    choicesContainer.style.display = "flex";
    initializeNarrativeChoices(choicesContainer, loadingIndicator, tabsContainer, tabsHeader, tabsContent);
  }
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
  
  // If no finale exists and it's enabled, generate one
  if (CONFIG.timelineSettings.enableFinaleEvent && !storyCoreInstance.finaleEvent) {
    await storyCoreInstance.setFinaleEvent();
  }
  
  // Render the timeline to the container
  timelineManagerInstance.renderTimeline(container);
  
  // Set initial height from localStorage if available
  const savedHeight = localStorage.getItem('timeline_height');
  if (savedHeight) {
    container.closest('.timeline-container-wrapper').style.height = `${savedHeight}px`;
  }
}

async function initializeNarrativeChoices(container, loadingIndicator, tabsContainer, tabsHeader, tabsContent) {
  try {
    // Generate narrative choices
    const choices = await narrativeChoicesInstance.generateChoices();
    
    // Get the current active tab to place the choices
    const activeTabPane = document.querySelector('.tab-pane.active');
    if (!activeTabPane) {
      console.error("No active tab pane found for narrative choices");
      return;
    }
    
    const activeChoicesContainer = activeTabPane.querySelector('.narrative-choices');
    if (!activeChoicesContainer) {
      console.error("No choices container found in active tab");
      return;
    }
    
    activeChoicesContainer.style.display = "flex"; // Make visible
    
    // Render choices to the container inside the active tab
    narrativeChoicesInstance.renderChoices(activeChoicesContainer, async (choiceIndex) => {
      try {
        // Show loading indicator
        loadingIndicator.querySelector('#loading-message').textContent = 'Generating next page...';
        loadingIndicator.style.display = "flex";
        activeChoicesContainer.style.display = "none";
        
        // Create a new tab for the loading content
        const newPageNumber = storyCoreInstance.pages.length + 1;
        const { tabPane, choicesContainer: newChoicesContainer } = createNewTab(newPageNumber, "Generating content...", tabsHeader, tabsContent, true);
        
        // Activate the new tab
        activateTab(newPageNumber - 1);
        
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
        
        if (!newPage) {
          throw new Error("Failed to generate page content");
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
        
        // Add the choices container back since we cleared the tab content
        const updatedChoicesContainer = document.createElement("div");
        updatedChoicesContainer.className = "narrative-choices";
        tabPane.appendChild(updatedChoicesContainer);
        
        // Update message to indicate we're now generating choices
        loadingIndicator.querySelector('#loading-message').textContent = 'Generating story options...';
        
        // Update story elements and timeline
        updateElementsList();
        updateTimelineView();
        
        // Generate new choices for the next page
        await narrativeChoicesInstance.generateChoices();
        
        // Hide loading indicator and show new choices
        loadingIndicator.style.display = "none";
        updatedChoicesContainer.style.display = "flex";
        
        // Render new choices
        narrativeChoicesInstance.renderChoices(updatedChoicesContainer, (nextChoiceIndex) => {
          // This function will be called when a choice is selected on the new page
          loadingIndicator.querySelector('#loading-message').textContent = 'Generating next page...';
          loadingIndicator.style.display = "flex";
          updatedChoicesContainer.style.display = "none";
          
          // Create a new tab for the next page
          const nextPageNumber = storyCoreInstance.pages.length + 1;
          createNewTab(nextPageNumber, "Generating content...", tabsHeader, tabsContent, true);
          
          // Process the next choice recursively using the same function
          activateTab(nextPageNumber - 1);
          
          initializeNarrativeChoices(updatedChoicesContainer, loadingIndicator, tabsContainer, tabsHeader, tabsContent);
        });
        
        saveStory();
      } catch (error) {
        console.error("Error generating page:", error);
        
        // Show error message in the tab
        const errorMessage = document.createElement("div");
        errorMessage.className = "error-message";
        errorMessage.innerHTML = `
          <p>There was an error generating the next part of your story.</p>
          <p>Error details: ${error.message || "Unknown error"}</p>
          <button id="retry-generation">Try Again</button>
        `;
        
        // Clear tab content and show error
        tabPane.innerHTML = '';
        tabPane.appendChild(errorMessage);
        
        // Add retry button functionality
        tabPane.querySelector("#retry-generation").addEventListener("click", () => {
          // Try generation again
          activeChoicesContainer.style.display = "flex";
          initializeNarrativeChoices(activeChoicesContainer, loadingIndicator, tabsContainer, tabsHeader, tabsContent);
        });
        
        loadingIndicator.style.display = "none";
      }
    });
  } catch (error) {
    console.error("Error in narrative choices initialization:", error);
    
    // Show an error message in the container
    container.innerHTML = `
      <div class="error-message">
        <p>Failed to generate story options.</p>
        <button id="retry-choices">Try Again</button>
      </div>
    `;
    
    container.querySelector("#retry-choices").addEventListener("click", () => {
      initializeNarrativeChoices(container, loadingIndicator, tabsContainer, tabsHeader, tabsContent);
    });
    
    loadingIndicator.style.display = "none";
  }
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
      <button id="show-synopsis" class="synopsis-btn">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path>
          <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path>
        </svg>
        View Synopsis
      </button>
    </div>
  `;
  
  // Add event listener for synopsis button
  elementsList.querySelector("#show-synopsis").addEventListener("click", (e) => {
    synopsisManagerInstance.showSynopsis(e);
  });
  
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
        listItem.addEventListener("click", (e) => {
          showElementDetails(item, key, e);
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

function setupElementsPanelResize(elementsPanel, resizeHandle) {
  let startX, startWidth;
  
  function onMouseDown(e) {
    console.log("Resize handle mousedown detected!", {
      elementsPanel,
      resizeHandlePosition: resizeHandle.getBoundingClientRect(),
      mouseX: e.clientX,
      mouseY: e.clientY,
      panelWidth: parseInt(document.defaultView.getComputedStyle(elementsPanel).width, 10)
    });
    
    startX = e.clientX;
    startWidth = parseInt(document.defaultView.getComputedStyle(elementsPanel).width, 10);
    
    document.documentElement.addEventListener('mousemove', onMouseMove);
    document.documentElement.addEventListener('mouseup', onMouseUp);
    
    e.preventDefault(); // Prevent text selection during drag
  }
  
  function onMouseMove(e) {
    // Fix: Change how width is calculated - since resize handle is on left, 
    // moving left (decreasing X) should increase width
    const newWidth = startWidth - (e.clientX - startX);
    
    console.log("Resize move:", { 
      startX, 
      currentX: e.clientX, 
      startWidth, 
      calculatedWidth: newWidth,
      delta: e.clientX - startX, 
      actualCurrentWidth: parseInt(document.defaultView.getComputedStyle(elementsPanel).width, 10) 
    });
    
    if (newWidth > 100 && newWidth < window.innerWidth / 2) {
      // Apply the width directly to the element
      elementsPanel.style.width = `${newWidth}px`;
      
      // Force a reflow to see the change immediately
      elementsPanel.offsetWidth;
      
      console.log("Width applied:", newWidth, "Current width now:", 
                 parseInt(document.defaultView.getComputedStyle(elementsPanel).width, 10));
    }
  }
  
  function onMouseUp() {
    console.log("Resize handle mouseup - removing listeners");
    document.documentElement.removeEventListener('mousemove', onMouseMove);
    document.documentElement.removeEventListener('mouseup', onMouseUp);
  }
  
  resizeHandle.addEventListener('mousedown', onMouseDown);
}