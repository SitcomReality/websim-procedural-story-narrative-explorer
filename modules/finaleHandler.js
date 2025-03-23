/**
 * Finale Handler Module
 * Handles the positioning and display of the finale event on the timeline
 */

// Position the finale element either naturally in the timeline or fixed to the right when out of view
export function setupFinaleVisibility(container, finaleEl) {
  // Early return if container or finaleEl is null/undefined
  if (!container || !finaleEl) return;
  
  const timelineContainer = container.querySelector('.timeline-container');
  if (!timelineContainer) return;
  
  // Initialize state
  let checkingVisibility = false;
  let visibilityTimeout = null;
  let lastState = null;
  
  // Check if finale is out of view and fix it if needed
  function checkFinaleVisibility() {
    // Prevent re-entry while already checking
    if (checkingVisibility) return;
    checkingVisibility = true;
    
    // Skip if finaleEl is no longer in the DOM
    if (!finaleEl || !document.body.contains(finaleEl)) {
      checkingVisibility = false;
      return;
    }
    
    const timelineRect = timelineContainer.getBoundingClientRect();
    const finaleRect = finaleEl.getBoundingClientRect();
    
    // If finale is to the right of the visible area
    const isOffscreen = finaleRect.left > timelineRect.right - 150;
    const currentState = isOffscreen ? 'fixed' : 'normal';
    
    // Only make DOM changes if state changed
    if (currentState !== lastState) {
      if (isOffscreen) {
        finaleEl.classList.add('fixed-finale');
      } else {
        // Reset position when scrolled into view
        finaleEl.classList.remove('fixed-finale');
      }
      lastState = currentState;
    }
    
    checkingVisibility = false;
  }
  
  // Initial check with a delay to prevent layout thrashing
  visibilityTimeout = setTimeout(() => {
    checkFinaleVisibility();
    // Second check after layout stabilizes
    setTimeout(checkFinaleVisibility, 500);
  }, 300);
  
  // Set up mutation observer with a debounce mechanism
  let debounceTimer;
  const timelineObserver = new MutationObserver(() => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(checkFinaleVisibility, 200);
  });
  
  timelineObserver.observe(timelineContainer, {
    childList: true,
    subtree: false,  // Reduced depth to improve performance
    attributes: false // Don't watch attributes to reduce callbacks
  });
  
  // Use a less aggressive intersection observer approach
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.target === finaleEl) {
        requestAnimationFrame(() => {
          if (!checkingVisibility) checkFinaleVisibility();
        });
      }
    });
  }, {
    threshold: [0.1, 0.5], // Check at multiple thresholds for better stability
    root: timelineContainer
  });
  
  observer.observe(finaleEl);
  
  // Use more efficient event listeners
  let scrollTimer;
  timelineContainer.addEventListener('scroll', () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(checkFinaleVisibility, 100);
  });
  
  // Track window resize with less frequency for stability
  let resizeTimer;
  const resizeHandler = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      // Force position recalculation on resize
      lastState = null;
      checkFinaleVisibility();
      // Double-check after layout settles
      setTimeout(checkFinaleVisibility, 300);
    }, 200);
  };
  
  window.addEventListener('resize', resizeHandler);
  
  // Clean up function for when component is removed
  const cleanup = () => {
    clearTimeout(visibilityTimeout);
    clearTimeout(debounceTimer);
    clearTimeout(scrollTimer);
    clearTimeout(resizeTimer);
    timelineObserver.disconnect();
    observer.disconnect();
    window.removeEventListener('resize', resizeHandler);
  };
  
  // Return cleanup function for potential future use
  return cleanup;
}