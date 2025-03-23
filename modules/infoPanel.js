/**
 * Enhanced Info Panel module
 * This file contains extracted and improved functionality from uiInfoPanel.js
 * with better error handling and debugging
 */

// Create and show an info panel
export function createEnhancedInfoPanel(title, content, position) {
  console.log("Creating enhanced info panel:", { title, position });
  
  // Remove any existing info panels
  document.querySelectorAll(".info-panel").forEach(panel => panel.remove());
  
  // Create the panel element
  const panel = document.createElement('div');
  panel.className = 'info-panel';
  panel.innerHTML = `
    <button class="info-panel-close" aria-label="Close">×</button>
    <h4>${title}</h4>
    <div class="info-panel-content"></div>
  `;
  
  // Add content to the panel
  if (typeof content === 'string') {
    panel.querySelector('.info-panel-content').innerHTML = content;
  } else if (content instanceof HTMLElement) {
    panel.querySelector('.info-panel-content').appendChild(content);
  }
  
  // Close button handler
  panel.querySelector('.info-panel-close').addEventListener('click', () => {
    panel.remove();
  });
  
  // Position the panel - fixed positioning for better visibility
  panel.style.position = 'fixed';
  
  if (position) {
    // Set position relative to the clicked element
    if (position.x !== undefined) {
      // Check if panel would go off-screen to the right
      const rightEdge = position.x + 450; // Use our max-width
      if (rightEdge > window.innerWidth) {
        panel.style.left = `${Math.max(10, window.innerWidth - 460)}px`; // Keep 10px margin
      } else {
        panel.style.left = `${position.x}px`;
      }
    }
    if (position.y !== undefined) panel.style.top = `${position.y}px`;
    if (position.right !== undefined) panel.style.right = `${position.right}px`;
    if (position.bottom !== undefined) panel.style.bottom = `${position.bottom}px`;
  } else {
    // Default center position if no position provided
    panel.style.left = '50%';
    panel.style.top = '50%';
    panel.style.transform = 'translate(-50%, -50%)';
  }
  
  // Ensure we're attaching to document.body
  try {
    document.body.appendChild(panel);
    console.log("Panel added to body:", panel);
  } catch (error) {
    console.error("Error appending panel to body:", error);
  }
  
  // Ensure panel doesn't go off-screen
  setTimeout(() => {
    const rect = panel.getBoundingClientRect();
    
    if (rect.right > window.innerWidth) {
      panel.style.left = `${window.innerWidth - rect.width - 20}px`;
    }
    
    if (rect.bottom > window.innerHeight) {
      panel.style.top = `${window.innerHeight - rect.height - 20}px`;
    }
    
    if (rect.left < 0) {
      panel.style.left = '20px';
    }
    
    if (rect.top < 0) {
      panel.style.top = '20px';
    }
    
    console.log("Panel positioned with rect:", rect);
  }, 0);
  
  // Close when clicking outside
  const closeHandler = function closePanel(e) {
    if (!panel.contains(e.target) && document.body.contains(panel)) {
      panel.remove();
      document.removeEventListener('click', closeHandler);
    }
  };
  
  // Use a setTimeout to add the event listener to avoid it triggering immediately
  setTimeout(() => {
    document.addEventListener('click', closeHandler);
  }, 100);
  
  return panel;
}