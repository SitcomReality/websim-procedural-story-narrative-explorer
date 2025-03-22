import { CONFIG } from "../config.js";

export function initSplash(container, { onNewStory, onLoadStory }) {
  container.innerHTML = `
    <div class="splash-content">
      <h1>Welcome to the Story Narrative Explorer</h1>
      <div class="splash-buttons">
        <button id="new-story-btn">
          <svg width="20" height="20" viewBox="0 0 24 24">
            <path fill="#fff" d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm1 15h-2v-2h2Zm0-4h-2V7h2Z"/>
          </svg>
          New Story
        </button>
        <button id="load-story-btn">
          <svg width="20" height="20" viewBox="0 0 24 24">
            <path fill="#fff" d="M13 3a9 9 0 0 0-9 9H1l4 4 4-4H6a7 7 0 1 1 7 7 7 7 0 0 1-4.9-2h2.1a5 5 0 1 0-5-5 5 5 0 0 0 2.7 4H10a3 3 0 1 1 3-3 3 3 0 0 1-2.9-2H13Z"/>
          </svg>
          Load Story
        </button>
      </div>
    </div>
  `;

  container.querySelector("#new-story-btn").addEventListener("click", () => {
    showStorySettingsForm(container, onNewStory);
  });
  container.querySelector("#load-story-btn").addEventListener("click", onLoadStory);
}

function showStorySettingsForm(container, onSubmit) {
  // Clear container and add a form for configuring the new story
  const formContent = document.createElement("div");
  formContent.innerHTML = `
    <div class="story-settings-form">
      <h2>Configure Your New Story</h2>
      
      <div class="form-group">
        <label for="story-title">Story Title</label>
        <input type="text" id="story-title" value="${CONFIG.defaultTitle}">
      </div>
      
      <div class="form-group">
        <label for="story-genre">Genre</label>
        <select id="story-genre">
          <option value="fantasy" ${CONFIG.initialSettings.genre === "fantasy" ? "selected" : ""}>Fantasy</option>
          <option value="sci-fi" ${CONFIG.initialSettings.genre === "sci-fi" ? "selected" : ""}>Science Fiction</option>
          <option value="mystery" ${CONFIG.initialSettings.genre === "mystery" ? "selected" : ""}>Mystery</option>
          <option value="horror" ${CONFIG.initialSettings.genre === "horror" ? "selected" : ""}>Horror</option>
          <option value="romance" ${CONFIG.initialSettings.genre === "romance" ? "selected" : ""}>Romance</option>
          <option value="historical" ${CONFIG.initialSettings.genre === "historical" ? "selected" : ""}>Historical</option>
          <option value="adventure" ${CONFIG.initialSettings.genre === "adventure" ? "selected" : ""}>Adventure</option>
        </select>
      </div>
      
      <div class="form-group">
        <label for="story-setting">Setting</label>
        <select id="story-setting">
          <option value="medieval" ${CONFIG.initialSettings.setting === "medieval" ? "selected" : ""}>Medieval</option>
          <option value="futuristic" ${CONFIG.initialSettings.setting === "futuristic" ? "selected" : ""}>Futuristic</option>
          <option value="contemporary" ${CONFIG.initialSettings.setting === "contemporary" ? "selected" : ""}>Contemporary</option>
          <option value="ancient" ${CONFIG.initialSettings.setting === "ancient" ? "selected" : ""}>Ancient</option>
          <option value="post-apocalyptic" ${CONFIG.initialSettings.setting === "post-apocalyptic" ? "selected" : ""}>Post-Apocalyptic</option>
          <option value="steampunk" ${CONFIG.initialSettings.setting === "steampunk" ? "selected" : ""}>Steampunk</option>
          <option value="cyberpunk" ${CONFIG.initialSettings.setting === "cyberpunk" ? "selected" : ""}>Cyberpunk</option>
        </select>
      </div>
      
      <div class="form-group">
        <label for="story-mood">Mood</label>
        <select id="story-mood">
          <option value="mysterious" ${CONFIG.initialSettings.mood === "mysterious" ? "selected" : ""}>Mysterious</option>
          <option value="upbeat" ${CONFIG.initialSettings.mood === "upbeat" ? "selected" : ""}>Upbeat</option>
          <option value="dark" ${CONFIG.initialSettings.mood === "dark" ? "selected" : ""}>Dark</option>
          <option value="whimsical" ${CONFIG.initialSettings.mood === "whimsical" ? "selected" : ""}>Whimsical</option>
          <option value="tense" ${CONFIG.initialSettings.mood === "tense" ? "selected" : ""}>Tense</option>
          <option value="melancholic" ${CONFIG.initialSettings.mood === "melancholic" ? "selected" : ""}>Melancholic</option>
          <option value="hopeful" ${CONFIG.initialSettings.mood === "hopeful" ? "selected" : ""}>Hopeful</option>
        </select>
      </div>
      
      <div class="settings-buttons">
        <button id="start-story-btn">Begin Story</button>
        <button id="back-to-splash-btn">Back</button>
      </div>
    </div>
  `;
  
  // Clear current content and add the form
  container.innerHTML = '';
  container.appendChild(formContent);
  
  // Handle form submission
  document.getElementById("start-story-btn").addEventListener("click", () => {
    const settings = {
      title: document.getElementById("story-title").value,
      genre: document.getElementById("story-genre").value,
      setting: document.getElementById("story-setting").value,
      mood: document.getElementById("story-mood").value
    };
    
    onSubmit(settings);
  });
  
  // Handle back button
  document.getElementById("back-to-splash-btn").addEventListener("click", () => {
    initSplash(container, { onNewStory, onLoadStory: () => {} });
  });
}