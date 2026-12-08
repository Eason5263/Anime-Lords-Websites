/**
 * ANIME LORDS - Submission Handler
 * Submits member profile via EmailJS and Netlify Forms
 * Success is displayed ONLY if EmailJS or Netlify Form succeeds
 * Failed submissions display an error state with a working "Try Again" button and preserve localStorage
 * Redirects to questions-1.html if opened without saved answers
 */

// ============================================
// EmailJS Configuration
// ============================================
const EMAILJS_SERVICE_ID = 'service_4yusbte';
const EMAILJS_TEMPLATE_ID = 'template_h8lamvg';
const EMAILJS_PUBLIC_KEY = 'kVAn-eVzwx3vDBEuG';
const ADMIN_EMAIL = 'easonjenichia@gmail.com';

// Submission state flag in sessionStorage
const SUBMITTED_KEY = 'animelords_profile_already_submitted';

// ============================================
// Initialization on Page Load
// ============================================
document.addEventListener('DOMContentLoaded', function() {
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
 * - Shows success if already submitted in this session (double-submission protection)
 * - Redirects to questions-1.html if no answers or no name exist
 * - Otherwise initiates submission
 */
async function handleSubmissionLifecycle() {
  const alreadySubmitted = sessionStorage.getItem(SUBMITTED_KEY) === 'true';
  if (alreadySubmitted) {
    showSuccessState(true);
    return;
  }

  const data = getAllAnswers();
  // If thankyou.html is opened with no saved answers (or no name), redirect to questions-1.html
  if (!data || !data.name || !data.name.trim()) {
    window.location.replace('questions-1.html');
    return;
  }

  // Valid answers exist: initiate submission
  await initiateSubmission();
}

/**
 * Submits form data to EmailJS and Netlify Forms
 * Success requires at least one service to succeed
 */
async function initiateSubmission() {
  const data = getAllAnswers();
  if (!data || !data.name || !data.name.trim()) {
    window.location.replace('questions-1.html');
    return;
  }

  resetToLoadingState();
  updateStepStatus('step1', true); // Processing profile complete

  let emailSuccess = false;
  let netlifySuccess = false;
  let lastError = null;

  // Run both submissions in parallel
  const [emailResult, netlifyResult] = await Promise.allSettled([
    sendEmailNotification(data),
    submitToNetlifyForms(data)
  ]);

  if (emailResult.status === 'fulfilled' && emailResult.value === true) {
    emailSuccess = true;
  } else if (emailResult.status === 'rejected') {
    lastError = emailResult.reason;
    console.warn('EmailJS delivery failed:', emailResult.reason);
  }

  if (netlifyResult.status === 'fulfilled' && netlifyResult.value === true) {
    netlifySuccess = true;
  } else if (netlifyResult.status === 'rejected') {
    if (!lastError) lastError = netlifyResult.reason;
    console.warn('Netlify form delivery failed:', netlifyResult.reason);
  }

  // Show success ONLY if at least one of EmailJS or Netlify Form succeeded
  if (emailSuccess || netlifySuccess) {
    updateStepStatus('step2', true); // Sharing with Council complete
    sessionStorage.setItem(SUBMITTED_KEY, 'true');
    showSuccessState(false);
    // Clear stored answers ONLY after a confirmed success
    clearFormData();
  } else {
    // If both fail: show error state, keep answers in localStorage
    const msg = (lastError && lastError.message) 
      ? lastError.message 
      : 'Both delivery channels could not be reached. Please check your internet connection.';
    showErrorState(msg);
  }
}

/**
 * Send profile notification via EmailJS
 * @returns {Promise<boolean>} Whether sending succeeded
 */
async function sendEmailNotification(data) {
  if (typeof emailjs === 'undefined') {
    throw new Error('EmailJS library not loaded');
  }

  const dateStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const summary = formatAnswersSummary(data);

  const templateParams = {
    to_email: ADMIN_EMAIL,
    from_name: data.name || 'New Member',
    contact_info: data.contactInfo || 'Not provided',
    submission_date: dateStr,
    message: summary,
    favorite_anime: data.favoriteAnime || '',
    featured_consent: data.featured || 'No'
  };

  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(() => reject(new Error('Email service request timed out')), 9000);
  });

  const sendPromise = emailjs.send(
    EMAILJS_SERVICE_ID,
    EMAILJS_TEMPLATE_ID,
    templateParams
  );

  const res = await Promise.race([sendPromise, timeoutPromise]);
  return Boolean(res && (res.status === 200 || res.text === 'OK'));
}

/**
 * Submit to Netlify Forms
 * @returns {Promise<boolean>} Whether form submission succeeded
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

  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(() => reject(new Error('Netlify form request timed out')), 9000);
  });

  const fetchPromise = fetch('/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formPayload.toString()
  });

  const res = await Promise.race([fetchPromise, timeoutPromise]);
  return Boolean(res && res.ok);
}

/**
 * Update visual step status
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
  } else {
    stepElement.classList.remove('completed');
    stepElement.classList.add('pending');
    const checkmark = stepElement.querySelector('.status-check');
    if (checkmark) {
      checkmark.innerHTML = '●';
      checkmark.classList.add('pending');
    }
  }
}

/**
 * Reset UI to loading state (for Try Again)
 */
function resetToLoadingState() {
  const loadingSection = document.getElementById('loadingSection');
  const successSection = document.getElementById('successSection');
  const errorSection = document.getElementById('errorSection');

  if (loadingSection) loadingSection.style.display = 'block';
  if (successSection) successSection.style.display = 'none';
  if (errorSection) errorSection.style.display = 'none';

  updateStepStatus('step1', false);
  updateStepStatus('step2', false);
}

/**
 * Show success state and navigation buttons
 */
function showSuccessState(wasAlreadyDone) {
  const loadingSection = document.getElementById('loadingSection');
  const successSection = document.getElementById('successSection');
  const errorSection = document.getElementById('errorSection');

  if (loadingSection) loadingSection.style.display = 'none';
  if (errorSection) errorSection.style.display = 'none';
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
 * Show error state with working Try Again button
 */
function showErrorState(errorMessage) {
  const loadingSection = document.getElementById('loadingSection');
  const successSection = document.getElementById('successSection');
  const errorSection = document.getElementById('errorSection');

  if (loadingSection) loadingSection.style.display = 'none';
  if (successSection) successSection.style.display = 'none';
  if (errorSection) {
    errorSection.style.display = 'block';
    const messageEl = document.getElementById('errorMessageText');
    if (messageEl) {
      messageEl.textContent = errorMessage;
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
async function goToWhatsApp() {
  try {
    const response = await fetch('content.json');
    if (!response.ok) {
      window.location.href = 'index.html';
      return;
    }
    const data = await response.json();
    if (data && typeof data.whatsappInviteUrl === 'string' && data.whatsappInviteUrl.trim()) {
      window.location.href = data.whatsappInviteUrl.trim();
      return;
    }
  } catch (error) {
    console.warn('Could not load content.json for WhatsApp invite URL:', error);
  }
  window.location.href = 'index.html';
}
