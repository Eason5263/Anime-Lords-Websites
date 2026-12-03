/**
 * ANIME LORDS - Community Site Logic
 * Dynamically loads content from content.json (announcements, rules, council, events, member count, currently watching)
 * Handles mobile sidebar navigation and smooth scrolling
 */

// Currently Watching rotation timing (in milliseconds)
const WATCHING_DISPLAY_INTERVAL_MS = 4500;
const WATCHING_TRANSITION_DURATION_MS = 700;
const WATCHING_FALLBACK_TEXT = 'Community picks announced in WhatsApp';

// Mobile Navigation
function toggleNav() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('navOverlay');
  if (sidebar && overlay) {
    sidebar.classList.toggle('active');
    overlay.classList.toggle('active');
  }
}

function closeNav() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('navOverlay');
  if (sidebar) sidebar.classList.remove('active');
  if (overlay) overlay.classList.remove('active');
}

// Close nav when clicking outside
document.addEventListener('click', function(e) {
  const sidebar = document.getElementById('sidebar');
  const hamburger = document.getElementById('hamburgerBtn');
  if (sidebar && !sidebar.contains(e.target) && hamburger && !hamburger.contains(e.target)) {
    if (sidebar.classList.contains('active')) {
      closeNav();
    }
  }
});

// Currently Watching controller state
const watchingController = {
  items: [],
  rotationTimer: null,
  cleanupTimer: null,
  touchResetTimer: null,
  currentIndex: 0,
  isPaused: false,
  isTransitioning: false,
  isTouchInteraction: false,
  cleanupInteractions: null,
  mediaQuery: typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null,
  mediaListenerAttached: false
};

function normalizeWatchingList(rawValue) {
  if (Array.isArray(rawValue)) {
    return rawValue
      .map(item => (typeof item === 'string' ? item.trim() : ''))
      .filter(Boolean);
  }
  if (typeof rawValue === 'string' && rawValue.trim()) {
    return [rawValue.trim()];
  }
  return [];
}

function teardownWatchingPlayback() {
  if (watchingController.rotationTimer) {
    clearTimeout(watchingController.rotationTimer);
    watchingController.rotationTimer = null;
  }
  if (watchingController.cleanupTimer) {
    clearTimeout(watchingController.cleanupTimer);
    watchingController.cleanupTimer = null;
  }
  if (watchingController.touchResetTimer) {
    clearTimeout(watchingController.touchResetTimer);
    watchingController.touchResetTimer = null;
  }
  if (typeof watchingController.cleanupInteractions === 'function') {
    watchingController.cleanupInteractions();
    watchingController.cleanupInteractions = null;
  }
  watchingController.isPaused = false;
  watchingController.isTransitioning = false;
  watchingController.isTouchInteraction = false;
  watchingController.currentIndex = 0;
}

