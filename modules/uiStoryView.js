import { storyCoreInstance } from "storyCore";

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

  // Button to generate the next page based on previous context.
  const nextPageBtn = document.createElement("button");
  nextPageBtn.id = "next-page-btn";
  nextPageBtn.innerText = "Next Page";
  nextPageBtn.addEventListener("click", () => {
    const previousPage = storyCoreInstance.pages.slice(-1)[0] || "";
    const newPage = storyCoreInstance.generateNextPage(previousPage);
    storyCoreInstance.addPage(newPage);
    
    const newParagraph = document.createElement("p");
    newParagraph.textContent = newPage;
    storyContent.appendChild(newParagraph);
    storyContent.scrollTop = storyContent.scrollHeight;
    updateElementsList();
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
          alert(`Details for ${item.name || (key + ' ' + (index + 1))}:\n${JSON.stringify(item, null, 2)}`);
        });
        list.appendChild(listItem);
      });
    }

    section.appendChild(list);
    elementsList.appendChild(section);
  }
}

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

