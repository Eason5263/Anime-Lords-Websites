/**
 * ANIME LORDS - Shared Header, Navigation, and Footer
 * Loaded on every page so navigation changes happen in one place.
 */

(function() {
  const DEFAULT_WHATSAPP_URL = 'index.html';

  const NAV_ITEMS = [
    { id: 'home', label: 'Home', href: 'index.html' },
    { id: 'events', label: 'Events', href: 'events.html' },
    { id: 'council', label: 'Council', href: 'council.html' },
    { id: 'watching', label: 'Currently Watching', href: 'watching.html' },
    { id: 'introduce', label: 'Introduce Yourself', href: 'questions-1.html' }
  ];

  const WHATSAPP_ICON_SVG =
    '<svg class="whatsapp-svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.79 14.01c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.38-.14-.19-1.18-1.57-1.18-2.99 0-1.42.74-2.12 1-2.41.26-.29.57-.36.76-.36.19 0 .38 0 .55.01.18.01.41-.07.64.49.24.58.81 1.99.88 2.14.07.15.12.32.02.51-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.12.59.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.41.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.64-.14.26.1 1.67.79 1.96.93.29.14.48.22.55.34.07.12.07.7-.17 1.38z"/>' +
    '</svg>';

  function detectCurrentPage() {
    if (document.body && document.body.dataset.page) {
      return document.body.dataset.page;
    }
    const path = window.location.pathname.split('/').pop() || 'index.html';
    if (path.startsWith('events')) return 'events';
    if (path.startsWith('council')) return 'council';
    if (path.startsWith('watching')) return 'watching';
    if (path.startsWith('questions') || path.startsWith('thankyou')) return 'introduce';
    return 'home';
  }

  function renderSharedLayout() {
    const activePage = detectCurrentPage();
    const headerMount = document.getElementById('siteHeader');
    const footerMount = document.getElementById('siteFooter');

    if (headerMount) {
      const desktopLinks = NAV_ITEMS.map(item => {
        const isCurrent = item.id === activePage;
        return `<a href="${item.href}" class="${isCurrent ? 'active' : ''}"${isCurrent ? ' aria-current="page"' : ''}>${item.label}</a>`;
      }).join('');

      const sidebarLinks = NAV_ITEMS.map(item => {
        const isCurrent = item.id === activePage;
        return `<a href="${item.href}" class="sidebar-link${isCurrent ? ' active' : ''}"${isCurrent ? ' aria-current="page"' : ''}>${item.label}</a>`;
      }).join('');

      headerMount.innerHTML = `
        <header>
          <div class="header-container">
            <a href="index.html" class="header-logo">ANIME LORDS</a>
            <div class="header-actions">
              <nav class="nav-links-desktop" aria-label="Main navigation">
                ${desktopLinks}
              </nav>
              <a href="${DEFAULT_WHATSAPP_URL}" target="_blank" rel="noopener noreferrer" class="header-whatsapp-btn whatsapp-link" aria-label="Join Anime Lords on WhatsApp" title="Join Anime Lords on WhatsApp">
                ${WHATSAPP_ICON_SVG}
              </a>
              <button type="button" class="hamburger" id="hamburgerBtn" aria-label="Open Navigation Menu" aria-expanded="false" aria-controls="sidebar">☰</button>
            </div>
          </div>
        </header>
        <div class="nav-overlay" id="navOverlay"></div>
        <nav class="sidebar-nav" id="sidebar" aria-label="Mobile navigation" aria-hidden="true">
          <button type="button" class="sidebar-close" id="sidebarCloseBtn" aria-label="Close Navigation">✕</button>
          ${sidebarLinks}
          <div class="sidebar-footer">
            <a href="${DEFAULT_WHATSAPP_URL}" target="_blank" rel="noopener noreferrer" class="sidebar-whatsapp-btn whatsapp-link" aria-label="Join Anime Lords on WhatsApp">
              ${WHATSAPP_ICON_SVG}
              <span>Join WhatsApp</span>
            </a>
          </div>
        </nav>
      `;
    }

    if (footerMount) {
      const footerLinks = NAV_ITEMS.map(item => {
        const isCurrent = item.id === activePage;
        return `<a href="${item.href}"${isCurrent ? ' aria-current="page"' : ''}>${item.label}</a>`;
      }).join('');

      footerMount.innerHTML = `
        <footer>
          <div class="footer-links">
            ${footerLinks}
            <a href="${DEFAULT_WHATSAPP_URL}" target="_blank" rel="noopener noreferrer" class="footer-whatsapp-link whatsapp-link" aria-label="Join Anime Lords on WhatsApp">
              ${WHATSAPP_ICON_SVG}
              <span>WhatsApp</span>
            </a>
          </div>
          <p class="footer-copy">Anime Lords &copy; <span id="currentYear">${new Date().getFullYear()}</span>. Built different.</p>
        </footer>
      `;
    }

    setupNavigationControls();
  }

  function setupNavigationControls() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('navOverlay');
    const hamburger = document.getElementById('hamburgerBtn');
    const closeBtn = document.getElementById('sidebarCloseBtn');

    function openNav() {
      if (!sidebar || !overlay) return;
      sidebar.classList.add('active');
      overlay.classList.add('active');
      sidebar.setAttribute('aria-hidden', 'false');
      if (hamburger) hamburger.setAttribute('aria-expanded', 'true');
      if (closeBtn) closeBtn.focus();
    }

    function closeNav(returnFocus) {
      if (!sidebar || !overlay) return;
      sidebar.classList.remove('active');
      overlay.classList.remove('active');
      sidebar.setAttribute('aria-hidden', 'true');
      if (hamburger) {
        hamburger.setAttribute('aria-expanded', 'false');
        if (returnFocus) hamburger.focus();
      }
    }

    if (hamburger) {
      hamburger.addEventListener('click', () => {
        if (sidebar && sidebar.classList.contains('active')) {
          closeNav(false);
        } else {
          openNav();
        }
      });
    }

    if (closeBtn) {
      closeBtn.addEventListener('click', () => closeNav(true));
    }

    if (overlay) {
      overlay.addEventListener('click', () => closeNav(false));
    }

    if (sidebar) {
      sidebar.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => closeNav(false));
      });
    }

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && sidebar && sidebar.classList.contains('active')) {
        closeNav(true);
      }
    });
  }

  async function syncWhatsAppLinksFromContent() {
    try {
      const response = await fetch('content.json');
      if (!response.ok) return;
      const data = await response.json();
      if (data && data.whatsappInviteUrl) {
        document.querySelectorAll('.whatsapp-link').forEach(link => {
          link.href = data.whatsappInviteUrl;
        });
      }
    } catch (_) {
      // Fallback href remains intact
    }
  }

  const DAILY_QUOTE_PAGES = ['home', 'events', 'council', 'watching'];

  function loadDailyQuoteScript(activePage) {
    if (!DAILY_QUOTE_PAGES.includes(activePage)) return;
    if (document.querySelector('script[src="js/daily-quote.js"]')) return;
    const script = document.createElement('script');
    script.src = 'js/daily-quote.js';
    document.body.appendChild(script);
  }

  document.addEventListener('DOMContentLoaded', function() {
    renderSharedLayout();
    loadDailyQuoteScript(detectCurrentPage());
    // If main.js is not loaded on this page (e.g. form pages), sync WhatsApp links directly
    if (typeof window.ANIME_LORDS_MAIN_LOADED === 'undefined') {
      syncWhatsAppLinksFromContent();
    }
  });
})();
