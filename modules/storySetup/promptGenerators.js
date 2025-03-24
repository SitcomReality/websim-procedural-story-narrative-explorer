/**
 * Story Setup Wizard - AI Prompt Generators
 * This module contains functions to generate example content for various
 * steps of the story setup wizard using AI prompts.
 */

import { showIntroError, showCharacterError, showLocationError, showEventError, showFinaleError } from './uiHelpers.js';
import { createCharacterEntry, createRelationshipEntry, setupRemoveHandlers, updateRelationshipSelects } from './characterHelpers.js';
import { createLocationEntry, setupLocationRemoveHandlers } from './locationHelpers.js';
import { createEventEntry, setupEventRemoveHandlers } from './historyHelpers.js';
import { getCharactersFromForm } from './characterHelpers.js';

// Generate example introduction
export async function generateExampleIntroduction(container, storyData){
    try {
        const generateBtn = container.querySelector('#generate-introduction');
        const loadingEl = container.querySelector('#introduction-loading');
        const introTextarea = container.querySelector('#story-introduction');

        generateBtn.disabled = true;
        loadingEl.classList.remove('hidden');
        
        const completion = await websim.chat.completions.create({
          messages: [
            {
              role: "system",
              content: "You are a creative writer who generates compelling story introductions. Create an engaging opening paragraph for a story."
            },
            {
              role: "user",
              content: `Generate an introduction for a ${storyData.customGenre || (Array.isArray(storyData.genre) ? storyData.genre.join(', ') : storyData.genre)} story set in a ${storyData.customSetting || (Array.isArray(storyData.setting) ? storyData.setting.join(', ') : storyData.setting)} world with a ${storyData.customMood || (Array.isArray(storyData.mood) ? storyData.mood.join(', ') : storyData.mood)} mood.
              
              Make it 2-3 paragraphs long, compelling, and evocative. This will be the opening of a story titled "${storyData.title}".`
            }
          ]
        });
        
        introTextarea.value = completion.content;
        storyData.introduction = completion.content;
        
      } catch (error) {
        console.error("Error generating introduction:", error);
        showIntroError(container);
      } finally {
        generateBtn.disabled = false;
        loadingEl.classList.add('hidden');
      }
}

// Generate example characters and relationships
export async function generateExampleCharacters(container, storyData) {
    try {
        const generateBtn = container.querySelector('#generate-characters');
        const loadingEl = container.querySelector('#characters-loading');
        generateBtn.disabled = true;
        loadingEl.classList.remove('hidden');
        
        const completion = await websim.chat.completions.create({
          messages: [
            {
              role: "system",
              content: `Generate appropriate characters and relationships for a story.
              Respond directly with JSON, following this JSON schema, and no other text.
              {
                "characters": [
                  {"name": string, "description": string},
                  {"name": string, "description": string},
                  {"name": string, "description": string}
                ],
                "relationships": [
                  {"character1": string, "character2": string, "relationship": string, "description": string},
                  {"character1": string, "character2": string, "relationship": string, "description": string}
                ]
              }`
            },
            {
              role: "user",
              content: `Generate 3-4 well-developed characters and 2-3 relationships between them for a ${storyData.customGenre || (Array.isArray(storyData.genre) ? storyData.genre.join(', ') : storyData.genre)} story set in a ${storyData.customSetting || (Array.isArray(storyData.setting) ? storyData.setting.join(', ') : storyData.setting)} world with a ${storyData.customMood || (Array.isArray(storyData.mood) ? storyData.mood.join(', ') : storyData.mood)} mood.
              
              The story is titled "${storyData.title}".
              
              ${storyData.introduction ? `Story introduction: ${storyData.introduction}` : ""}
              
              Make the characters diverse and interesting, with clear motivations. Ensure relationships are meaningful and have depth.`
            }
          ],
          json: true
        });
        
        try {
          const result = JSON.parse(completion.content);
          
          if (result.characters && Array.isArray(result.characters)) {
            const charactersContainer = container.querySelector('#characters-container');
            charactersContainer.innerHTML = '';
            
            result.characters.forEach((character, index) => {
              charactersContainer.insertAdjacentHTML('beforeend', createCharacterEntry(character, index));
            });
            
            // Enable relationship button if we have characters
            if (result.characters.length >= 2) {
              container.querySelector('#add-relationship').disabled = false;
            }
            
            if (result.relationships && Array.isArray(result.relationships)) {
              const relationshipsContainer = container.querySelector('#relationships-container');
              relationshipsContainer.innerHTML = '';
              
              result.relationships.forEach((relationship, index) => {
                relationshipsContainer.insertAdjacentHTML('beforeend', 
                  createRelationshipEntry(relationship, index, result.characters)
                );
              });
            }
            
            // Setup remove handlers and update relationship selects
            setupRemoveHandlers(container);
            updateRelationshipSelects(container);
          }
        } catch (parseError) {
          console.error("Failed to parse characters JSON:", parseError);
          showCharacterError(container);
        }
        
      } catch (error) {
        console.error("Error generating characters:", error);
        showCharacterError(container);
      } finally {
        generateBtn.disabled = false;
        loadingEl.classList.add('hidden');
      }
}

