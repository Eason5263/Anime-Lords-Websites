/**
 * ANIME LORDS - Page Content & Interactive Logic
 * Reads content.json and renders Home teasers, Events/Announcements tabs,
 * Council & Rules, and Currently Watching poster carousel + watchlists.
 */

window.ANIME_LORDS_MAIN_LOADED = true;

// Currently Watching poster carousel auto-scroll interval (in milliseconds)
const WATCHING_CAROUSEL_INTERVAL_MS = 4500;

function escapeHtml(text) {
  if (text === null || text === undefined) return '';
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return String(text).replace(/[&<>"']/g, m => map[m]);
}

function normalizeWatchingItems(rawList) {
  if (typeof rawList === 'string' && rawList.trim()) {
    return [{ title: rawList.trim(), image: '' }];
  }
  if (!Array.isArray(rawList)) return [];
  return rawList
    .map(entry => {
      if (typeof entry === 'string') {
        const title = entry.trim();
        return title ? { title, image: '' } : null;
      }
      if (entry && typeof entry === 'object' && typeof entry.title === 'string') {
        const title = entry.title.trim();
        const image = typeof entry.image === 'string' ? entry.image.trim() : '';
        return title ? { title, image } : null;
      }
      return null;
    })
    .filter(Boolean);
}

/* ========================================
   HOME PAGE (index.html)
   ======================================== */
function renderHomePage(data) {
  const taglineEl = document.getElementById('heroTaglineText');
  if (taglineEl && data.tagline) {
    taglineEl.textContent = data.tagline;
  }

  const headingEl = document.getElementById('heroHeading');
  if (headingEl && data.heroHeading) {
    headingEl.textContent = data.heroHeading;
  }

  const memberCountEl = document.getElementById('memberCount');
  if (memberCountEl && data.memberCount) {
    memberCountEl.textContent = data.memberCount;
  }

  const teasersSection = document.getElementById('teasersSection');
  const announcementCard = document.getElementById('teaserAnnouncementCard');
  const eventCard = document.getElementById('teaserEventCard');

  let hasAnnouncement = false;
  let hasEvent = false;

  if (announcementCard) {
    if (Array.isArray(data.announcements) && data.announcements.length > 0) {
      const latest = data.announcements[0];
      const titleEl = document.getElementById('teaserAnnouncementTitle');
      const descEl = document.getElementById('teaserAnnouncementDesc');
      const dateEl = document.getElementById('teaserAnnouncementDate');
      if (titleEl) titleEl.textContent = latest.title || '';
      if (descEl) descEl.textContent = latest.desc || '';
      if (dateEl) dateEl.textContent = latest.date || '';
      announcementCard.hidden = false;
      hasAnnouncement = true;
    } else {
      announcementCard.hidden = true;
    }
  }

  if (eventCard) {
    if (Array.isArray(data.events) && data.events.length > 0) {
      const nextEvent = data.events[0];
      const titleEl = document.getElementById('teaserEventTitle');
      const descEl = document.getElementById('teaserEventDesc');
      const metaEl = document.getElementById('teaserEventMeta');
      if (titleEl) titleEl.textContent = nextEvent.title || '';
      if (descEl) descEl.textContent = nextEvent.desc || '';
      if (metaEl) {
        const parts = [nextEvent.date, nextEvent.time].filter(Boolean);
        metaEl.textContent = parts.join(' • ');
      }
      eventCard.hidden = false;
      hasEvent = true;
    } else {
      eventCard.hidden = true;
    }
  }

  if (teasersSection) {
    teasersSection.hidden = !(hasAnnouncement || hasEvent);
  }
}

/* ========================================
   EVENTS & ANNOUNCEMENTS PAGE (events.html)
   ======================================== */
function setupEventsTabs() {
  const tabButtons = Array.from(document.querySelectorAll('.tab-btn[role="tab"]'));
  const tabPanels = Array.from(document.querySelectorAll('.tab-panel[role="tabpanel"]'));
  if (!tabButtons.length || !tabPanels.length) return;

  function activateTab(targetName) {
    tabButtons.forEach(btn => {
      const isSelected = btn.dataset.tab === targetName;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      btn.setAttribute('tabindex', isSelected ? '0' : '-1');
    });

    tabPanels.forEach(panel => {
      const shouldShow = panel.dataset.panel === targetName;
      panel.hidden = !shouldShow;
    });
  }

  tabButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => activateTab(btn.dataset.tab));
    btn.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const nextIdx = e.key === 'ArrowRight'
          ? (idx + 1) % tabButtons.length
          : (idx - 1 + tabButtons.length) % tabButtons.length;
        tabButtons[nextIdx].focus();
        activateTab(tabButtons[nextIdx].dataset.tab);
      }
    });
  });

  if (window.location.hash === '#events') {
    activateTab('events');
  } else {
    activateTab('announcements');
  }
}

