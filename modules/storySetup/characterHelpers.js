/**
 * Story Setup Wizard - Character & Relationship Helpers
 * Contains utility functions for managing character and relationship
 * entries in the wizard UI.
 */

// Create a character entry HTML snippet
export function createCharacterEntry(character, index) {
  return `
    <div class="character-entry" data-index="${index}">
      <div class="entry-header">
        <h5>Character ${index + 1}</h5>
        <button class="remove-btn remove-character" data-index="${index}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Name</label>
          <input type="text" class="character-name" placeholder="Character name" value="${character.name || ''}">
        </div>
      </div>
      <div class="form-group">
        <label>Description</label>
        <textarea class="character-description" rows="3" placeholder="Describe this character...">${character.description || ''}</textarea>
      </div>
    </div>
  `;
}

// Create a relationship entry HTML snippet
export function createRelationshipEntry(relationship, index, characters) {
  // Create options from current characters
  const characterOptions = characters.map(char => 
    `<option value="${char.name}" ${relationship.character1 === char.name ? 'selected' : ''}>${char.name}</option>`
  ).join('');
  
  const character2Options = characters.map(char => 
    `<option value="${char.name}" ${relationship.character2 === char.name ? 'selected' : ''}>${char.name}</option>`
  ).join('');
  
  // Define common relationship types
  const relationshipTypes = [
    'Friends', 'Family', 'Rivals', 'Siblings', 'Parent/Child', 'Mentor/Student', 
    'Allies', 'Enemies', 'Lovers', 'Exes', 'Colleagues', 'Neighbors', 'Acquaintances'
  ];
  
  const relationshipOptions = relationshipTypes.map(type => 
    `<option value="${type}" ${relationship.relationship === type ? 'selected' : ''}>${type}</option>`
  ).join('');
  
  return `
    <div class="relationship-entry" data-index="${index}">
      <div class="entry-header">
        <h5>Relationship ${index + 1}</h5>
        <button class="remove-btn remove-relationship" data-index="${index}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>
      <div class="form-row three-col">
        <div class="form-group">
          <label>Character 1</label>
          <select class="relationship-char1">
            <option value="">Select character</option>
            ${characterOptions}
            <option value="custom" ${!relationshipTypes.includes(relationship.relationship) && relationship.relationship ? 'selected' : ''}>Other (custom)</option>
          </select>
        </div>
        <div class="form-group">
          <label>Relationship</label>
          <select class="relationship-type">
            <option value="">Select type</option>
            ${relationshipOptions}
            <option value="custom" ${!relationshipTypes.includes(relationship.relationship) && relationship.relationship ? 'selected' : ''}>Other (custom)</option>
          </select>
        </div>
        <div class="form-group">
          <label>Character 2</label>
          <select class="relationship-char2">
            <option value="">Select character</option>
            ${character2Options}
          </select>
        </div>
      </div>
      <div class="form-group">
        <label>Description</label>
        <textarea class="relationship-description" rows="2" placeholder="Describe their relationship...">${relationship.description || ''}</textarea>
      </div>
    </div>
  `;
}

// Setup remove handlers for character and relationship entries
export function setupRemoveHandlers(container) {
  // Character remove buttons
  container.querySelectorAll('.remove-character').forEach(btn => {
    btn.addEventListener('click', () => {
      const characterEntry = btn.closest('.character-entry');
      characterEntry.remove();
      
      // Renumber remaining character entries
      container.querySelectorAll('.character-entry').forEach((entry, index) => {
        entry.dataset.index = index;
        entry.querySelector('h5').textContent = `Character ${index + 1}`;
        entry.querySelector('.remove-btn').dataset.index = index;
      });
      
      // Update relationship character selects
      updateRelationshipSelects(container);
      
      // Disable relationship button if fewer than 2 characters
      if (container.querySelectorAll('.character-entry').length < 2) {
        container.querySelector('#add-relationship').disabled = true;
        
        // Show empty message if needed
        const relationshipsContainer = container.querySelector('#relationships-container');
        if (relationshipsContainer.querySelectorAll('.relationship-entry').length === 0 && !relationshipsContainer.querySelector('.empty-message')) {
          relationshipsContainer.innerHTML = '<p class="empty-message">Add at least two characters to define relationships between them.</p>';
        }
      }
    });
  });
  
  // Relationship remove buttons
  container.querySelectorAll('.remove-relationship').forEach(btn => {
    btn.addEventListener('click', () => {
      const relationshipEntry = btn.closest('.relationship-entry');
      relationshipEntry.remove();
      
      // Renumber remaining relationship entries
      container.querySelectorAll('.relationship-entry').forEach((entry, index) => {
        entry.dataset.index = index;
        entry.querySelector('h5').textContent = `Relationship ${index + 1}`;
        entry.querySelector('.remove-btn').dataset.index = index;
      });
      
      // Show empty message if no relationships and we have fewer than 2 characters
      const relationshipsContainer = container.querySelector('#relationships-container');
      if (relationshipsContainer.querySelectorAll('.relationship-entry').length === 0 && 
          container.querySelectorAll('.character-entry').length < 2 &&
          !relationshipsContainer.querySelector('.empty-message')) {
        relationshipsContainer.innerHTML = '<p class="empty-message">Add at least two characters to define relationships between them.</p>';
      }
    });
  });
}

// Update relationship selects when character names change
export function updateRelationshipSelects(container) {
  const characters = getCharactersFromForm();
  
  const characterOptions = characters.map(char => 
    `<option value="${char.name}">${char.name}</option>`
  ).join('');
  
  // Update all select options while preserving current value
  container.querySelectorAll('.relationship-char1, .relationship-char2').forEach(select => {
    const currentValue = select.value;
    select.innerHTML = `<option value="">Select character</option>${characterOptions}`;
    
    // Restore previous value if it still exists in options
    if (currentValue && characters.some(char => char.name === currentValue)) {
      select.value = currentValue;
    }
  });
}

// Get characters from the form
export function getCharactersFromForm() {
  const characters = [];
  document.querySelectorAll('.character-entry').forEach(entry => {
    const name = entry.querySelector('.character-name').value.trim();
    if (name) {
      characters.push({
        name: name,
        description: entry.querySelector('.character-description').value.trim()
      });
    }
  });
  return characters;
}

// Show character error
export function showCharacterError(container) {
  const errorEl = document.createElement('div');
  errorEl.className = 'inline-error';
  errorEl.innerHTML = `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="10"></circle>
      <line x1="12" y1="8" x2="12" y2="12"></line>
      <line x1="12" y1="16" x2="12.01" y2="16"></line>
    </svg>
    <span>Failed to generate characters. Please try again.</span>
  `;
  
  const btnContainer = container.querySelector('.form-row');
  btnContainer.appendChild(errorEl);
  
  setTimeout(() => {
    errorEl.remove();
  }, 5000);
}