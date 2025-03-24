export const CONFIG = {
  defaultTitle: "Untitled Story",
  initialSettings: {
    genre: ["fantasy"],
    setting: ["medieval"],
    mood: ["mysterious"],
    archetypes: [],
    themes: [],
    proseStyle: [],
    initialNotes: ""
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
  archetypes: [
    "hero's journey", "rags to riches", "tragedy/fall from grace", 
    "rebirth", "overcoming the monster", "quest", "voyage and return"
  ],
  themes: [
    "identity & belonging", "power & corruption", "justice & injustice", 
    "love & sacrifice", "fate vs. free will", "good vs. evil", 
    "order vs. chaos", "innocence vs. experience"
  ],
  proseStyles: [
    "complex/ornate", "lyrical/flowing", "informal/colloquial", 
    "figurative/poetic", "serious/somber", "epistolary", "dialogue-only",
    "minimalist", "stream of consciousness"
  ],
  theme: {
    prefersDarkMode: window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches,
    fontFamily: {
      heading: "'Playfair Display', serif",
      body: "'Raleway', sans-serif"
    }
  },
  timelineSettings: {
    futurePredictionCount: 5,    // Number of future events to predict
    pastEventsDisplayed: 5,      // Number of past events to show in timeline
    showImportanceIndicator: true, // Whether to show event importance
    enableFinaleEvent: true       // Whether to show the finale event
  },
  narrativeSettings: {
    choicesPerPage: 3,  // Number of choices to offer
    allowDirectorsChoice: true // Whether to allow following the "director's" path
  }
};