function renderCurrentlyWatching(rawValue) {
  const watchingEl = document.getElementById('currentlyWatching');
  if (!watchingEl) return;

  teardownWatchingPlayback();
  const items = normalizeWatchingList(rawValue);
  watchingController.items = items;

  if (watchingController.mediaQuery && !watchingController.mediaListenerAttached) {
    const onMotionChange = () => renderCurrentlyWatching(watchingController.items);
    if (typeof watchingController.mediaQuery.addEventListener === 'function') {
      watchingController.mediaQuery.addEventListener('change', onMotionChange);
    } else if (typeof watchingController.mediaQuery.addListener === 'function') {
      watchingController.mediaQuery.addListener(onMotionChange);
    }
    watchingController.mediaListenerAttached = true;
  }

  // Empty list or load failure: show friendly fallback with no animation
  if (items.length === 0) {
    watchingEl.classList.remove('watching-badge--static');
    watchingEl.innerHTML = `
      <span class="watching-label">Currently Watching:</span>
      <span class="watching-viewport">
        <span class="watching-title" id="watchingTitle">${escapeHtml(WATCHING_FALLBACK_TEXT)}</span>
      </span>
    `;
    return;
  }

  // Single item: show with no animation
  if (items.length === 1) {
    watchingEl.classList.remove('watching-badge--static');
    watchingEl.innerHTML = `
      <span class="watching-label">Currently Watching:</span>
      <span class="watching-viewport">
        <span class="watching-title" id="watchingTitle">${escapeHtml(items[0])}</span>
      </span>
    `;
    return;
  }

  // Reduced motion: show static list with no animation
  const prefersReducedMotion = Boolean(
    watchingController.mediaQuery && watchingController.mediaQuery.matches
  );
  if (prefersReducedMotion) {
    watchingEl.classList.add('watching-badge--static');
    watchingEl.innerHTML = `
      <span class="watching-label">Currently Watching:</span>
      <ul class="watching-static-list">
        ${items.map(title => `<li>${escapeHtml(title)}</li>`).join('')}
      </ul>
    `;
    return;
  }

  // Multiple items with standard motion: rotate one at a time, keep full list for screen readers
  watchingEl.classList.remove('watching-badge--static');
  watchingEl.style.setProperty('--watching-transition-duration', `${WATCHING_TRANSITION_DURATION_MS}ms`);

  watchingEl.innerHTML = `
    <span class="watching-label">Currently Watching:</span>
    <span class="watching-viewport" aria-hidden="true">
      <span class="watching-title">${escapeHtml(items[0])}</span>
    </span>
    <ul class="sr-only">
      ${items.map(title => `<li>${escapeHtml(title)}</li>`).join('')}
    </ul>
  `;

  const viewport = watchingEl.querySelector('.watching-viewport');
  if (!viewport) return;

  function scheduleNext() {
    if (watchingController.rotationTimer) {
      clearTimeout(watchingController.rotationTimer);
      watchingController.rotationTimer = null;
    }
    if (watchingController.isPaused || watchingController.isTransitioning || document.hidden) {
      return;
    }
    watchingController.rotationTimer = setTimeout(advanceTitle, WATCHING_DISPLAY_INTERVAL_MS);
  }

  function advanceTitle() {
    if (watchingController.isPaused || watchingController.isTransitioning || items.length <= 1) {
      return;
    }

    const currentEl = viewport.querySelector('.watching-title:not(.is-leaving)');
    if (!currentEl) return;

    const nextIndex = (watchingController.currentIndex + 1) % items.length;
    const incomingEl = document.createElement('span');
    incomingEl.className = 'watching-title is-entering';
    incomingEl.textContent = items[nextIndex];

    watchingController.isTransitioning = true;
    viewport.appendChild(incomingEl);

    // Force reflow so the entering state is committed before transitioning
    void incomingEl.offsetWidth;

    currentEl.classList.add('is-leaving');
    incomingEl.classList.remove('is-entering');
    watchingController.currentIndex = nextIndex;

    watchingController.cleanupTimer = setTimeout(() => {
      viewport.querySelectorAll('.watching-title.is-leaving').forEach(el => el.remove());
      watchingController.isTransitioning = false;
      watchingController.cleanupTimer = null;
      scheduleNext();
    }, WATCHING_TRANSITION_DURATION_MS);
  }

  function pauseRotation() {
    watchingController.isPaused = true;
    if (watchingController.rotationTimer) {
      clearTimeout(watchingController.rotationTimer);
      watchingController.rotationTimer = null;
    }
  }

  function resumeRotation() {
    watchingController.isPaused = false;
    scheduleNext();
  }

  const onMouseEnter = () => {
    if (!watchingController.isTouchInteraction) {
      pauseRotation();
    }
  };
  const onMouseLeave = () => {
    resumeRotation();
  };
  const onTouchStart = () => {
    if (watchingController.touchResetTimer) {
      clearTimeout(watchingController.touchResetTimer);
      watchingController.touchResetTimer = null;
    }
    watchingController.isTouchInteraction = true;
    pauseRotation();
  };
  const onTouchEnd = () => {
    resumeRotation();
    watchingController.touchResetTimer = setTimeout(() => {
      watchingController.isTouchInteraction = false;
      watchingController.touchResetTimer = null;
    }, 500);
  };
  const onVisibilityChange = () => {
    if (document.hidden) {
      if (watchingController.rotationTimer) {
        clearTimeout(watchingController.rotationTimer);
        watchingController.rotationTimer = null;
      }
    } else {
      scheduleNext();
    }
  };

  watchingEl.addEventListener('mouseenter', onMouseEnter);
  watchingEl.addEventListener('mouseleave', onMouseLeave);
  watchingEl.addEventListener('touchstart', onTouchStart, { passive: true });
  watchingEl.addEventListener('touchend', onTouchEnd, { passive: true });
  watchingEl.addEventListener('touchcancel', onTouchEnd, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);

  watchingController.cleanupInteractions = () => {
    watchingEl.removeEventListener('mouseenter', onMouseEnter);
    watchingEl.removeEventListener('mouseleave', onMouseLeave);
    watchingEl.removeEventListener('touchstart', onTouchStart);
    watchingEl.removeEventListener('touchend', onTouchEnd);
    watchingEl.removeEventListener('touchcancel', onTouchEnd);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  };

  scheduleNext();
}

