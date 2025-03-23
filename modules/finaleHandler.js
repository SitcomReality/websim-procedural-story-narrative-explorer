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
  
  // Initial check with a delay to prevent layout thrashing
  setTimeout(checkFinaleVisibility, 300);
  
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
      if (!entry.isIntersecting) {
        requestAnimationFrame(checkFinaleVisibility);
      } else if (entry.intersectionRatio > 0.5) {
        finaleEl.classList.remove('fixed-finale');
      }
    });
  }, {
    threshold: [0.5], // Only check at 50% visibility
    root: timelineContainer
  });
  
  observer.observe(finaleEl);
  
  // Use more efficient event listeners
  let scrollTimer;
  timelineContainer.addEventListener('scroll', () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(checkFinaleVisibility, 100);
  });
  
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(checkFinaleVisibility, 200);
  });
}