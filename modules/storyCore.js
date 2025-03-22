export class StoryCore {
  constructor() {
    this.title = "New Story";
    this.pages = [];
    this.events = [];
    this.locations = [];
    this.characters = [];
  }

  // Track events, locations, and characters
  addEvent(event) {
    this.events.push(event);
  }
  addLocation(location) {
    this.locations.push(location);
  }
  addCharacter(character) {
    this.characters.push(character);
  }

  // Append a new page’s prose
  addPage(prose) {
    this.pages.push(prose);
    return prose;
  }

  // Generate the next page using previous page context.
  generateNextPage(previousPage) {
    let newContent = "The narrative unfolds... ";
    if (previousPage) {
      newContent += "Building on: " + previousPage.substring(0, 50) + "...";
    } else {
      newContent += "This is the beginning of an epic tale.";
    }
    // Future implementation may incorporate events, characters, etc.
    return newContent;
  }

  // Retrieve a summary of story elements for display.
  getStoryElements() {
    return {
      events: this.events,
      locations: this.locations,
      characters: this.characters
    };
  }
}

export const storyCoreInstance = new StoryCore();

