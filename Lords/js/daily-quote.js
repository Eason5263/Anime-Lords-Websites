/**
 * ANIME LORDS - Daily Quote Feature
 * Shows a once-per-UTC-day quote pop-up (on main pages only) and a top strip on index.html.
 * Never runs on form/thank-you pages. Collects no IP addresses and sends no data anywhere.
 */

// Seconds before the pop-up closes automatically
const AUTO_CLOSE_SECONDS = 7;
// Whether pressing Escape closes the pop-up immediately
const ALLOW_ESCAPE = true;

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

  function showDailyQuoteModal(quote, options) {
    if (document.getElementById('dailyQuoteModalOverlay')) return;

    const opts = options || {};
    const autoCloseSeconds = typeof opts.autoCloseSeconds === 'number'
      ? opts.autoCloseSeconds
      : AUTO_CLOSE_SECONDS;
    const allowEscape = typeof opts.allowEscape === 'boolean'
      ? opts.allowEscape
      : ALLOW_ESCAPE;

    const previousFocus = document.activeElement;
    const backgroundTargets = getBackgroundElements();

    const overlay = document.createElement('div');
    overlay.id = 'dailyQuoteModalOverlay';
    overlay.className = 'daily-quote-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'dailyQuoteDialogTitle');
    overlay.setAttribute('aria-describedby', 'dailyQuoteSrNote');

    const dialog = document.createElement('div');
    dialog.className = 'daily-quote-dialog';
    dialog.setAttribute('tabindex', '-1');

    const title = document.createElement('h2');
    title.id = 'dailyQuoteDialogTitle';
    title.className = 'daily-quote-dialog-title';
    title.textContent = 'Daily Quote';

    const srNote = document.createElement('p');
    srNote.id = 'dailyQuoteSrNote';
    srNote.className = 'sr-only';
    srNote.textContent = 'This message will close automatically';

    const blockquote = document.createElement('blockquote');
    blockquote.className = 'daily-quote-dialog-text';
    blockquote.textContent = `"${quote.text}"`;

    dialog.appendChild(title);
    dialog.appendChild(srNote);
    dialog.appendChild(blockquote);

    if (quote.source) {
      const cite = document.createElement('cite');
      cite.className = 'daily-quote-dialog-source';
      cite.textContent = `— ${quote.source}`;
      dialog.appendChild(cite);
    }

    const totalMs = Math.max(0, Number(autoCloseSeconds) || 0) * 1000;

    const statusBox = document.createElement('div');
    statusBox.className = 'daily-quote-autoclose';

    const countdownEl = document.createElement('p');
    countdownEl.id = 'dailyQuoteCountdown';
    countdownEl.className = 'daily-quote-countdown';
    countdownEl.setAttribute('aria-hidden', 'true');

    const progressTrack = document.createElement('div');
    progressTrack.className = 'daily-quote-progress-track';
    progressTrack.setAttribute('aria-hidden', 'true');

    const progressFill = document.createElement('div');
    progressFill.className = 'daily-quote-progress-fill';
    if (progressFill.style && typeof progressFill.style.setProperty === 'function') {
      progressFill.style.setProperty('--daily-quote-duration', `${totalMs / 1000}s`);
    }

    progressTrack.appendChild(progressFill);
    statusBox.appendChild(countdownEl);
    statusBox.appendChild(progressTrack);
    dialog.appendChild(statusBox);
    overlay.appendChild(dialog);

    let remainingMs = totalMs;
    let activeStartTime = null;
    let closeTimerId = null;
    let countdownTimerId = null;
    let isClosed = false;
    let isTouchInteraction = false;
    let touchResetTimer = null;
    let isInitialFocus = false;

    const pauseReasons = {
      hover: false,
      press: false,
      touch: false,
      focus: false,
      hidden: Boolean(document.hidden)
    };

    function isAnyPauseActive() {
      return (
        pauseReasons.hover ||
        pauseReasons.press ||
        pauseReasons.touch ||
        pauseReasons.focus ||
        pauseReasons.hidden
      );
    }

    function updateCountdownText() {
      const secondsLeft = Math.max(0, Math.ceil(remainingMs / 1000));
      countdownEl.textContent = `Closing in ${secondsLeft}`;
    }

    function clearTimers() {
      if (closeTimerId !== null) {
        clearTimeout(closeTimerId);
        closeTimerId = null;
      }
      if (countdownTimerId !== null) {
        clearTimeout(countdownTimerId);
        countdownTimerId = null;
      }
    }

    function scheduleCountdownTick() {
      if (isClosed || isAnyPauseActive() || remainingMs <= 0) return;

      const msIntoSecond = remainingMs % 1000;
      const stepMs = msIntoSecond > 0 ? msIntoSecond : 1000;

      countdownTimerId = setTimeout(() => {
        countdownTimerId = null;
        if (isClosed || isAnyPauseActive()) return;

        const now = Date.now();
        const elapsed = activeStartTime !== null ? Math.max(0, now - activeStartTime) : stepMs;
        activeStartTime = now;
        remainingMs = Math.max(0, remainingMs - elapsed);

        updateCountdownText();
        if (remainingMs <= 0) {
          closeModal();
        } else {
          scheduleCountdownTick();
        }
      }, stepMs);
    }

    function startTimers() {
      if (isClosed || isAnyPauseActive()) return;
      clearTimers();

      if (remainingMs <= 0) {
        closeModal();
        return;
      }

      dialog.classList.remove('is-paused');
      activeStartTime = Date.now();
      updateCountdownText();

      closeTimerId = setTimeout(() => {
        closeTimerId = null;
        remainingMs = 0;
        closeModal();
      }, remainingMs);

      scheduleCountdownTick();
    }

    function pauseCountdown() {
      if (isClosed || activeStartTime === null) {
        dialog.classList.add('is-paused');
        clearTimers();
        return;
      }
      const elapsed = Math.max(0, Date.now() - activeStartTime);
      remainingMs = Math.max(0, remainingMs - elapsed);
      activeStartTime = null;
      clearTimers();
      dialog.classList.add('is-paused');
      updateCountdownText();
    }

    function syncPauseState() {
      if (isClosed) return;
      if (isAnyPauseActive()) {
        if (activeStartTime !== null || closeTimerId !== null) {
          pauseCountdown();
        } else {
          dialog.classList.add('is-paused');
        }
      } else if (closeTimerId === null) {
        startTimers();
      }
    }

    function getFocusableInside() {
      const nodes = dialog.querySelectorAll(
        'button:not([disabled]):not([hidden]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      return Array.from(nodes).filter(el => !el.hidden);
    }

    function onMouseEnter() {
      if (isTouchInteraction) return;
      pauseReasons.hover = true;
      syncPauseState();
    }

    function onMouseLeave() {
      pauseReasons.hover = false;
      syncPauseState();
    }

    function onMouseDown() {
      if (isTouchInteraction) return;
      pauseReasons.press = true;
      syncPauseState();
    }

    function onDocumentMouseUp() {
      if (!pauseReasons.press) return;
      pauseReasons.press = false;
      syncPauseState();
    }

    function onTouchStart() {
      if (touchResetTimer !== null) {
        clearTimeout(touchResetTimer);
        touchResetTimer = null;
      }
      isTouchInteraction = true;
      pauseReasons.touch = true;
      syncPauseState();
    }

    function onTouchEnd() {
      pauseReasons.touch = false;
      syncPauseState();
      touchResetTimer = setTimeout(() => {
        isTouchInteraction = false;
        touchResetTimer = null;
      }, 500);
    }

    function onFocusIn() {
      if (isInitialFocus) return;
      pauseReasons.focus = true;
      syncPauseState();
    }

    function onFocusOut(e) {
      if (!e || !e.relatedTarget || !dialog.contains(e.relatedTarget)) {
        pauseReasons.focus = false;
        syncPauseState();
      }
    }

    function onVisibilityChange() {
      pauseReasons.hidden = Boolean(document.hidden);
      syncPauseState();
    }

    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (allowEscape) {
          closeModal();
        }
        return;
      }

      if (e.key === 'Tab') {
        pauseReasons.focus = true;
        syncPauseState();
        const focusables = getFocusableInside();
        if (focusables.length === 0) {
          e.preventDefault();
          isInitialFocus = true;
          dialog.focus();
          isInitialFocus = false;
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

    function closeModal() {
      if (isClosed) return;
      isClosed = true;
      clearTimers();
      if (touchResetTimer !== null) {
        clearTimeout(touchResetTimer);
        touchResetTimer = null;
      }
      dialog.removeEventListener('mouseenter', onMouseEnter);
      dialog.removeEventListener('mouseleave', onMouseLeave);
      dialog.removeEventListener('mousedown', onMouseDown);
      dialog.removeEventListener('touchstart', onTouchStart);
      dialog.removeEventListener('touchend', onTouchEnd);
      dialog.removeEventListener('touchcancel', onTouchEnd);
      dialog.removeEventListener('focusin', onFocusIn);
      dialog.removeEventListener('focusout', onFocusOut);
      document.removeEventListener('mouseup', onDocumentMouseUp, true);
      document.removeEventListener('visibilitychange', onVisibilityChange);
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

    dialog.addEventListener('mouseenter', onMouseEnter);
    dialog.addEventListener('mouseleave', onMouseLeave);
    dialog.addEventListener('mousedown', onMouseDown);
    dialog.addEventListener('touchstart', onTouchStart, { passive: true });
    dialog.addEventListener('touchend', onTouchEnd, { passive: true });
    dialog.addEventListener('touchcancel', onTouchEnd, { passive: true });
    dialog.addEventListener('focusin', onFocusIn);
    dialog.addEventListener('focusout', onFocusOut);
    document.addEventListener('mouseup', onDocumentMouseUp, true);
    document.addEventListener('visibilitychange', onVisibilityChange);
    document.addEventListener('keydown', onKeyDown, true);

    updateCountdownText();
    setBackgroundInert(backgroundTargets, true);
    document.body.classList.add('modal-open');
    document.body.appendChild(overlay);

    isInitialFocus = true;
    dialog.focus();
    isInitialFocus = false;

    syncPauseState();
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
    AUTO_CLOSE_SECONDS,
    ALLOW_ESCAPE,
    DAILY_QUOTE_STORAGE_KEY,
    getUtcDayInfo,
    selectDailyQuote,
    showDailyQuoteModal,
    initDailyQuote
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initDailyQuote());
  } else {
    initDailyQuote();
  }
})();
