/**
 * Timeline Renderer Module
 * Separated rendering logic from timelineManager.js for better code organization
 */

import { createEnhancedInfoPanel } from "./infoPanel.js";
import { CONFIG } from "../config.js";
import { setupFinaleVisibility } from "./finaleHandler.js";

// Render the timeline into a provided container
export function renderTimeline(timelineData, container) {
  if (!container) return;
  
  container.innerHTML = `
    <div class="timeline-resize-handle" title="Drag to resize"></div>
    <h3 class="timeline-title">Story Timeline</h3>
    <div class="timeline-track">
      <div class="timeline-past"></div>
      <div class="timeline-present"></div>
      <div class="timeline-future"></div>
      ${CONFIG.timelineSettings.enableFinaleEvent && timelineData.finale ? 
        `<div class="timeline-finale"></div>` : ''}
    </div>
  `;
  
  const pastContainer = container.querySelector('.timeline-past');
  const presentContainer = container.querySelector('.timeline-present');
  const futureContainer = container.querySelector('.timeline-future');
  const finaleContainer = container.querySelector('.timeline-finale');
  
  // Render past events
  renderPastEvents(timelineData.past, pastContainer);
  
  // Render present
  renderPresentEvent(timelineData.present, presentContainer);
  
  // Render future events with null check
  renderFutureEvents(timelineData.future, futureContainer);
  
  // Render finale event if it exists
  if (finaleContainer && timelineData.finale) {
    renderFinaleEvent(timelineData.finale, finaleContainer);
  }
  
  // Add empty spacers if needed to balance the timeline
  balanceTimelineLayout(pastContainer, futureContainer, container);
  
  // Modify the click handlers for timeline content
  setupTimelineClickHandlers(container, timelineData);
  
  // Setup timeline resize handler
  setupTimelineResize(container);
  
  // Setup event-page highlighting connections
  setupTimelineHighlightConnections(container);
  
  // Add click handler for document to close expanded timeline contents
  document.addEventListener('click', (e) => {
    // If the click is not on a timeline content element
    if (!e.target.closest('.timeline-content')) {
      // Close all expanded timeline contents
      document.querySelectorAll('.timeline-content.expanded').forEach(el => {
        el.classList.remove('expanded');
      });
    }
  });
}

// New function to balance timeline layout
function balanceTimelineLayout(pastContainer, futureContainer, container) {
  const pastCount = pastContainer.children.length;
  const futureCount = futureContainer.children.length;
  
  if (pastCount === 0 && futureCount === 0) {
    // If both empty, do nothing - the present will be centered naturally
    return;
  }
  
  // Calculate how many spacers we need for balance
  const maxCount = Math.max(pastCount, futureCount);
  if (pastCount < maxCount) {
    // Add spacers to beginning of past section
    for (let i = 0; i < maxCount - pastCount; i++) {
      const spacer = document.createElement('div');
      spacer.className = 'timeline-spacer';
      pastContainer.insertBefore(spacer, pastContainer.firstChild);
    }
  }
  
  if (futureCount < maxCount) {
    // Add spacers to end of future section
    for (let i = 0; i < maxCount - futureCount; i++) {
      const spacer = document.createElement('div');
      spacer.className = 'timeline-spacer';
      futureContainer.appendChild(spacer);
    }
  }
}

// Render past events
function renderPastEvents(pastEvents, container) {
  if (Array.isArray(pastEvents) && pastEvents.length > 0) {
    pastEvents.forEach(page => {
      const pageEl = document.createElement('div');
      pageEl.className = 'timeline-page past-page';
      
      // Add data attribute for page index to enable highlighting
      if (page.pageIndex !== undefined) {
        pageEl.dataset.pageIndex = page.pageIndex;
      }
      
      // Add indicator if page has events
      const hasEvents = page.events && page.events.length > 0;
      const eventIndicator = hasEvents ? 
        `<div class="page-event-indicator" title="${page.events.length} event(s) on this page"></div>` : '';
      
      pageEl.innerHTML = `
        <div class="timeline-content">
          ${eventIndicator}
          <span class="timeline-page">Page ${(page.pageIndex !== undefined) ? page.pageIndex + 1 : '?'}</span>
          <p>${page.summary}</p>
          <div class="timeline-details">
            ${hasEvents ? 
              `<strong>Events:</strong> ${page.events.map(e => `<span class="page-event-reference" data-event-name="${e.name}">${e.name}</span>`).join(', ')}` : ''}
          </div>
        </div>
      `;
      
      // Store the event names as a data attribute for hover highlighting
      if (hasEvents) {
        pageEl.dataset.eventNames = page.events.map(e => e.name).join(',');
      }
      
      container.appendChild(pageEl);
    });
  } else {
    // Display message when no past pages exist
    const emptyPast = document.createElement('div');
    emptyPast.className = 'timeline-page empty-page';
    emptyPast.innerHTML = `
      <div class="timeline-content">
        <p>No past pages</p>
      </div>
    `;
    container.appendChild(emptyPast);
  }
}

