/**
 * ANIME LORDS - Form Handler
 * Manages member profile data persistence using localStorage
 * Supports clearing inputs, unticking checkboxes, and deselecting radio options
 */

const STORAGE_KEY = 'animelordsFormData';

/**
 * Save answers from the current page to localStorage
 * Correctly handles clearing text and unticking checkboxes/radios
 * @param {number} page - Current step number (1, 2, or 3)
 */
function saveAnswers(page) {
  const formData = loadAllAnswers();
  const form = document.getElementById('questionsForm');
  if (!form) return;

  // 1. Text, Email, Number, and Textarea inputs (clearing value updates storage)
  const textInputs = form.querySelectorAll('input[type="text"], input[type="email"], input[type="number"], textarea');
  textInputs.forEach(input => {
    formData[input.name] = input.value.trim();
  });

  // 2. Checkboxes - collect currently checked values per group
  const checkboxGroups = new Set();
  form.querySelectorAll('input[type="checkbox"]').forEach(cb => checkboxGroups.add(cb.name));
  checkboxGroups.forEach(name => {
    const checkedBoxes = Array.from(form.querySelectorAll(`input[type="checkbox"][name="${name}"]:checked`));
    formData[name] = checkedBoxes.map(cb => cb.value);
  });

  // 3. Radios - save selected value or empty if deselected
  const radioGroups = new Set();
  form.querySelectorAll('input[type="radio"]').forEach(r => radioGroups.add(r.name));
  radioGroups.forEach(name => {
    const checkedRadio = form.querySelector(`input[type="radio"][name="${name}"]:checked`);
    formData[name] = checkedRadio ? checkedRadio.value : '';
  });

  localStorage.setItem(STORAGE_KEY, JSON.stringify(formData));
}

/**
 * Load stored answers from localStorage
 * @returns {object} Form answers
 */
function loadAllAnswers() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return {};
  try {
    return JSON.parse(stored);
  } catch (e) {
    console.error('Failed to parse form data:', e);
    return {};
  }
}

/**
 * Load answers for the current page and attach deselect handlers to radios
 * @param {number} page - Current step number (1, 2, or 3)
 */
function loadAnswers(page) {
  const formData = loadAllAnswers();
  const form = document.getElementById('questionsForm');
  if (!form) return;

  // Populate text inputs & textareas
  const textInputs = form.querySelectorAll('input[type="text"], input[type="email"], input[type="number"], textarea');
  textInputs.forEach(input => {
    if (Object.prototype.hasOwnProperty.call(formData, input.name)) {
      input.value = formData[input.name] || '';
    }
  });

  // Populate checkboxes
  const checkboxes = form.querySelectorAll('input[type="checkbox"]');
  checkboxes.forEach(cb => {
    const saved = formData[cb.name];
    cb.checked = Array.isArray(saved) && saved.includes(cb.value);
  });

  // Populate and configure radio buttons (with untick / deselect capability)
  setupDeselectableRadios(page, formData);
}

/**
 * Configure radio buttons so clicking an already selected radio unchecks it
 * @param {number} page - Current page
 * @param {object} formData - Saved data
 */
function setupDeselectableRadios(page, formData) {
  const radios = document.querySelectorAll('input[type="radio"]');

  radios.forEach(radio => {
    const savedVal = formData[radio.name];
    if (savedVal && radio.value === savedVal) {
      radio.checked = true;
      radio.dataset.wasChecked = 'true';
    } else {
      radio.checked = false;
      radio.dataset.wasChecked = 'false';
    }

    // Add click handler for deselecting
    radio.addEventListener('click', function() {
      if (this.dataset.wasChecked === 'true') {
        // Deselect
        this.checked = false;
        this.dataset.wasChecked = 'false';
      } else {
        // Clear wasChecked on same-named radio siblings
        document.querySelectorAll(`input[type="radio"][name="${this.name}"]`).forEach(sibling => {
          sibling.dataset.wasChecked = 'false';
        });
        this.dataset.wasChecked = 'true';
      }
      saveAnswers(page);
    });
  });
}

/**
 * Clear stored answers
 */
function clearFormData() {
  localStorage.removeItem(STORAGE_KEY);
}

/**
 * Get all collected answers
 * @returns {object} Form data
 */
function getAllAnswers() {
  return loadAllAnswers();
}

/**
 * Format answers into clean plain text for email & dashboard display
 * @param {object} data - Form data
 * @returns {string} Plain text summary
 */
function formatAnswersSummary(data) {
  let summary = `ANIME LORDS - MEMBER PROFILE\n`;
  summary += `====================================\n\n`;

  summary += `[PERSONAL DETAILS]\n`;
  summary += `Name: ${data.name || 'Anonymous'}\n`;
  summary += `Contact (WhatsApp/Email): ${data.contactInfo || 'Not provided'}\n`;
  summary += `How they found us: ${data.howFound || 'Not specified'}\n`;
  summary += `Bio: ${data.bio || 'Not provided'}\n\n`;

  summary += `[ANIME BACKGROUND]\n`;
  summary += `Favorite Anime: ${data.favoriteAnime || 'Not specified'}\n`;
  summary += `Years Watching: ${data.yearsWatching || 'Not specified'}\n`;
  summary += `Favorite Genres: ${Array.isArray(data.genres) && data.genres.length ? data.genres.join(', ') : 'None selected'}\n`;
  summary += `Era Preference: ${data.classicVsNew || 'Not specified'}\n`;
  summary += `Favorite Studio: ${data.favoriteStudio || 'Not specified'}\n`;
  summary += `Watch Style: ${Array.isArray(data.watchStyle) && data.watchStyle.length ? data.watchStyle.join(', ') : 'Not specified'}\n`;
  summary += `Origin Story: ${data.originStory || 'Not provided'}\n\n`;

  summary += `[COMMUNITY & SHOWCASE]\n`;
  summary += `Participate in Events: ${data.participateEvents || 'Not specified'}\n`;
  summary += `Other Interests: ${Array.isArray(data.interests) && data.interests.length ? data.interests.join(', ') : 'None'}\n`;
  summary += `Consent to be Featured: ${data.featured || 'No'}\n`;
  summary += `Anime Hot Take: ${data.hotTake || 'None'}\n`;
  summary += `Final Thoughts: ${data.finalThoughts || 'None'}\n`;

  return summary;
}
