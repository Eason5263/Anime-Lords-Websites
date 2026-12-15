/**
 * ANIME LORDS - Daily Quote Feature
 * Shows a once-per-UTC-day quote pop-up (on main pages only) and a top strip on index.html.
 * Never runs on form/thank-you pages. Collects no IP addresses and sends no data anywhere.
 */

// Seconds before the pop-up close button appears and Escape is allowed
const CLOSE_DELAY_SECONDS = 7;
const DAILY_QUOTE_STORAGE_KEY = 'animelords_daily_quote_seen_utc';
const DAILY_QUOTE_ALLOWED_PAGES = ['home', 'events', 'council', 'watching'];

(function() {
  function detectPage() {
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

  /**
   * Compute the current UTC calendar date string ("YYYY-MM-DD") and an integer UTC day number.
   * Date.UTC(year, month, day) yields exact milliseconds at 00:00:00 UTC for that UTC calendar day;
   * dividing by 86,400,000 ms/day yields a whole integer that increments by 1 at 00:00 UTC
   * so all visitors worldwide see the exact same quote regardless of local timezone or DST.
   */
  function getUtcDayInfo(now) {
    const date = now && typeof now.getUTCFullYear === 'function' ? now : new Date();
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth();
    const day = date.getUTCDate();
    const msPerDay = 86400000;
    const dayNumber = Math.floor(Date.UTC(year, month, day) / msPerDay);
    const dateStr =
      String(year) +
      '-' +
      String(month + 1).padStart(2, '0') +
      '-' +
      String(day).padStart(2, '0');
    return { dayNumber, dateStr };
  }

  function selectDailyQuote(quotes, now) {
    if (!Array.isArray(quotes) || quotes.length === 0) return null;

    const validQuotes = quotes
      .map(item => {
        if (!item || typeof item.text !== 'string') return null;
        const text = item.text.trim();
        if (!text) return null;
        const source = typeof item.source === 'string' ? item.source.trim() : '';
        return { text, source };
      })
      .filter(Boolean);

    if (validQuotes.length === 0) return null;

    const { dayNumber, dateStr } = getUtcDayInfo(now);
    const index = ((dayNumber % validQuotes.length) + validQuotes.length) % validQuotes.length;

    return {
      quote: validQuotes[index],
      dateStr,
      dayNumber,
      index
    };
  }

  function isStorageAvailable() {
    try {
      const testKey = '__animelords_quote_probe__';
      window.localStorage.setItem(testKey, '1');
      window.localStorage.removeItem(testKey);
      return true;
    } catch (_) {
      return false;
    }
  }

  function readSeenDateSafe() {
    try {
      return window.localStorage.getItem(DAILY_QUOTE_STORAGE_KEY);
    } catch (_) {
      return null;
    }
  }

  function writeSeenDateSafe(dateStr) {
    try {
      window.localStorage.setItem(DAILY_QUOTE_STORAGE_KEY, dateStr);
      return true;
    } catch (_) {
      return false;
    }
  }

  function renderQuoteStrip(quote) {
    const strip = document.getElementById('dailyQuoteStrip');
    if (!strip || !quote) return;

    strip.innerHTML = '';

    const container = document.createElement('div');
    container.className = 'container daily-quote-strip-inner';

    const label = document.createElement('span');
    label.className = 'daily-quote-badge';
    label.textContent = 'Quote of the Day';

    const textWrap = document.createElement('div');
    textWrap.className = 'daily-quote-strip-content';

    const blockquote = document.createElement('blockquote');
    blockquote.className = 'daily-quote-strip-text';
    blockquote.textContent = `"${quote.text}"`;
    textWrap.appendChild(blockquote);

    if (quote.source) {
      const cite = document.createElement('cite');
      cite.className = 'daily-quote-strip-source';
      cite.textContent = `— ${quote.source}`;
      textWrap.appendChild(cite);
    }

    container.appendChild(label);
    container.appendChild(textWrap);
    strip.appendChild(container);
    strip.hidden = false;
  }

  function getBackgroundElements() {
    const ids = ['siteHeader', 'siteFooter'];
    const targets = [];
    ids.forEach(id => {
      const el = document.getElementById(id);
      if (el) targets.push(el);
    });
    const mainEl = document.querySelector('main');
    if (mainEl) targets.push(mainEl);
    return targets;
  }

  function setBackgroundInert(targets, isInert) {
    targets.forEach(el => {
      if (isInert) {
        el.dataset.prevAriaHidden = el.getAttribute('aria-hidden') || '';
        el.inert = true;
        el.setAttribute('aria-hidden', 'true');
      } else {
        el.inert = false;
        if (el.dataset.prevAriaHidden) {
          el.setAttribute('aria-hidden', el.dataset.prevAriaHidden);
        } else {
          el.removeAttribute('aria-hidden');
        }
        delete el.dataset.prevAriaHidden;
      }
    });
  }

  function showDailyQuoteModal(quote) {
    if (document.getElementById('dailyQuoteModalOverlay')) return;

    const previousFocus = document.activeElement;
    const backgroundTargets = getBackgroundElements();

    const overlay = document.createElement('div');
    overlay.id = 'dailyQuoteModalOverlay';
    overlay.className = 'daily-quote-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'dailyQuoteDialogTitle');

    const dialog = document.createElement('div');
    dialog.className = 'daily-quote-dialog';
    dialog.setAttribute('tabindex', '-1');

    const title = document.createElement('h2');
    title.id = 'dailyQuoteDialogTitle';
    title.className = 'daily-quote-dialog-title';
    title.textContent = 'Daily Quote';

    const blockquote = document.createElement('blockquote');
    blockquote.className = 'daily-quote-dialog-text';
    blockquote.textContent = `"${quote.text}"`;

    dialog.appendChild(title);
    dialog.appendChild(blockquote);

    if (quote.source) {
      const cite = document.createElement('cite');
      cite.className = 'daily-quote-dialog-source';
      cite.textContent = `— ${quote.source}`;
      dialog.appendChild(cite);
    }

    const actions = document.createElement('div');
    actions.className = 'daily-quote-dialog-actions';

    const countdownEl = document.createElement('p');
    countdownEl.id = 'dailyQuoteCountdown';
    countdownEl.className = 'daily-quote-countdown';
    countdownEl.setAttribute('aria-live', 'polite');

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.id = 'dailyQuoteCloseBtn';
    closeBtn.className = 'daily-quote-close';
    closeBtn.textContent = 'Continue';

    actions.appendChild(countdownEl);
    actions.appendChild(closeBtn);
    dialog.appendChild(actions);
    overlay.appendChild(dialog);

    let remaining = Math.max(0, Number(CLOSE_DELAY_SECONDS) || 0);
    let canClose = remaining === 0;
    let timerId = null;

    function updateCountdownUi() {
      if (remaining > 0) {
        countdownEl.hidden = false;
        countdownEl.textContent = `Close available in ${remaining}s`;
        closeBtn.hidden = true;
        closeBtn.disabled = true;
      } else {
        canClose = true;
        countdownEl.hidden = true;
        countdownEl.textContent = '';
        closeBtn.hidden = false;
        closeBtn.disabled = false;
      }
    }

    function getFocusableInside() {
      const nodes = dialog.querySelectorAll(
        'button:not([disabled]):not([hidden]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      return Array.from(nodes).filter(el => !el.hidden);
    }

    function closeModal() {
      if (!canClose) return;
      if (timerId !== null) {
        clearInterval(timerId);
        timerId = null;
      }
      document.removeEventListener('keydown', onKeyDown, true);
      document.body.classList.remove('modal-open');
      setBackgroundInert(backgroundTargets, false);
      if (overlay.parentNode) {
        overlay.parentNode.removeChild(overlay);
      }
      if (previousFocus && typeof previousFocus.focus === 'function' && document.contains(previousFocus)) {
        previousFocus.focus();
      }
    }

    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (canClose) {
          closeModal();
        }
        return;
      }

      if (e.key === 'Tab') {
        const focusables = getFocusableInside();
        if (focusables.length === 0) {
          e.preventDefault();
          dialog.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !dialog.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !dialog.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    overlay.addEventListener('click', e => {
      if (canClose && e.target === overlay) {
        closeModal();
      }
    });

    closeBtn.addEventListener('click', () => {
      if (canClose) {
        closeModal();
      }
    });

    updateCountdownUi();
    setBackgroundInert(backgroundTargets, true);
    document.body.classList.add('modal-open');
    document.body.appendChild(overlay);
    document.addEventListener('keydown', onKeyDown, true);

    if (canClose) {
      closeBtn.focus();
    } else {
      dialog.focus();
      timerId = setInterval(() => {
        remaining -= 1;
        updateCountdownUi();
        if (remaining <= 0) {
          clearInterval(timerId);
          timerId = null;
          closeBtn.focus();
        }
      }, 1000);
    }
  }

  async function initDailyQuote(nowOverride) {
    const page = detectPage();
    if (!DAILY_QUOTE_ALLOWED_PAGES.includes(page)) return;

    try {
      const response = await fetch('content.json');
      if (!response.ok) return;
      const data = await response.json();
      if (!data || !Array.isArray(data.quotes) || data.quotes.length === 0) return;

      const selected = selectDailyQuote(data.quotes, nowOverride);
      if (!selected) return;

      // Strip appears on index.html (home) on every visit
      if (page === 'home') {
        renderQuoteStrip(selected.quote);
      }

      // Pop-up appears once per UTC day if localStorage is available
      if (!isStorageAvailable()) {
        return;
      }

      const seenDate = readSeenDateSafe();
      if (seenDate !== selected.dateStr) {
        if (writeSeenDateSafe(selected.dateStr)) {
          showDailyQuoteModal(selected.quote);
        }
      }
    } catch (_) {
      // Silently show nothing and log no errors if content.json fails to load
    }
  }

  window.AnimeLordsDailyQuote = {
    CLOSE_DELAY_SECONDS,
    DAILY_QUOTE_STORAGE_KEY,
    getUtcDayInfo,
    selectDailyQuote,
    initDailyQuote
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initDailyQuote());
  } else {
    initDailyQuote();
  }
})();