/**
 * Load and render content from content.json
 */
async function loadCommunityContent() {
  try {
    const response = await fetch('content.json');
    if (!response.ok) {
      console.warn('content.json fetch returned status:', response.status);
      renderEmptyEventsFallback();
      renderCurrentlyWatching([]);
      return;
    }
    const data = await response.json();
    renderPageContent(data);
  } catch (error) {
    console.info('Using static fallback community content:', error);
    renderEmptyEventsFallback();
    renderCurrentlyWatching([]);
  }
}

function renderEmptyEventsFallback() {
  const eventsList = document.getElementById('eventsList');
  if (eventsList && !eventsList.hasChildNodes()) {
    eventsList.innerHTML = `
      <div class="empty-events-state">
        <p class="empty-events-title">No upcoming events scheduled right now.</p>
        <p class="empty-events-desc">Stay tuned! Watch parties, episode discussions, and community sessions will be announced in the WhatsApp group.</p>
      </div>
    `;
  }
}

function renderPageContent(data) {
  // Member count
  const memberCountEl = document.getElementById('memberCount');
  if (memberCountEl && data.memberCount) {
    memberCountEl.textContent = data.memberCount;
  }

  // Currently watching
  renderCurrentlyWatching(data.currentlyWatching);

  // WhatsApp invite links
  if (data.whatsappInviteUrl) {
    document.querySelectorAll('.whatsapp-link').forEach(link => {
      link.href = data.whatsappInviteUrl;
    });
  }

  // Events / What's Coming Up
  const eventsList = document.getElementById('eventsList');
  if (eventsList) {
    if (Array.isArray(data.events) && data.events.length > 0) {
      eventsList.innerHTML = data.events.map(event => `
        <div class="event-card">
          <div>
            ${event.tag ? `<span class="event-tag">${escapeHtml(event.tag)}</span>` : ''}
            <h3 class="event-title">${escapeHtml(event.title)}</h3>
            <p class="event-desc">${escapeHtml(event.desc)}</p>
          </div>
          <div class="event-footer">
            <span>📅 ${escapeHtml(event.date)}</span>
            ${event.time ? `<span>⏰ ${escapeHtml(event.time)}</span>` : ''}
          </div>
        </div>
      `).join('');
    } else {
      // Empty-state display when events list is empty
      eventsList.innerHTML = `
        <div class="empty-events-state">
          <p class="empty-events-title">No upcoming events scheduled right now.</p>
          <p class="empty-events-desc">Stay tuned! Watch parties, episode discussions, and community sessions will be announced in the WhatsApp group.</p>
        </div>
      `;
    }
  }

  // Announcements
  const announcementsList = document.getElementById('announcementsList');
  if (announcementsList && Array.isArray(data.announcements) && data.announcements.length > 0) {
    announcementsList.innerHTML = data.announcements.map(item => `
      <div class="announcement-card">
        <h3 class="announcement-title">${escapeHtml(item.title)}</h3>
        <p class="announcement-desc">${escapeHtml(item.desc)}</p>
        <div class="announcement-date">${escapeHtml(item.date)}</div>
      </div>
    `).join('');
  }

  // Council
  const councilList = document.getElementById('councilList');
  if (councilList && Array.isArray(data.council) && data.council.length > 0) {
    councilList.innerHTML = data.council.map(member => `
      <div class="member-card">
        <div class="member-avatar">${escapeHtml(member.initial || member.name.charAt(0))}</div>
        <div class="member-name">${escapeHtml(member.name)}</div>
        <div class="member-role">${escapeHtml(member.role)}</div>
        <p class="member-bio">${escapeHtml(member.bio)}</p>
      </div>
    `).join('');
  }

  // Rules / The Code
  const rulesList = document.getElementById('rulesList');
  if (rulesList && Array.isArray(data.rules) && data.rules.length > 0) {
    rulesList.innerHTML = data.rules.map(rule => `
      <div class="rule-item">
        <div class="rule-number">${rule.number}</div>
        <div class="rule-text">${escapeHtml(rule.text)}</div>
      </div>
    `).join('');
  }
}

function escapeHtml(text) {
  if (!text) return '';
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return String(text).replace(/[&<>"']/g, m => map[m]);
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', function() {
  loadCommunityContent();

  // Set current year dynamically in footer
  const yearEl = document.getElementById('currentYear');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // Smooth scroll for anchor links
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      const targetId = this.getAttribute('href');
      if (targetId === '#') return;
      const target = document.querySelector(targetId);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
      }
    });
  });
});
