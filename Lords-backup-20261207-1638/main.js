/**
 * ANIME LORDS - Community Site Logic
 * Dynamically loads content from content.json (announcements, rules, council, events, member count)
 * Handles mobile sidebar navigation and smooth scrolling
 */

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

/**
 * Load and render content from content.json
 */
async function loadCommunityContent() {
  try {
    const response = await fetch('content.json');
    if (!response.ok) {
      console.warn('content.json fetch returned status:', response.status);
      renderEmptyEventsFallback();
      return;
    }
    const data = await response.json();
    renderPageContent(data);
  } catch (error) {
    console.info('Using static fallback community content:', error);
    renderEmptyEventsFallback();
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
  const watchingEl = document.getElementById('currentlyWatching');
  if (watchingEl && data.currentlyWatching) {
    watchingEl.textContent = `Currently Watching: ${data.currentlyWatching}`;
  }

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
