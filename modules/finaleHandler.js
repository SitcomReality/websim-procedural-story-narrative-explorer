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
  let isFixed = false;
  let positionTimer = null;
  
  // Check if finale is out of view and fix it if needed
  function updateFinalePosition() {
    // Skip if finaleEl is no longer in the DOM
    if (!finaleEl || !document.body.contains(finaleEl)) return;
    
    const timelineRect = timelineContainer.getBoundingClientRect();
    const finaleRect = finaleEl.getBoundingClientRect();
    
    // Determine if finale should be fixed
    const shouldBeFixed = finaleRect.right > timelineRect.right - 50;
    
    // Only update DOM if state changed
    if (shouldBeFixed !== isFixed) {
      isFixed = shouldBeFixed;
      
      if (shouldBeFixed) {
        finaleEl.classList.add('fixed-finale');
      } else {
        // Reset position when scrolled into view
        finaleEl.classList.remove('fixed-finale');
      }
    }
  }
  
  // Initial check after layout stabilizes
  positionTimer = setTimeout(() => {
    updateFinalePosition();
    // Second check after a bit more time
    setTimeout(updateFinalePosition, 1000);
  }, 500);
  
  // Use more efficient event listeners with throttling
  let scrolling = false;
  const trackElement = timelineContainer.querySelector('.timeline-track');
  
  if (trackElement) {
    trackElement.addEventListener('scroll', () => {
      if (!scrolling) {
        scrolling = true;
        requestAnimationFrame(() => {
          updateFinalePosition();
          scrolling = false;
        });
      }
    });
  }
  
  // Handle window resize with throttling
  let resizing = false;
  const resizeHandler = () => {
    if (!resizing) {
      resizing = true;
      requestAnimationFrame(() => {
        updateFinalePosition();
        resizing = false;
      });
    }
  };
  
  window.addEventListener('resize', resizeHandler);
  
  // Clean up function
  return () => {
    clearTimeout(positionTimer);
    window.removeEventListener('resize', resizeHandler);
  };
}