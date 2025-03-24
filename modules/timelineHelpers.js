/**
 * Timeline Helpers Module
 * Helper functions for timeline management to reduce complexity in other modules
 */

// Check if two timeline page entries have the same content
export function areTimelinePagesEqual(page1, page2) {
  if (!page1 || !page2) return false;
  
  // Compare summary text first since it's the most distinctive
  if (page1.summary !== page2.summary) return false;
  
  // If summaries match, check pageIndex
  if (page1.pageIndex !== page2.pageIndex) return false;
  
  // Check if events match by comparing event names
  const events1 = page1.events || [];
  const events2 = page2.events || [];
  
  if (events1.length !== events2.length) return false;
  
  // Compare event names
  const eventNames1 = events1.map(e => e.name).sort();
  const eventNames2 = events2.map(e => e.name).sort();
  
  for (let i = 0; i < eventNames1.length; i++) {
    if (eventNames1[i] !== eventNames2[i]) return false;
  }
  
  return true;
}

// Filter out duplicate entries from the timeline past array
export function removeDuplicateTimelinePages(timelinePages) {
  if (!Array.isArray(timelinePages) || timelinePages.length <= 1) return timelinePages;
  
  const uniquePages = [];
  
  for (let i = 0; i < timelinePages.length; i++) {
    const currentPage = timelinePages[i];
    // Check if this page is already in our unique pages list
    const isDuplicate = uniquePages.some(page => areTimelinePagesEqual(page, currentPage));
    
    if (!isDuplicate) {
      uniquePages.push(currentPage);
    }
  }
  
  return uniquePages;
}