// Render present event
function renderPresentEvent(presentEvent, container) {
  if (presentEvent && Object.keys(presentEvent).length > 0) {
    const presentEl = document.createElement('div');
    presentEl.className = 'timeline-page present-page';
    
    // Add data attribute for page index to enable highlighting
    if (presentEvent.pageIndex !== undefined) {
      presentEl.dataset.pageIndex = presentEvent.pageIndex;
    }
    
    // Add indicator if present page has events
    const hasEvents = presentEvent.events && presentEvent.events.length > 0;
    const eventIndicator = hasEvents ? 
      `<div class="page-event-indicator current" title="${presentEvent.events.length} event(s) on this page"></div>` : '';
    
    presentEl.innerHTML = `
      <div class="timeline-content">
        ${eventIndicator}
        <span class="timeline-page">Current Page</span>
        <p>${presentEvent.summary || "Present moment"}</p>
        ${presentEvent.events ? 
          `<div class="timeline-details">
            <strong>Events:</strong> ${presentEvent.events.map(e => `<span class="page-event-reference" data-event-name="${e.name}">${e.name}</span>`).join(', ')}
            ${presentEvent.location ? `<br><strong>Location:</strong> ${presentEvent.location}` : ''}
          </div>` : ''}
      </div>
    `;
    
    // Store the event names as a data attribute for hover highlighting
    if (hasEvents) {
      presentEl.dataset.eventNames = presentEvent.events.map(e => e.name).join(',');
    }
    
    container.appendChild(presentEl);
  } else {
    // Display placeholder for empty present
    const emptyPresent = document.createElement('div');
    emptyPresent.className = 'timeline-page present-page';
    emptyPresent.innerHTML = `
      <div class="timeline-content">
        <span class="timeline-page">Current Page</span>
        <p>Story beginning</p>
      </div>
    `;
    container.appendChild(emptyPresent);
  }
}

// Render future events
function renderFutureEvents(futureEvents, container) {
  if (Array.isArray(futureEvents) && futureEvents.length > 0) {
    futureEvents.forEach((page, index) => {
      const pageEl = document.createElement('div');
      pageEl.className = 'timeline-page future-page';
      
      // Add data for future page index (using pagesAway)
      if (page.pagesAway !== undefined) {
        const currentPage = document.querySelector('.present-page')?.dataset?.pageIndex || 0;
        const futurePageIndex = parseInt(currentPage) + page.pagesAway;
        pageEl.dataset.pageIndex = futurePageIndex;
      }
      
      pageEl.innerHTML = `
        <div class="timeline-content">
          <span class="timeline-page">Page ${page.pagesAway !== 1 ? `+${page.pagesAway}` : 'Next'}</span>
          <p>${page.event}</p>
          <div class="timeline-details">
            ${page.characters ? `<strong>Characters:</strong> ${page.characters.map(c => `<span class="highlight-character">${c}</span>`).join(', ')}<br>` : ''}
            ${page.location ? `<strong>Location:</strong> <span class="highlight-location">${page.location}</span><br>` : ''}
            ${page.importance ? `<strong>Significance:</strong> ${page.importance}/10` : ''}
          </div>
        </div>
      `;
      
      container.appendChild(pageEl);
    });
  } else {
    // Display message when future predictions failed or don't exist
    const emptyFuture = document.createElement('div');
    emptyFuture.className = 'timeline-page empty-page';
    emptyFuture.innerHTML = `
      <div class="timeline-content">
        <p>Future pages loading...</p>
      </div>
    `;
    container.appendChild(emptyFuture);
  }
}

