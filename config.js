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
  }
};