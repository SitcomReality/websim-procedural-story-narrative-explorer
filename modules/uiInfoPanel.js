/**
 * Info Panel UI Component
 * Provides a consistent way to display contextual information
 * throughout the application.
 */

// Create and show an info panel
export function createInfoPanel(title, content, position) {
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
  
  // Position the panel
  if (position) {
    if (position.x !== undefined) panel.style.left = `${position.x}px`;
    if (position.y !== undefined) panel.style.top = `${position.y}px`;
    if (position.right !== undefined) panel.style.right = `${position.right}px`;
    if (position.bottom !== undefined) panel.style.bottom = `${position.bottom}px`;
  }
  
  // Add to the document
  document.body.appendChild(panel);
  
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
  }, 0);
  
  // Close when clicking outside
  document.addEventListener('click', function closePanel(e) {
    if (!panel.contains(e.target) && document.body.contains(panel)) {
      panel.remove();
      document.removeEventListener('click', closePanel);
    }
  });
  
  return panel;
}

// Helper function to get optimal position for panel near an element
export function getOptimalPanelPosition(element) {
  const rect = element.getBoundingClientRect();
  const panelWidth = 350; // Default from CSS
  const position = {};
  
  // Try to position to the right if there's space
  const spaceRight = window.innerWidth - rect.right;
  if (spaceRight >= panelWidth + 20) {
    position.x = rect.right + 10;
    position.y = rect.top;
  } 
  // Otherwise try to position to the left
  else if (rect.left > panelWidth + 20) {
    position.x = rect.left - panelWidth - 10;
    position.y = rect.top;
  }
  // If there's not enough horizontal space, position below
  else {
    position.x = Math.max(20, window.innerWidth/2 - panelWidth/2);
    position.y = rect.bottom + 10;
  }
  
  return position;
}