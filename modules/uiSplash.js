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

  container.querySelector("#new-story-btn").addEventListener("click", onNewStory);
  container.querySelector("#load-story-btn").addEventListener("click", onLoadStory);
}