// Generate example locations
export async function generateExampleLocations(container, storyData) {
    try {
        const generateBtn = container.querySelector('#generate-locations');
        const loadingEl = container.querySelector('#locations-loading');
        generateBtn.disabled = true;
        loadingEl.classList.remove('hidden');
        
        const completion = await websim.chat.completions.create({
          messages: [
            {
              role: "system",
              content: `Generate appropriate locations for a story.
              Respond directly with JSON, following this JSON schema, and no other text.
              {
                "locations": [
                  {"name": string, "description": string},
                  {"name": string, "description": string},
                  {"name": string, "description": string}
                ]
              }`
            },
            {
              role: "user",
              content: `Generate 3-4 interesting locations for a ${storyData.customGenre || (Array.isArray(storyData.genre) ? storyData.genre.join(', ') : storyData.genre)} story set in a ${storyData.customSetting || (Array.isArray(storyData.setting) ? storyData.setting.join(', ') : storyData.setting)} world with a ${storyData.customMood || (Array.isArray(storyData.mood) ? storyData.mood.join(', ') : storyData.mood)} mood.
              
              The story is titled "${storyData.title}".
              
              ${storyData.introduction ? `Story introduction: ${storyData.introduction}` : ""}
              
              ${storyData.characters.length > 0 ? 
                `Characters in the story: ${storyData.characters.map(c => c.name).join(', ')}` : ""}
              
              Make the locations atmospheric and appropriate for the story's setting.`
            }
          ],
          json: true
        });
        
        try {
          const result = JSON.parse(completion.content);
          
          if (result.locations && Array.isArray(result.locations)) {
            const locationsContainer = container.querySelector('#locations-container');
            locationsContainer.innerHTML = '';
            
            result.locations.forEach((location, index) => {
              locationsContainer.insertAdjacentHTML('beforeend', createLocationEntry(location, index));
            });
            
            // Setup remove handlers
            setupLocationRemoveHandlers(container);
          }
        } catch (parseError) {
          console.error("Failed to parse locations JSON:", parseError);
          showLocationError(container);
        }
        
      } catch (error) {
        console.error("Error generating locations:", error);
        showLocationError(container);
      } finally {
        generateBtn.disabled = false;
        loadingEl.classList.add('hidden');
      }
}