// Render finale event
function renderFinaleEvent(finaleEvent, finaleContainer) {
  const finaleEl = document.createElement('div');
  finaleEl.className = `timeline-page finale-page ${finaleEvent.achievable ? 'achievable' : 'unachievable'}`;
  finaleEl.innerHTML = `
    <div class="timeline-content finale-content">
      <span class="timeline-page">Finale</span>
      <p>${finaleEvent.event}</p>
      <div class="timeline-details">
        ${finaleEvent.characters ? 
          `<strong>Characters:</strong> ${Array.isArray(finaleEvent.characters) ? 
            finaleEvent.characters.join(', ') : finaleEvent.characters}<br>` : ''}
        ${finaleEvent.location ? 
          `<strong>Location:</strong> ${finaleEvent.location}<br>` : ''}
        ${finaleEvent.achievable === false ? 
          `<span class="unachievable-reason">Unachievable: ${finaleEvent.achievabilityReason || 'Current trajectory diverges from this ending'}</span>` : ''}
      </div>
    </div>
  `;
  
  finaleContainer.appendChild(finaleEl);
  
  // Add click handler for finale event
  finaleEl.querySelector('.timeline-content').addEventListener('click', (e) => {
    e.stopPropagation();
    showFinaleEventDetails(finaleEvent, e);
  });
  
  // Use the new module to handle finale visibility
  setupFinaleVisibility(finaleContainer.closest('.timeline-section'), finaleEl);
}

// Setup click handlers for timeline events
function setupTimelineClickHandlers(container, timelineData) {
  const pastContainer = container.querySelector('.timeline-past');
  const presentContainer = container.querySelector('.timeline-present');
  const futureContainer = container.querySelector('.timeline-future');
  
  container.querySelectorAll('.timeline-content').forEach(content => {
    content.addEventListener('click', (e) => {
      e.stopPropagation();
      
      // Get the event data
      const pageEl = content.closest('.timeline-page');
      const pageType = pageEl.classList.contains('past-page') ? 'past' : 
                      pageEl.classList.contains('present-page') ? 'present' : 
                      pageEl.classList.contains('future-page') ? 'future' : 'finale';
      
      // Determine which timeline item was clicked
      let pageData;
      if (pageType === 'past') {
        const index = Array.from(pastContainer.children).indexOf(pageEl);
        // Make sure we have a valid index and that pastEvents exists
        if (index >= 0 && timelineData.past && timelineData.past[index]) {
          pageData = timelineData.past[index];
        } else {
          // Fallback for missing event data
          pageData = {summary: "Past page details unavailable", pageIndex: 0};
        }
      } else if (pageType === 'present') {
        pageData = timelineData.present || {summary: "Current point in story"};
      } else if (pageType === 'future') {
        const index = Array.from(futureContainer.children).indexOf(pageEl);
        if (index >= 0 && timelineData.future && timelineData.future[index]) {
          pageData = timelineData.future[index];
        } else {
          pageData = {event: "Future page details unavailable", pagesAway: 1};
        }
      } else {
        pageData = timelineData.finale;
      }
      
      // Show details in a tooltip panel
      if (pageType === 'finale') {
        showFinaleEventDetails(pageData, e);
      } else {
        showTimelineEventDetails(pageData, pageType, e);
      }
    });
  });
}

// Show timeline event details
function showTimelineEventDetails(page, pageType, clickEvent) {
  // Create info panel content
  let title;
  if (pageType === 'past') {
    title = `Story Page ${page.pageIndex !== undefined ? page.pageIndex + 1 : 'Past'}`;
  } else if (pageType === 'present') {
    title = 'Current Story Page';
  } else {
    title = `Future Page (${page.pagesAway} page${page.pagesAway !== 1 ? 's' : ''} ahead)`;
  }
  
  // Build content based on event type
  let content = '';
  
  if (pageType === 'past' || pageType === 'present') {
    content += `<p>${page.summary || "No summary available."}</p>`;
    
    if (page.events && page.events.length) {
      content += `<h5>Events on this page:</h5>`;
      page.events.forEach(e => {
        content += `<p><span class="highlight-event">${e.name}</span>: ${e.description || "No description"}</p>`;
      });
    }
  } else {
    // Future page
    content += `<p><strong>Page content:</strong> ${page.event}</p>`;
    
    if (page.characters && page.characters.length) {
      content += `<h5>Characters Present:</h5>`;
      content += `<p>${page.characters.map(c => `<span class="highlight-character">${c}</span>`).join(', ')}</p>`;
    }
    
    if (page.location) {
      content += `<p><strong>Location:</strong> <span class="highlight-location">${page.location}</span></p>`;
    }
    
    if (page.importance) {
      content += `<p><strong>Significance:</strong> ${page.importance}/10</p>`;
    }
  }
  
  // Get position based on the click event
  const position = {
    x: clickEvent.clientX,
    y: clickEvent.clientY
  };
  
  // Create the panel with content and position
  createEnhancedInfoPanel(title, content, position);
}