function renderEventsPage(data) {
  const announcementsList = document.getElementById('announcementsList');
  if (announcementsList) {
    if (Array.isArray(data.announcements) && data.announcements.length > 0) {
      announcementsList.innerHTML = data.announcements.map(item => `
        <article class="announcement-card">
          <div>
            <h3 class="announcement-title">${escapeHtml(item.title)}</h3>
            <p class="announcement-desc">${escapeHtml(item.desc)}</p>
          </div>
          <div class="announcement-date">${escapeHtml(item.date)}</div>
        </article>
      `).join('');
    } else {
      announcementsList.innerHTML = `
        <div class="empty-state-box">
          <p class="empty-state-title">No announcements right now.</p>
          <p class="empty-state-desc">Check back soon or hop into the WhatsApp group for updates.</p>
        </div>
      `;
    }
  }

  const eventsList = document.getElementById('eventsList');
  if (eventsList) {
    if (Array.isArray(data.events) && data.events.length > 0) {
      eventsList.innerHTML = data.events.map(event => `
        <article class="event-card">
          <div>
            ${event.tag ? `<span class="event-tag">${escapeHtml(event.tag)}</span>` : ''}
            <h3 class="event-title">${escapeHtml(event.title)}</h3>
            <p class="event-desc">${escapeHtml(event.desc)}</p>
          </div>
          <div class="event-footer">
            <span>${escapeHtml(event.date)}</span>
            ${event.time ? `<span>${escapeHtml(event.time)}</span>` : ''}
          </div>
        </article>
      `).join('');
    } else {
      eventsList.innerHTML = `
        <div class="empty-state-box">
          <p class="empty-state-title">No upcoming events scheduled right now.</p>
          <p class="empty-state-desc">Stay tuned! Watch parties, episode discussions, and community sessions will be announced in the WhatsApp group.</p>
        </div>
      `;
    }
  }
}

/* ========================================
   COUNCIL & CODE PAGE (council.html)
   ======================================== */
function renderCouncilPage(data) {
  const councilList = document.getElementById('councilList');
  if (councilList && Array.isArray(data.council)) {
    councilList.innerHTML = data.council.map(member => {
      const hasPhoto = typeof member.photo === 'string' && member.photo.trim().length > 0;
      const hasWhatsapp = typeof member.whatsapp === 'string' && member.whatsapp.trim().length > 0;
      const initial = escapeHtml(member.initial || (member.name ? member.name.charAt(0) : '?'));

      const avatarInner = hasPhoto
        ? `<img src="${escapeHtml(member.photo.trim())}" alt="${escapeHtml(member.name)}" class="member-photo">`
        : initial;

      const messageLink = hasWhatsapp
        ? `<a href="${escapeHtml(member.whatsapp.trim())}" target="_blank" rel="noopener noreferrer" class="btn btn-sm member-msg-link" aria-label="Message ${escapeHtml(member.name)} on WhatsApp">Message</a>`
        : '';

      return `
        <article class="member-card">
          <div class="member-avatar">${avatarInner}</div>
          <h3 class="member-name">${escapeHtml(member.name)}</h3>
          <div class="member-role">${escapeHtml(member.role)}</div>
          <p class="member-bio">${escapeHtml(member.bio)}</p>
          ${messageLink}
        </article>
      `;
    }).join('');
  }

  const rulesList = document.getElementById('rulesList');
  if (rulesList && Array.isArray(data.rules)) {
    rulesList.innerHTML = data.rules.map(rule => `
      <div class="rule-item">
        <div class="rule-number">${escapeHtml(rule.number)}</div>
        <div class="rule-text">${escapeHtml(rule.text)}</div>
      </div>
    `).join('');
  }
}

/* ========================================
   CURRENTLY WATCHING PAGE (watching.html)
   ======================================== */
const watchingCarouselController = {
  timer: null,
  isPaused: false,
  isTouch: false,
  touchResetTimer: null,
  currentIndex: 0,
  cleanup: null
};

function teardownWatchingCarousel() {
  if (watchingCarouselController.timer) {
    clearInterval(watchingCarouselController.timer);
    watchingCarouselController.timer = null;
  }
  if (watchingCarouselController.touchResetTimer) {
    clearTimeout(watchingCarouselController.touchResetTimer);
    watchingCarouselController.touchResetTimer = null;
  }
  if (typeof watchingCarouselController.cleanup === 'function') {
    watchingCarouselController.cleanup();
    watchingCarouselController.cleanup = null;
  }
  watchingCarouselController.isPaused = false;
  watchingCarouselController.isTouch = false;
  watchingCarouselController.currentIndex = 0;
}