// Generate example events
export async function generateExampleEvents(container, storyData) {
    try {
        const generateBtn = container.querySelector('#generate-events');
        const loadingEl = container.querySelector('#events-loading');
        generateBtn.disabled = true;
        loadingEl.classList.remove('hidden');
        
        const completion = await websim.chat.completions.create({
          messages: [
            {
              role: "system",
              content: `Generate appropriate past events for a story.
              Respond directly with JSON, following this JSON schema, and no other text.
              {
                "events": [
                  {"name": string, "description": string},
                  {"name": string, "description": string},
                  {"name": string, "description": string}
                ]
              }`
            },
            {
              role: "user",
              content: `Generate 3-4 significant past events for a ${storyData.customGenre || (Array.isArray(storyData.genre) ? storyData.genre.join(', ') : storyData.genre)} story set in a ${storyData.customSetting || (Array.isArray(storyData.setting) ? storyData.setting.join(', ') : storyData.setting)} world with a ${storyData.customMood || (Array.isArray(storyData.mood) ? storyData.mood.join(', ') : storyData.mood)} mood.
              
              The story is titled "${storyData.title}".
              
              ${storyData.introduction ? `Story introduction: ${storyData.introduction}` : ""}
              
              ${storyData.characters.length > 0 ? 
                `Characters in the story: ${storyData.characters.map(c => c.name).join(', ')}` : ""}
                
              ${storyData.locations.length > 0 ? 
                `Locations in the story: ${storyData.locations.map(l => l.name).join(', ')}` : ""}
              
              These events should have occurred before the story begins and provide important backstory.`
            }
          ],
          json: true
        });
        
        try {
          const result = JSON.parse(completion.content);
          
          if (result.events && Array.isArray(result.events)) {
            const eventsContainer = container.querySelector('#events-container');
            eventsContainer.innerHTML = '';
            
            result.events.forEach((event, index) => {
              eventsContainer.insertAdjacentHTML('beforeend', createEventEntry(event, index));
            });
            
            // Setup remove handlers
            setupEventRemoveHandlers(container);
          }
        } catch (parseError) {
          console.error("Failed to parse events JSON:", parseError);
          showEventError(container);
        }
        
      } catch (error) {
        console.error("Error generating events:", error);
        showEventError(container);
      } finally {
        generateBtn.disabled = false;
        loadingEl.classList.add('hidden');
      }
}

// Generate example finale
export async function generateExampleFinale(container, storyData) {
    try {
        const generateBtn = container.querySelector('#generate-finale');
        const loadingEl = container.querySelector('#finale-loading');
        generateBtn.disabled = true;
        loadingEl.classList.remove('hidden');
        
        const completion = await websim.chat.completions.create({
          messages: [
            {
              role: "system",
              content: `Generate an appropriate finale for a story.
              Respond directly with JSON, following this JSON schema, and no other text.
              {
                "event": string,
                "description": string,
                "characters": [string],
                "location": string
              }`
            },
            {
              role: "user",
              content: `Generate a compelling finale for a ${storyData.customGenre || (Array.isArray(storyData.genre) ? storyData.genre.join(', ') : storyData.genre)} story set in a ${storyData.customSetting || (Array.isArray(storyData.setting) ? storyData.setting.join(', ') : storyData.setting)} world with a ${storyData.customMood || (Array.isArray(storyData.mood) ? storyData.mood.join(', ') : storyData.mood)} mood.
              
              The story is titled "${storyData.title}".
              
              ${storyData.introduction ? `Story introduction: ${storyData.introduction}` : ""}
              
              ${storyData.characters.length > 0 ? 
                `Characters in the story: ${storyData.characters.map(c => c.name).join(', ')}` : ""}
                
              ${storyData.locations.length > 0 ? 
                `Locations in the story: ${storyData.locations.map(l => l.name).join(', ')}` : ""}
                
              ${storyData.pastEvents.length > 0 ? 
                `Past events: ${storyData.pastEvents.map(e => e.name).join(', ')}` : ""}
              
              The finale should provide a satisfying conclusion to the narrative.`
            }
          ],
          json: true
        });
        
        try {
          const result = JSON.parse(completion.content);
          
          if (result) {
            document.getElementById('finale-event').value = result.event || '';
            document.getElementById('finale-description').value = result.description || '';
            
            if (result.characters && Array.isArray(result.characters)) {
              document.getElementById('finale-characters').value = result.characters.join(', ');
            }
            
            document.getElementById('finale-location').value = result.location || '';
          }
        } catch (parseError) {
          console.error("Failed to parse finale JSON:", parseError);
          showFinaleError(container);
        }
        
      } catch (error) {
        console.error("Error generating finale:", error);
        showFinaleError(container);
      } finally {
        generateBtn.disabled = false;
        loadingEl.classList.add('hidden');
      }
}