// Show finale event details
function showFinaleEventDetails(finaleEvent, clickEvent) {
  // Create title
  const title = `Story Finale: ${finaleEvent.userProvided ? '(User Defined)' : '(AI Generated)'}`;
  
  // Build content
  let content = `
    <p><strong>Event:</strong> ${finaleEvent.event}</p>
    <p>${finaleEvent.description || 'No detailed description available.'}</p>
  `;
  
  if (finaleEvent.characters && (typeof finaleEvent.characters === 'string' || finaleEvent.characters.length)) {
    content += `<h5>Key Characters:</h5>`;
    if (typeof finaleEvent.characters === 'string') {
      content += `<p><span class="highlight-character">${finaleEvent.characters}</span></p>`;
    } else {
      content += `<p>${finaleEvent.characters.map(c => `<span class="highlight-character">${c}</span>`).join(', ')}</p>`;
    }
  }
  
  if (finaleEvent.location) {
    content += `<p><strong>Location:</strong> <span class="highlight-location">${finaleEvent.location}</span></p>`;
  }
  
  if (finaleEvent.achievable === false) {
    content += `
      <div class="unachievable-finale">
        <h5>⚠️ Currently Unachievable</h5>
        <p>${finaleEvent.achievabilityReason || 'The current story trajectory makes this ending difficult to reach naturally.'}</p>
        ${finaleEvent.userProvided ? 
          `<p><em>Since this is a user-defined ending, the story will try to work toward it, but may not reach it exactly as specified.</em></p>` : 
          `<p><em>The system will generate a new potential ending that aligns with the current narrative direction.</em></p>`}
      </div>
    `;
  }
  
  // Get position based on the click event
  const position = {
    x: clickEvent.clientX,
    y: clickEvent.clientY
  };
  
  // Create the panel with content and position
  createEnhancedInfoPanel(title, content, position);
}

// Setup timeline resize handler
function setupTimelineResize(container) {
  const timelineWrapper = container.closest('.timeline-container-wrapper');
  const resizeHandle = container.querySelector('.timeline-resize-handle');
  
  let startY, startHeight;
  
  function onMouseDown(e) {
    startY = e.clientY;
    startHeight = parseInt(document.defaultView.getComputedStyle(timelineWrapper).height, 10);
    
    document.documentElement.addEventListener('mousemove', onMouseMove);
    document.documentElement.addEventListener('mouseup', onMouseUp);
    
    e.preventDefault(); // Prevent text selection during drag
  }
  
  function onMouseMove(e) {
    const newHeight = startHeight - (e.clientY - startY);
    if (newHeight > 40 && newHeight < window.innerHeight / 2) {
      timelineWrapper.style.height = `${newHeight}px`;
    }
  }
  
  function onMouseUp() {
    document.documentElement.removeEventListener('mousemove', onMouseMove);
    document.documentElement.removeEventListener('mouseup', onMouseUp);
  }
  
  resizeHandle.addEventListener('mousedown', onMouseDown);
}

// New function: Setup event-page highlighting connections
function setupTimelineHighlightConnections(container) {
  // Wait for DOM to be fully loaded
  setTimeout(() => {
    // Setup hover events for timeline pages
    setupTimelinePageHighlighting(container);
  }, 500);
}

// Helper function to setup timeline page highlighting
function setupTimelinePageHighlighting(container) {
  // Find all timeline pages with associated events
  container.querySelectorAll('.timeline-page[data-event-names]').forEach(page => {
    page.addEventListener('mouseenter', () => {
      const eventNames = page.dataset.eventNames.split(',');
      
      // Highlight each event in the sidebar
      eventNames.forEach(eventName => {
        document.querySelectorAll(`#elements-list li[data-event-name="${eventName}"]`).forEach(eventItem => {
          eventItem.classList.add('event-highlighted');
        });
      });
    });
    
    page.addEventListener('mouseleave', () => {
      // Remove highlight from all events
      document.querySelectorAll('#elements-list li.event-highlighted').forEach(eventItem => {
        eventItem.classList.remove('event-highlighted');
      });
    });
  });
}