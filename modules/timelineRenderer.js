/**
 * Timeline Renderer Module
 * Separated rendering logic from timelineManager.js for better code organization
 */

import { createEnhancedInfoPanel } from "./infoPanel.js";
import { CONFIG } from "../config.js";

// Render the timeline into a provided container
export function renderTimeline(timelineData, container) {
  if (!container) return;
  
  container.innerHTML = `
    <div class="timeline-resize-handle" title="Drag to resize"></div>
    <button class="timeline-collapse-toggle">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="7 11 12 6 17 11"></polyline>
        <polyline points="7 17 12 12 17 17"></polyline>
      </svg>
      Minimize
    </button>
    <h3 class="timeline-title">Story Timeline</h3>
    <div class="timeline-container">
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
  
  // Modify the click handlers for timeline content
  setupTimelineClickHandlers(container, timelineData);
  
  // Add resize functionality
  setupTimelineResize(container);
  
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

// Render past events
function renderPastEvents(pastEvents, container) {
  if (Array.isArray(pastEvents) && pastEvents.length > 0) {
    pastEvents.forEach(event => {
      const eventEl = document.createElement('div');
      eventEl.className = 'timeline-event past-event';
      eventEl.innerHTML = `
        <div class="timeline-point"></div>
        <div class="timeline-content">
          <span class="timeline-page">Page ${event.pageIndex + 1}</span>
          <p>${event.summary}</p>
          <div class="timeline-details">
            ${event.events && event.events.length ? 
              `<strong>Events:</strong> ${event.events.map(e => e.name).join(', ')}` : ''}
          </div>
        </div>
      `;
      
      container.appendChild(eventEl);
    });
  } else {
    // Display message when no past events exist
    const emptyPast = document.createElement('div');
    emptyPast.className = 'timeline-event empty-event';
    emptyPast.innerHTML = `
      <div class="timeline-point"></div>
      <div class="timeline-content">
        <p>No past events</p>
      </div>
    `;
    container.appendChild(emptyPast);
  }
}

// Render present event
function renderPresentEvent(presentEvent, container) {
  if (presentEvent && Object.keys(presentEvent).length > 0) {
    const presentEl = document.createElement('div');
    presentEl.className = 'timeline-event present-event';
    presentEl.innerHTML = `
      <div class="timeline-point present-point"></div>
      <div class="timeline-content">
        <span class="timeline-page">Current</span>
        <p>${presentEvent.summary || "Present moment"}</p>
        ${presentEvent.characters ? 
          `<div class="timeline-details">
            <strong>Characters:</strong> ${presentEvent.characters ? presentEvent.characters.join(', ') : ''}
            ${presentEvent.location ? `<br><strong>Location:</strong> ${presentEvent.location}` : ''}
          </div>` : ''}
      </div>
    `;
    
    container.appendChild(presentEl);
  } else {
    // Display placeholder for empty present
    const emptyPresent = document.createElement('div');
    emptyPresent.className = 'timeline-event present-event';
    emptyPresent.innerHTML = `
      <div class="timeline-point present-point"></div>
      <div class="timeline-content">
        <span class="timeline-page">Current</span>
        <p>Story beginning</p>
      </div>
    `;
    container.appendChild(emptyPresent);
  }
}

// Render future events
function renderFutureEvents(futureEvents, container) {
  if (Array.isArray(futureEvents) && futureEvents.length > 0) {
    futureEvents.forEach((event, index) => {
      const eventEl = document.createElement('div');
      eventEl.className = 'timeline-event future-event';
      eventEl.innerHTML = `
        <div class="timeline-point"></div>
        <div class="timeline-content">
          <span class="timeline-page">In ${event.pagesAway} page${event.pagesAway !== 1 ? 's' : ''}</span>
          <p>${event.event}</p>
          <div class="timeline-details">
            ${event.characters ? `<strong>Characters:</strong> ${event.characters.join(', ')}<br>` : ''}
            ${event.location ? `<strong>Location:</strong> ${event.location}<br>` : ''}
            ${event.importance ? `<strong>Importance:</strong> ${event.importance}/10` : ''}
          </div>
        </div>
      `;
      
      container.appendChild(eventEl);
    });
  } else {
    // Display message when future predictions failed or don't exist
    const emptyFuture = document.createElement('div');
    emptyFuture.className = 'timeline-event empty-event';
    emptyFuture.innerHTML = `
      <div class="timeline-point"></div>
      <div class="timeline-content">
        <p>Future predictions loading...</p>
      </div>
    `;
    container.appendChild(emptyFuture);
  }
}

// Render finale event
function renderFinaleEvent(finaleEvent, container) {
  const finaleEl = document.createElement('div');
  finaleEl.className = `timeline-event finale-event ${finaleEvent.achievable ? 'achievable' : 'unachievable'}`;
  finaleEl.innerHTML = `
    <div class="timeline-point finale-point"></div>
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
  
  container.appendChild(finaleEl);
  
  // Add click handler for finale event
  finaleEl.querySelector('.timeline-content').addEventListener('click', (e) => {
    e.stopPropagation();
    showFinaleEventDetails(finaleEvent, e);
  });
  
  // Ensure finale is always visible at the right edge
  // Add observer to check if finale would be out of view
  observeFinaleVisibility(container, finaleEl);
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
      const eventEl = content.closest('.timeline-event');
      const eventType = eventEl.classList.contains('past-event') ? 'past' : 
                      eventEl.classList.contains('present-event') ? 'present' : 
                      eventEl.classList.contains('future-event') ? 'future' : 'finale';
      
      // Determine which timeline item was clicked
      let eventData;
      if (eventType === 'past') {
        const index = Array.from(pastContainer.children).indexOf(eventEl);
        eventData = timelineData.past[index];
      } else if (eventType === 'present') {
        eventData = timelineData.present;
      } else if (eventType === 'future') {
        const index = Array.from(futureContainer.children).indexOf(eventEl);
        eventData = timelineData.future[index];
      } else {
        eventData = timelineData.finale;
      }
      
      // Show details in a tooltip panel
      if (eventType === 'finale') {
        showFinaleEventDetails(eventData, e);
      } else {
        showTimelineEventDetails(eventData, eventType, e);
      }
    });
  });
}

