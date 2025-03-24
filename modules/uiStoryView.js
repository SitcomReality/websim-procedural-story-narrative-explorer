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
  resizeHandle.title = "Click to toggle sidebar size";
  elementsPanel.appendChild(resizeHandle);
  
  // Setup toggle functionality for elements panel
  setupElementsPanelToggle(elementsPanel, resizeHandle);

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

  // Create loading indicator for story generation
  const loadingIndicator = document.createElement("div");
  loadingIndicator.id = "loading-indicator";
  loadingIndicator.innerHTML = `
    <div class="loading-spinner"></div>
    <span id="loading-message">Generating next page...</span>
    <div class="generation-progress">
      <div class="progress-bar"></div>
    </div>
  `;
  loadingIndicator.style.display = "none";
  document.body.appendChild(loadingIndicator); // Add to body for fixed positioning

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
    // No longer show prologue tab - generate first page immediately if needed
    console.log("No pages exist, need to generate first page");
    // This should never happen now as we always generate the first page before showing the story view
  }
}

function createNewTab(pageNumber, content, tabsHeader, tabsContent, isEmpty = false) {
  // Create tab button
  const tab = document.createElement("div");
  tab.className = "tab";
  tab.dataset.tabId = pageNumber === "Prologue" ? "prologue" : pageNumber - 1; // Handle prologue special case
  tab.textContent = pageNumber === "Prologue" ? "Prologue" : `Page ${pageNumber}`;
  tab.addEventListener("click", (e) => {
    activateTab(e.target.dataset.tabId);
  });
  
  // Create tab content
  const tabPane = document.createElement("div");
  tabPane.className = "tab-pane";
  tabPane.dataset.tabId = pageNumber === "Prologue" ? "prologue" : pageNumber - 1;
  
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

function activateTab(tabId) {
  // Deactivate all tabs
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
  
  // Activate the selected tab
  document.querySelector(`.tab[data-tab-id="${tabId}"]`).classList.add('active');
  document.querySelector(`.tab-pane[data-tab-id="${tabId}"]`).classList.add('active');
}

async function initializeTimelineView(container) {
  // Add loading indication before we start
  container.innerHTML = `<div class="timeline-loading">Loading timeline...</div>`;
  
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
        // Show loading indicator with timeout
        const generationTimeout = 60; // seconds
        let timeRemaining = generationTimeout;
        let timeoutTimer;
        let progressInterval;
        
        // Disable all narrative choice buttons to prevent multiple clicks
        document.querySelectorAll('.narrative-choices').forEach(container => {
          container.style.display = 'none';
        });
        
        // Show loading indicator
        loadingIndicator.querySelector('#loading-message').textContent = 'Generating next page...';
        const progressBar = loadingIndicator.querySelector('.progress-bar');
        progressBar.style.width = '0%';
        loadingIndicator.style.display = "flex";
        
        // Setup timeout and progress bar
        const startTimeout = () => {
          progressInterval = setInterval(() => {
            timeRemaining--;
            const progressPercent = ((generationTimeout - timeRemaining) / generationTimeout) * 100;
            progressBar.style.width = `${progressPercent}%`;
            
            if (timeRemaining <= 0) {
              clearInterval(progressInterval);
              handleGenerationTimeout();
            }
          }, 1000);
        };
        
        const handleGenerationTimeout = () => {
          loadingIndicator.querySelector('#loading-message').textContent = 'Generation timed out';
          
          // Add retry button
          if (!loadingIndicator.querySelector('.retry-button')) {
            const timeoutMessage = document.createElement('div');
            timeoutMessage.className = 'generation-timeout';
            timeoutMessage.textContent = 'The story generation is taking longer than expected.';
            
            const retryButton = document.createElement('button');
            retryButton.className = 'retry-button';
            retryButton.textContent = 'Try Again';
            retryButton.addEventListener('click', () => {
              // Reset and hide indicator
              loadingIndicator.innerHTML = `
                <div class="loading-spinner"></div>
                <span id="loading-message">Generating next page...</span>
                <div class="generation-progress">
                  <div class="progress-bar"></div>
                </div>
              `;
              loadingIndicator.style.display = "none";
              
              // Re-enable choice containers
              document.querySelectorAll('.narrative-choices').forEach(container => {
                container.style.display = 'flex';
              });
            });
            
            loadingIndicator.appendChild(timeoutMessage);
            loadingIndicator.appendChild(retryButton);
          }
        };
        
        // Start the timeout
        startTimeout();
        
        // Create a new tab for the loading content
        const newPageNumber = storyCoreInstance.pages.length > 0 ? storyCoreInstance.pages.length + 1 : 1;
        const { tabPane, choicesContainer: newChoicesContainer } = createNewTab(newPageNumber, "Generating content...", tabsHeader, tabsContent, true);
        
        // Activate the new tab
        activateTab(newPageNumber - 1);
        
        let newPage;
        
        try {
          if (choiceIndex === -1) {
            // Director's choice (standard flow)
            newPage = await storyCoreInstance.generateNextPage();
            
            // Update timeline after page turn
            await timelineManagerInstance.updateTimelineAfterPageTurn();
          } else {
            // User selected a specific narrative choice
            newPage = await narrativeChoicesInstance.generatePageFromChoice(choiceIndex);
          }
          
          // Clear the timeout since generation completed successfully
          clearInterval(progressInterval);
          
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
          
          // Reset progress bar for choices generation
          progressBar.style.width = '0%';
          timeRemaining = generationTimeout;
          
          // Update story elements and timeline
          updateElementsList();
          updateTimelineView();
          
          // Generate new choices for the next page
          await narrativeChoicesInstance.generateChoices();
          
          // Hide loading indicator and show new choices
          loadingIndicator.style.display = "none";
          updatedChoicesContainer.style.display = "flex";
          
          // Clear any remaining timeouts
          clearInterval(progressInterval);
          
          // Render new choices
          narrativeChoicesInstance.renderChoices(updatedChoicesContainer, (nextChoiceIndex) => {
            // This function will be called when a choice is selected on the new page
            loadingIndicator.querySelector('#loading-message').textContent = 'Generating next page...';
            loadingIndicator.style.display = "flex";
            
            // Create a new tab for the next page
            const nextPageNumber = storyCoreInstance.pages.length + 1;
            createNewTab(nextPageNumber, "Generating content...", tabsHeader, tabsContent, true);
            
            // Process the next choice recursively using the same function
            activateTab(nextPageNumber - 1);
            
            // IMPORTANT FIX: Don't call initializeNarrativeChoices again - this caused duplication of event handlers
            // Simply call the choice handler directly
            onChoiceSelected(nextChoiceIndex);
          });
          
          saveStory();
        } catch (error) {
          // Clear the timeout on error
          clearInterval(progressInterval);
          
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
          
          // Hide loading indicator
          loadingIndicator.style.display = "none";
          
          // Re-enable choice containers
          document.querySelectorAll('.narrative-choices').forEach(container => {
            container.style.display = 'flex';
          });
          
          // Add retry button functionality
          tabPane.querySelector("#retry-generation").addEventListener("click", () => {
            // Try generation again
            initializeNarrativeChoices(activeChoicesContainer, loadingIndicator, tabsContainer, tabsHeader, tabsContent);
          });
        }
      } catch (error) {
        console.error("Error in story generation process:", error);
        
        // Make sure the loading indicator is hidden
        loadingIndicator.style.display = "none";
        
        // Re-enable choices
        document.querySelectorAll('.narrative-choices').forEach(container => {
          container.style.display = 'flex';
        });
        
        // Show error in the current tab
        const errorMessage = document.createElement("div");
        errorMessage.className = "error-message";
        errorMessage.innerHTML = `
          <p>There was an error processing your choice.</p>
          <p>Error details: ${error.message || "Unknown error"}</p>
          <button id="retry-choice">Try Again</button>
        `;
        
        // Add to current tab
        const currentTab = document.querySelector('.tab-pane.active');
        if (currentTab) {
          currentTab.appendChild(errorMessage);
          
          currentTab.querySelector("#retry-choice").addEventListener("click", () => {
            errorMessage.remove();
            initializeNarrativeChoices(container, loadingIndicator, tabsContainer, tabsHeader, tabsContent);
          });
        }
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
  
  // Filter out the relationships category
  const elementsToDisplay = Object.keys(storyElements).filter(key => key !== 'relationships');

  for (let key of elementsToDisplay) {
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
        
        // Add visual indicator for past or future events
        if (key === 'events') {
          // Check if event is from the past or predicted for future
          const currentPageIndex = storyCoreInstance.pages.length - 1;
          const isPastEvent = item.pageIndex !== undefined && item.pageIndex < currentPageIndex;
          const isFutureEvent = item.pageIndex !== undefined && item.pageIndex > currentPageIndex;
          
          let eventClass = 'current-event-item';
          if (isPastEvent) eventClass = 'past-event-item';
          if (isFutureEvent) eventClass = 'future-event-item';
          
          listItem.classList.add(eventClass);
          
          // Add icon indicator and page information
          let pageInfo = '';
          let iconSvg = '';
          if (isPastEvent) {
            pageInfo = `(Page ${item.pageIndex + 1})`;
            iconSvg = '<svg class="event-time-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 8v4l3 3"></path><circle cx="12" cy="12" r="10"></circle></svg>';
          } else if (isFutureEvent) {
            const pagesAhead = item.pageIndex - currentPageIndex;
            pageInfo = `(${pagesAhead} page${pagesAhead !== 1 ? 's' : ''} ahead)`;
            iconSvg = '<svg class="event-time-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"></path></svg>';
          } else {
            pageInfo = '(Current page)';
            iconSvg = '<svg class="event-time-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle></svg>';
          }
          
          listItem.innerHTML = `${iconSvg} ${item.name || `${key} ${index + 1}`} <span class="event-page-info">${pageInfo}</span>`;
        }
        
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

function setupElementsPanelToggle(elementsPanel, resizeHandle) {
  let isCollapsed = false;
  
  // Calculate and update the resize handle position
  function updateResizeHandlePosition() {
    const rect = elementsPanel.getBoundingClientRect();
    resizeHandle.style.top = `${rect.top}px`;
    resizeHandle.style.bottom = `${window.innerHeight - rect.bottom}px`;
    resizeHandle.style.height = `${rect.height}px`;
    resizeHandle.style.left = `${rect.left}px`;
  }
  
  // Update handle position initially and on window resize
  updateResizeHandlePosition();
  window.addEventListener('resize', updateResizeHandlePosition);
  
  resizeHandle.addEventListener('click', () => {
    isCollapsed = !isCollapsed;
    
    const storyView = document.getElementById('story-view');
    
    if (isCollapsed) {
      // Collapse the sidebar
      elementsPanel.style.flex = "0.05";
      storyView.style.flex = "15";
      resizeHandle.classList.add('collapsed');
    } else {
      // Expand the sidebar
      elementsPanel.style.flex = "1";
      storyView.style.flex = "3";
      resizeHandle.classList.remove('collapsed');
    }
    
    // Update handle position after layout changes
    setTimeout(updateResizeHandlePosition, 300);
  });
}

function onChoiceSelected(choiceIndex) {
  // Function to handle the next choice selection, currently empty
  // but will be used to continue the story generation process
}