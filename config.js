export const CONFIG = {
  defaultTitle: "Untitled Story",
  initialSettings: {
    genre: "fantasy",
    setting: "medieval",
    mood: "mysterious"
  },
  genres: [
    "fantasy", "sci-fi", "mystery", "horror", 
    "romance", "historical", "adventure"
  ],
  settings: [
    "medieval", "futuristic", "contemporary", "ancient", 
    "post-apocalyptic", "steampunk", "cyberpunk"
  ],
  moods: [
    "mysterious", "upbeat", "dark", "whimsical", 
    "tense", "melancholic", "hopeful"
  ],
  theme: {
    prefersDarkMode: window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches,
    fontFamily: {
      heading: "'Playfair Display', serif",
      body: "'Raleway', sans-serif"
    }
  },
  // New configuration for timeline features
  timelineSettings: {
    futurePredictionCount: 5,    // Number of future events to predict
    pastEventsDisplayed: 5,      // Number of past events to show in timeline
    showImportanceIndicator: true, // Whether to show event importance
    enableFinaleEvent: true       // Whether to show the finale event
  },
  // Configuration for narrative choices
  narrativeSettings: {
    choicesPerPage: 3,  // Number of choices to offer
    allowDirectorsChoice: true // Whether to allow following the "director's" path
  }
};