// Show timeline event details
function showTimelineEventDetails(event, eventType, clickEvent) {
  // Create info panel content
  let title;
  if (eventType === 'past') {
    title = `Past Event - Page ${event.pageIndex + 1}`;
  } else if (eventType === 'present') {
    title = 'Current Story Point';
  } else {
    title = `Future Event (${event.pagesAway} page${event.pagesAway !== 1 ? 's' : ''} ahead)`;
  }
  
  // Build content based on event type
  let content = '';
  
  if (eventType === 'past' || eventType === 'present') {
    content += `<p>${event.summary || "No summary available."}</p>`;
    
    if (event.events && event.events.length) {
      content += `<h5>Associated Events:</h5>`;
      event.events.forEach(e => {
        content += `<p><span class="highlight-event">${e.name}</span>: ${e.description || "No description"}</p>`;
      });
    }
  } else {
    // Future event
    content += `<p><strong>Event:</strong> ${event.event}</p>`;
    
    if (event.characters && event.characters.length) {
      content += `<h5>Characters Involved:</h5>`;
      content += `<p>${event.characters.map(c => `<span class="highlight-character">${c}</span>`).join(', ')}</p>`;
    }
    
    if (event.location) {
      content += `<p><strong>Location:</strong> <span class="highlight-location">${event.location}</span></p>`;
    }
    
    if (event.importance) {
      content += `<p><strong>Significance:</strong> ${event.importance}/10</p>`;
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
  const collapseToggle = container.querySelector('.timeline-collapse-toggle');
  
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
  
  // Handle collapse/expand
  collapseToggle.addEventListener('click', () => {
    const isMinimized = timelineWrapper.classList.toggle('minimized-timeline');
    
    // Update button text and icon
    if (isMinimized) {
      collapseToggle.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="7 13 12 18 17 13"></polyline>
        </svg>
        Expand
      `;
    } else {
      collapseToggle.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="7 11 12 6 17 11"></polyline>
          <polyline points="7 17 12 12 17 17"></polyline>
        </svg>
        Minimize
      `;
    }
  });
  
  resizeHandle.addEventListener('mousedown', onMouseDown);
}

// Ensure finale is always visible at the right edge
function observeFinaleVisibility(container, finaleEl) {
  // Early return if container or finaleEl is null/undefined
  if (!container || !finaleEl) return;
  
  const timelineContainer = container.querySelector('.timeline-container');
  if (!timelineContainer) return;
  
  // Check if finale is out of view and fix it if needed
  function checkFinaleVisibility() {
    // Skip if finaleEl is no longer in the DOM
    if (!finaleEl || !document.body.contains(finaleEl)) return;
    
    const timelineRect = timelineContainer.getBoundingClientRect();
    const finaleRect = finaleEl.getBoundingClientRect();
    
    // If finale is to the right of the visible area
    if (finaleRect.left > timelineRect.right - 50) {
      finaleEl.classList.add('fixed-finale');
      
      // Position relative to the timeline container wrapper to ensure proper vertical alignment
      const wrapper = container.closest('.timeline-container-wrapper');
      if (wrapper) {
        const wrapperRect = wrapper.getBoundingClientRect();
        // Vertically center the finale element
        const topPosition = wrapperRect.top + (timelineContainer.offsetHeight / 2) - (finaleEl.offsetHeight / 2);
        finaleEl.style.top = `${topPosition}px`;
      }
    } else {
      // Reset position when scrolled into view
      if (finaleEl.classList.contains('fixed-finale')) {
        finaleEl.style.position = '';
        finaleEl.style.right = '';
        finaleEl.style.top = '';
        finaleEl.classList.remove('fixed-finale');
      }
    }
  }
  
  // Initial check
  setTimeout(checkFinaleVisibility, 100);
  
  // Set up mutation observer to detect when timeline is resized or changed
  const timelineObserver = new MutationObserver(() => {
    checkFinaleVisibility();
  });
  
  timelineObserver.observe(timelineContainer, {
    childList: true,
    subtree: true,
    attributes: true
  });
  
  // Set up intersection observer to monitor when finale goes out of view
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) {
        checkFinaleVisibility();
      } else {
        // Reset position when scrolled into view
        if (finaleEl && document.body.contains(finaleEl)) {
          finaleEl.style.position = '';
          finaleEl.style.right = '';
          finaleEl.style.top = '';
          finaleEl.classList.remove('fixed-finale');
        }
      }
    });
  }, {
    root: timelineContainer,
    threshold: 0.1 // Lower threshold to catch it earlier
  });
  
  if (finaleEl) {
    observer.observe(finaleEl);
  }
  
  // Also check when scrolling or resizing the timeline container
  timelineContainer.addEventListener('scroll', checkFinaleVisibility);
  window.addEventListener('resize', checkFinaleVisibility);
  
  // Check again after a short delay to ensure everything is properly laid out
  setTimeout(checkFinaleVisibility, 500);
  setTimeout(checkFinaleVisibility, 1000);
}