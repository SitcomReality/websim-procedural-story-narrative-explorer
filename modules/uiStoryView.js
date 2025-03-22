import { storyCoreInstance } from "storyCore";
import { saveStory } from "storyStorage";

export function initStoryView() {
  const storyView = document.getElementById("story-view");
  const elementsList = document.getElementById("elements-list");

  // Clear previous content
  storyView.innerHTML = "";
  elementsList.innerHTML = "";

  // Container for story pages and controls
  const pageContainer = document.createElement("div");
  pageContainer.id = "page-container";

  // Container to hold the narrative pages
  const storyContent = document.createElement("div");
  storyContent.id = "story-content";
  
  if (storyCoreInstance.pages.length > 0) {
    storyCoreInstance.pages.forEach(page => {
      const p = document.createElement("p");
      p.textContent = page;
      storyContent.appendChild(p);
    });
  } else {
    const p = document.createElement("p");
    p.textContent = "Your story will begin here...";
    storyContent.appendChild(p);
  }
  pageContainer.appendChild(storyContent);

  // Loading indicator
  const loadingIndicator = document.createElement("div");
  loadingIndicator.id = "loading-indicator";
  loadingIndicator.textContent = "";
  loadingIndicator.style.display = "none";
  pageContainer.appendChild(loadingIndicator);

  // Button to generate the next page based on previous context.
  const nextPageBtn = document.createElement("button");
  nextPageBtn.id = "next-page-btn";
  nextPageBtn.innerText = "Next Page";
  nextPageBtn.addEventListener("click", async () => {
    loadingIndicator.textContent = "Generating next page...";
    loadingIndicator.style.display = "block";
    nextPageBtn.disabled = true;
    
    try {
      const newPage = await storyCoreInstance.generateNextPage();
      storyCoreInstance.addPage(newPage);
      
      const newParagraph = document.createElement("p");
      newParagraph.textContent = newPage;
      storyContent.appendChild(newParagraph);
      storyContent.scrollTop = storyContent.scrollHeight;
      updateElementsList();
      saveStory();
    } catch (error) {
      console.error("Error generating page:", error);
      alert("There was an error generating the next page. Please try again.");
    } finally {
      loadingIndicator.style.display = "none";
      nextPageBtn.disabled = false;
    }
  });
  pageContainer.appendChild(nextPageBtn);

  storyView.appendChild(pageContainer);
  updateElementsList();
}

function updateElementsList() {
  const elementsList = document.getElementById("elements-list");
  elementsList.innerHTML = "";
  const storyElements = storyCoreInstance.getStoryElements();

  for (let key in storyElements) {
    const section = document.createElement("div");
    section.className = "element-section";
    section.innerHTML = `<h3>${capitalize(key)}</h3>`;
    const list = document.createElement("ul");

    if (storyElements[key].length === 0) {
      const listItem = document.createElement("li");
      listItem.textContent = "None";
      list.appendChild(listItem);
    } else {
      storyElements[key].forEach((item, index) => {
        const listItem = document.createElement("li");
        listItem.textContent = item.name || `${key} ${index + 1}`;
        listItem.addEventListener("click", () => {
          showElementDetails(item, key);
        });
        list.appendChild(listItem);
      });
    }

    section.appendChild(list);
    elementsList.appendChild(section);
  }
}

function showElementDetails(item, elementType) {
  // Remove any existing details panel
  const existingPanel = document.querySelector(".element-details");
  if (existingPanel) existingPanel.remove();
  
  const detailsPanel = document.createElement("div");
  detailsPanel.className = "element-details";
  
  let detailsHTML = `<h4>${item.name}</h4>`;
  
  if (item.description) {
    detailsHTML += `<p>${item.description}</p>`;
  }
  
  // For characters, show their relationships
  if (elementType === "characters") {
    const relationships = storyCoreInstance.getCharacterRelationships(item.name);
    if (relationships.length > 0) {
      detailsHTML += `<h5>Relationships:</h5><div class="relationships">`;
      relationships.forEach(rel => {
        const otherCharacter = rel.character1 === item.name ? rel.character2 : rel.character1;
        detailsHTML += `
          <div class="relationship-item">
            <strong>${otherCharacter}</strong>: ${rel.relationship}
            <p>${rel.description}</p>
          </div>
        `;
      });
      detailsHTML += `</div>`;
    }
  }
  
  detailsPanel.innerHTML = detailsHTML;
  
  // Close button
  const closeBtn = document.createElement("button");
  closeBtn.textContent = "Close";
  closeBtn.style.marginTop = "10px";
  closeBtn.addEventListener("click", () => detailsPanel.remove());
  detailsPanel.appendChild(closeBtn);
  
  // Add the panel to the elements section
  document.getElementById("story-elements").appendChild(detailsPanel);
}

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}