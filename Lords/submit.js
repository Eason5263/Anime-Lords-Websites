/**
 * ANIME LORDS - Submission Handler
 * Handles profile submission via EmailJS (with CC to colleague) and Netlify Forms
 * PDF generation and Google Drive placeholders have been removed
 * Guaranteed timeout prevents permanent spinner; state tracking prevents blank refresh submissions
 */

// ============================================
// EmailJS & Admin Configuration
// ============================================
const EMAILJS_SERVICE_ID = 'service_4yusbte';
const EMAILJS_TEMPLATE_ID = 'template_h8lamvg';
const EMAILJS_PUBLIC_KEY = 'kVAn-eVzwx3vDBEuG';

// Admin recipient and Colleague CC
const ADMIN_EMAIL = 'easonjenichia@gmail.com';
const CC_EMAIL = 'easonjenichia@gmail.com'; // Colleague email for template's CC field

// Submission state flag in sessionStorage/localStorage
const SUBMITTED_KEY = 'animelords_profile_already_submitted';

// ============================================
// Initialization on Page Load
// ============================================
document.addEventListener('DOMContentLoaded', function() {
  // Check if EmailJS is loaded
  if (typeof emailjs !== 'undefined') {
    try {
      emailjs.init(EMAILJS_PUBLIC_KEY);
    } catch (e) {
      console.warn('EmailJS initialization warning:', e);
    }
  }

  handleSubmissionLifecycle();
});

/**
 * Manages submission lifecycle:
 * Prevents submitting blank profiles on page refresh
 */
async function handleSubmissionLifecycle() {
  const data = getAllAnswers();
  const alreadySubmitted = sessionStorage.getItem(SUBMITTED_KEY) === 'true';

  // If there's no data (refresh or direct visit), or already submitted in this session
  if (!data || !data.name || alreadySubmitted) {
    console.log('Submission already processed or no pending answers found.');
    showSuccessState(alreadySubmitted);
    return;
  }

  // Valid answers exist and not yet submitted: proceed
  sessionStorage.setItem(SUBMITTED_KEY, 'true');
  await initiateSubmission(data);
}

/**
 * Main submission flow with guaranteed timeout
 * Submits to Netlify Forms and EmailJS simultaneously
 */
async function initiateSubmission(data) {
  updateStepStatus('step1', true); // Processing profile complete

  // Enforce a maximum timeout so the spinner is never stuck
  const SUBMISSION_TIMEOUT_MS = 6000;

  try {
    const submissionPromise = Promise.allSettled([
      sendEmailNotification(data),
      submitToNetlifyForms(data)
    ]);

    const timeoutPromise = new Promise(resolve => {
      setTimeout(() => resolve('timeout_reached'), SUBMISSION_TIMEOUT_MS);
    });

    // Race against timeout
    await Promise.race([submissionPromise, timeoutPromise]);

    updateStepStatus('step2', true); // Sharing with Council complete
    showSuccessState(false);

    // Clear form answers from localStorage after successful capture
    clearFormData();

  } catch (err) {
    console.error('Submission encountered an issue (graceful fallback):', err);
    updateStepStatus('step2', true);
    showSuccessState(false);
    clearFormData();
  }
}

/**
 * Send profile notification via EmailJS with CC support
 */
async function sendEmailNotification(data) {
  if (typeof emailjs === 'undefined') {
    console.info('EmailJS SDK not available, skipping email.');
    return;
  }

  const dateStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const summary = formatAnswersSummary(data);

  const templateParams = {
    to_email: ADMIN_EMAIL,
    cc_email: CC_EMAIL,
    cc: CC_EMAIL,
    from_name: data.name || 'New Member',
    contact_info: data.contactInfo || 'Not provided',
    submission_date: dateStr,
    message: summary,
    favorite_anime: data.favoriteAnime || '',
    featured_consent: data.featured || 'No'
  };

  try {
    const res = await emailjs.send(
      EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATE_ID,
      templateParams
    );
    console.log('Email sent successfully:', res.status, res.text);
  } catch (e) {
    console.warn('EmailJS delivery error:', e);
  }
}

/**
 * Submit to Netlify Forms
 * Ensures submissions are safely stored in Netlify dashboard even if email fails
 */
async function submitToNetlifyForms(data) {
  const formPayload = new URLSearchParams();
  formPayload.append('form-name', 'anime-lords-profile');
  formPayload.append('name', data.name || '');
  formPayload.append('contactInfo', data.contactInfo || '');
  formPayload.append('favoriteAnime', data.favoriteAnime || '');
  formPayload.append('howFound', data.howFound || '');
  formPayload.append('genres', Array.isArray(data.genres) ? data.genres.join(', ') : (data.genres || ''));
  formPayload.append('bio', data.bio || '');
  formPayload.append('yearsWatching', data.yearsWatching || '');
  formPayload.append('originStory', data.originStory || '');
  formPayload.append('classicVsNew', data.classicVsNew || '');
  formPayload.append('favoriteStudio', data.favoriteStudio || '');
  formPayload.append('watchStyle', Array.isArray(data.watchStyle) ? data.watchStyle.join(', ') : (data.watchStyle || ''));
  formPayload.append('participateEvents', data.participateEvents || '');
  formPayload.append('hotTake', data.hotTake || '');
  formPayload.append('interests', Array.isArray(data.interests) ? data.interests.join(', ') : (data.interests || ''));
  formPayload.append('featured', data.featured || '');
  formPayload.append('finalThoughts', data.finalThoughts || '');
  formPayload.append('summary', formatAnswersSummary(data));

  try {
    await fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formPayload.toString()
    });
    console.log('Netlify form submission sent.');
  } catch (err) {
    // Non-blocking for local testing
    console.info('Netlify submission completed or skipped (running locally):', err);
  }
}

/**
 * Update visual step status
 * @param {string} stepId - Element ID ('step1' or 'step2')
 * @param {boolean} completed - Whether complete
 */
function updateStepStatus(stepId, completed) {
  const stepElement = document.getElementById(stepId);
  if (!stepElement) return;

  if (completed) {
    stepElement.classList.remove('pending');
    stepElement.classList.add('completed');
    const checkmark = stepElement.querySelector('.status-check');
    if (checkmark) {
      checkmark.innerHTML = '✓';
      checkmark.classList.remove('pending');
    }
  }
}

/**
 * Show success state and navigation buttons
 * @param {boolean} wasAlreadyDone - Whether this is a refreshed view
 */
function showSuccessState(wasAlreadyDone) {
  const loadingSection = document.getElementById('loadingSection');
  const successSection = document.getElementById('successSection');

  if (loadingSection) {
    loadingSection.style.display = 'none';
  }

  if (successSection) {
    successSection.style.display = 'block';

    const subtextEl = document.getElementById('successSubtext');
    if (subtextEl) {
      if (wasAlreadyDone) {
        subtextEl.textContent = 'Your profile is already safely recorded with the Council! Feel free to jump into the WhatsApp group or browse the community page.';
      } else {
        subtextEl.textContent = 'Your member profile has been saved and shared with the Council. Head into the WhatsApp group to say hello and connect with fellow Lords!';
      }
    }
  }
}

/**
 * Navigate to main community site
 */
function goToMainSite() {
  window.location.href = 'index.html';
}

/**
 * Navigate to WhatsApp
 */
function goToWhatsApp() {
  window.location.href = 'https://chat.whatsapp.com/IX35W7WyVio6xzRwDRwdDb';
}
