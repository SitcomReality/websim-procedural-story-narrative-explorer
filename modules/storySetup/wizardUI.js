/**
 * Story Setup Wizard UI Module
 * Handles the core UI and navigation of the wizard.
 */
import { steps } from './wizardConfig.js'; // Import step configuration
import { storyData } from './wizardData.js';
import { showLoadingState } from './uiHelpers.js';
import { showErrorState } from './uiHelpers.js';

import { finalizeStoryCreation } from './wizardFinalization.js';
import { loadTemplateStory } from './wizardData.js';

import { CONFIG } from "../../config.js";
// Maintain current step outside init function
let currentStep = 0;

export function initStorySetupWizard(container, onComplete, onCancel, templateStoryId = null) {
    
    if (templateStoryId) {
        loadTemplateStory(templateStoryId, container, storyData);
      }


  // Build the wizard container
  container.innerHTML = `
    <div class="setup-wizard">
      <h2>Create Your Story</h2>
      <p class="wizard-description">Define the details of your story world or leave elements blank for the AI to fill in.</p>
      
      <div class="wizard-progress">
        ${steps.map((step, index) => `
          <div class="progress-step" data-step="${index}">
            <div class="step-indicator">${index + 1}</div>
            <div class="step-details">
              <div class="step-title">${step.title}</div>
              <div class="step-description">${step.description}</div>
            </div>
          </div>
        `).join('')}
      </div>
      
      <div class="wizard-content"></div>
      
      <div class="wizard-controls">
        <button id="prev-step" class="wizard-btn secondary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
          Previous
        </button>
        <button id="next-step" class="wizard-btn primary">
          Next
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M5 12h14M12 5l7 7-7 7"/>
          </svg>
        </button>
      </div>
    </div>
  `;

  const wizardContent = container.querySelector('.wizard-content');
  const prevButton = container.querySelector('#prev-step');
  const nextButton = container.querySelector('#next-step');

  // Navigate between steps
  function navigateToStep(stepIndex) {
        if (stepIndex < 0 || stepIndex >= steps.length) return;

        // Save current step data before moving (using imported functions)
      if (currentStep === 0) storyData.saveBasicsData(document);
      else if (currentStep === 1) storyData.saveIntroductionData(document);
      else if (currentStep === 2) storyData.saveCharactersData(document);
      else if (currentStep === 3) storyData.saveLocationsData(document);
      else if (currentStep === 4) storyData.saveHistoryData(document);
      else if (currentStep === 5) storyData.saveFinaleData(document);

        currentStep = stepIndex;

        // Update progress indicators
        container.querySelectorAll('.progress-step').forEach((step, index) => {
        if (index < currentStep) {
            step.classList.add('completed');
            step.classList.remove('active');
        } else if (index === currentStep) {
            step.classList.add('active');
            step.classList.remove('completed');
        } else {
            step.classList.remove('active', 'completed');
        }
        });

        // Update button states
        prevButton.style.visibility = currentStep === 0 ? 'hidden' : 'visible';

        if (currentStep === steps.length - 1) {
        nextButton.innerHTML = `
            Begin Story
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M5 12h14M12 5l7 7-7 7"/>
            </svg>
        `;
        } else {
        nextButton.innerHTML = `
            Next
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M5 12h14M12 5l7 7-7 7"/>
            </svg>
        `;
        }
    
    import('./stepsContent.js').then(module => {
      const stepContentFunctions = {
        createBasicsStep: module.createBasicsStep,
        createIntroductionStep: module.createIntroductionStep,
        createCharactersStep: module.createCharactersStep,
        createLocationsStep: module.createLocationsStep,
        createHistoryStep: module.createHistoryStep,
        createFinaleStep: module.createFinaleStep,
        createReviewStep: module.createReviewStep,
      };

      // Render the step content
      wizardContent.innerHTML = '';
      const stepFunctionName = steps[currentStep].content;
      const stepFunction = stepContentFunctions[stepFunctionName];
      
      if (stepFunction) {
        stepFunction(wizardContent, storyData);
      } else {
        console.error(`Step content function '${stepFunctionName}' not found.`);
      }
    }).catch(error => {
        console.error("Error importing stepsContent.js:", error)
    });

        // Make steps clickable
        setupStepNavigation();
  }
    
  function setupStepNavigation() {
    container.querySelectorAll('.progress-step').forEach((step, index) => {
      step.addEventListener('click', () => {
        if (index <= currentStep || step.classList.contains('completed')) {
          navigateToStep(index);
        }
      });
    });
  }

  // Button click handlers
  prevButton.addEventListener('click', () => {
    if (currentStep > 0) navigateToStep(currentStep - 1);
  });
  
    nextButton.addEventListener('click', () => {
    if (currentStep < steps.length - 1) {
        navigateToStep(currentStep + 1);
    } else {
        // Complete the wizard and create the story
      finalizeStoryCreation(container, onComplete, storyData);    }
    });

  // Start at first step
  navigateToStep(0);

  // Add a cancel button to the wizard controls
  const wizardControls = container.querySelector('.wizard-controls');
  const cancelButton = document.createElement('button');
  cancelButton.id = 'cancel-wizard';
  cancelButton.className = 'wizard-btn secondary';
  cancelButton.innerHTML = `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <line x1="18" y1="6" x2="6" y2="18"></line>
      <line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
    Cancel
  `;
  
  // Insert cancel button at the beginning
  wizardControls.insertBefore(cancelButton, wizardControls.firstChild);
  
  // Handle cancel button click
  cancelButton.addEventListener('click', () => {
    if (confirm('Cancel story creation? All progress will be lost.')) {
      if (onCancel) onCancel();
    }
  });
}