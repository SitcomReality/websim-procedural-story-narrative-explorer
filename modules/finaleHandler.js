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
  
  // Check if finale is out of view and fix it if needed
  function checkFinaleVisibility() {
    // Skip if finaleEl is no longer in the DOM
    if (!finaleEl || !document.body.contains(finaleEl)) return;
    
    const timelineRect = timelineContainer.getBoundingClientRect();
    const finaleRect = finaleEl.getBoundingClientRect();
    
    // If finale is to the right of the visible area
    if (finaleRect.left > timelineRect.right - 150) {
      finaleEl.classList.add('fixed-finale');
    } else {
      // Reset position when scrolled into view
      if (finaleEl.classList.contains('fixed-finale')) {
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
        // Only remove fixed position when scrolled into view naturally
        if (finaleEl && document.body.contains(finaleEl) && 
            entry.intersectionRatio > 0.5) { // Only if mostly visible
          finaleEl.classList.remove('fixed-finale');
        }
      }
    });
  }, {
    root: timelineContainer,
    threshold: [0.1, 0.5] // Check at different visibility thresholds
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