function renderWatchlistSection(containerId, items, emptyMessage) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const cleanItems = Array.isArray(items)
    ? items
        .map(item => (typeof item === 'string' ? item.trim() : (item && item.title ? String(item.title).trim() : '')))
        .filter(Boolean)
    : [];

  if (cleanItems.length === 0) {
    container.innerHTML = `<p class="coming-soon-note">${escapeHtml(emptyMessage)}</p>`;
    return;
  }

  container.innerHTML = `
    <ul class="watchlist-items">
      ${cleanItems.map(title => `<li>${escapeHtml(title)}</li>`).join('')}
    </ul>
  `;
}

function renderWatchingPage(data) {
  const carouselRoot = document.getElementById('watchingCarousel');
  const track = document.getElementById('watchingCarouselTrack');
  const viewport = document.getElementById('watchingCarouselViewport');
  const statusEl = document.getElementById('carouselStatus');
  const prevBtn = document.getElementById('carouselPrevBtn');
  const nextBtn = document.getElementById('carouselNextBtn');
  const controlsBar = document.getElementById('carouselControlsBar');

  if (track && viewport) {
    teardownWatchingCarousel();
    const items = normalizeWatchingItems(data.currentlyWatching);

    if (items.length === 0) {
      if (controlsBar) controlsBar.hidden = true;
      track.innerHTML = `
        <div class="empty-state-box">
          <p class="empty-state-title">No titles listed right now.</p>
          <p class="empty-state-desc">Community picks will appear here once added to the watchlist.</p>
        </div>
      `;
    } else {
      if (controlsBar) controlsBar.hidden = items.length <= 1;

      track.innerHTML = items.map((item, index) => {
        const num = String(index + 1).padStart(2, '0');
        if (item.image) {
          return `
            <article class="poster-card${index === 0 ? ' is-current' : ''}" data-index="${index}">
              <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" class="poster-image">
              <div class="poster-caption">${escapeHtml(item.title)}</div>
            </article>
          `;
        }
        return `
          <article class="poster-card${index === 0 ? ' is-current' : ''}" data-index="${index}">
            <div class="poster-art-placeholder">
              <span class="poster-index">#${num}</span>
              <h3 class="poster-card-title">${escapeHtml(item.title)}</h3>
            </div>
            <div class="poster-caption">${escapeHtml(item.title)}</div>
          </article>
        `;
      }).join('');

      const cards = Array.from(track.querySelectorAll('.poster-card'));
      const reducedMotionQuery = typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

      function updateStatus(index) {
        watchingCarouselController.currentIndex = index;
        cards.forEach((card, i) => card.classList.toggle('is-current', i === index));
        if (statusEl) {
          statusEl.textContent = `${index + 1} of ${cards.length}: ${items[index].title}`;
        }
      }

      function scrollToIndex(index, instant) {
        if (!cards.length) return;
        const wrappedIndex = ((index % cards.length) + cards.length) % cards.length;
        const targetCard = cards[wrappedIndex];
        const useInstant = instant || (reducedMotionQuery && reducedMotionQuery.matches);
        viewport.scrollTo({
          left: targetCard.offsetLeft - track.offsetLeft,
          behavior: useInstant ? 'auto' : 'smooth'
        });
        updateStatus(wrappedIndex);
      }

      updateStatus(0);

      if (cards.length > 1) {
        const onPrev = () => scrollToIndex(watchingCarouselController.currentIndex - 1, false);
        const onNext = () => scrollToIndex(watchingCarouselController.currentIndex + 1, false);
        const onKeyDown = e => {
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            onPrev();
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            onNext();
          }
        };

        if (prevBtn) prevBtn.addEventListener('click', onPrev);
        if (nextBtn) nextBtn.addEventListener('click', onNext);
        if (carouselRoot) carouselRoot.addEventListener('keydown', onKeyDown);

        function startAutoScroll() {
          stopAutoScroll();
          const prefersReduced = reducedMotionQuery && reducedMotionQuery.matches;
          if (prefersReduced || watchingCarouselController.isPaused || document.hidden) {
            return;
          }
          watchingCarouselController.timer = setInterval(() => {
            if (!watchingCarouselController.isPaused && !document.hidden) {
              scrollToIndex(watchingCarouselController.currentIndex + 1, false);
            }
          }, WATCHING_CAROUSEL_INTERVAL_MS);
        }

        function stopAutoScroll() {
          if (watchingCarouselController.timer) {
            clearInterval(watchingCarouselController.timer);
            watchingCarouselController.timer = null;
          }
        }

        const pause = () => {
          watchingCarouselController.isPaused = true;
          stopAutoScroll();
        };

        const resume = () => {
          watchingCarouselController.isPaused = false;
          startAutoScroll();
        };

        const onMouseEnter = () => {
          if (!watchingCarouselController.isTouch) pause();
        };
        const onMouseLeave = () => resume();
        const onFocusIn = () => pause();
        const onFocusOut = e => {
          if (carouselRoot && !carouselRoot.contains(e.relatedTarget)) {
            resume();
          }
        };
        const onTouchStart = () => {
          if (watchingCarouselController.touchResetTimer) {
            clearTimeout(watchingCarouselController.touchResetTimer);
          }
          watchingCarouselController.isTouch = true;
          pause();
        };
        const onTouchEnd = () => {
          resume();
          watchingCarouselController.touchResetTimer = setTimeout(() => {
            watchingCarouselController.isTouch = false;
            watchingCarouselController.touchResetTimer = null;
          }, 500);
        };
        const onVisibility = () => {
          if (document.hidden) {
            stopAutoScroll();
          } else {
            startAutoScroll();
          }
        };
        const onMotionPrefChange = () => {
          if (reducedMotionQuery && reducedMotionQuery.matches) {
            stopAutoScroll();
          } else {
            startAutoScroll();
          }
        };

        if (carouselRoot) {
          carouselRoot.addEventListener('mouseenter', onMouseEnter);
          carouselRoot.addEventListener('mouseleave', onMouseLeave);
          carouselRoot.addEventListener('focusin', onFocusIn);
          carouselRoot.addEventListener('focusout', onFocusOut);
          carouselRoot.addEventListener('touchstart', onTouchStart, { passive: true });
          carouselRoot.addEventListener('touchend', onTouchEnd, { passive: true });
          carouselRoot.addEventListener('touchcancel', onTouchEnd, { passive: true });
        }
        document.addEventListener('visibilitychange', onVisibility);
        if (reducedMotionQuery && typeof reducedMotionQuery.addEventListener === 'function') {
          reducedMotionQuery.addEventListener('change', onMotionPrefChange);
        }

        watchingCarouselController.cleanup = () => {
          if (prevBtn) prevBtn.removeEventListener('click', onPrev);
          if (nextBtn) nextBtn.removeEventListener('click', onNext);
          if (carouselRoot) {
            carouselRoot.removeEventListener('keydown', onKeyDown);
            carouselRoot.removeEventListener('mouseenter', onMouseEnter);
            carouselRoot.removeEventListener('mouseleave', onMouseLeave);
            carouselRoot.removeEventListener('focusin', onFocusIn);
            carouselRoot.removeEventListener('focusout', onFocusOut);
            carouselRoot.removeEventListener('touchstart', onTouchStart);
            carouselRoot.removeEventListener('touchend', onTouchEnd);
            carouselRoot.removeEventListener('touchcancel', onTouchEnd);
          }
          document.removeEventListener('visibilitychange', onVisibility);
          if (reducedMotionQuery && typeof reducedMotionQuery.removeEventListener === 'function') {
            reducedMotionQuery.removeEventListener('change', onMotionPrefChange);
          }
        };

        startAutoScroll();
      }
    }
  }

  renderWatchlistSection(
    'beginnerWatchlist',
    data.beginnerWatchlist,
    'Coming soon — curated starter anime picks will be shared here.'
  );
  renderWatchlistSection(
    'returningWatchlist',
    data.returningToAnime,
    'Coming soon — recommendations for returning viewers will be added here.'
  );
}

/* ========================================
   BOOTSTRAP
   ======================================== */
async function loadCommunityContent() {
  const page = document.body ? document.body.dataset.page : '';

  if (page === 'events') {
    setupEventsTabs();
  }

  try {
    const response = await fetch('content.json');
    if (!response.ok) {
      throw new Error('Failed to load content.json: ' + response.status);
    }
    const data = await response.json();

    if (data.whatsappInviteUrl) {
      document.querySelectorAll('.whatsapp-link').forEach(link => {
        link.href = data.whatsappInviteUrl;
      });
    }

    if (page === 'home') {
      renderHomePage(data);
    } else if (page === 'events') {
      renderEventsPage(data);
    } else if (page === 'council') {
      renderCouncilPage(data);
    } else if (page === 'watching') {
      renderWatchingPage(data);
    }
  } catch (error) {
    console.warn('Could not fetch content.json, using fallback UI:', error);
    if (page === 'events') {
      renderEventsPage({ announcements: [], events: [] });
    } else if (page === 'watching') {
      renderWatchingPage({ currentlyWatching: [], beginnerWatchlist: [], returningToAnime: [] });
    }
  }
}

document.addEventListener('DOMContentLoaded', loadCommunityContent);
