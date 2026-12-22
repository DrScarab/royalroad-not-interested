// ==UserScript==
// @name         Royal Road - Not Interested on Search Results
// @namespace    https://github.com/DrScarab/royalroad-not-interested
// @version      1.0.1
// @description  Adds a "Not Interested" button to Royal Road search results so you can hide a fiction without opening it.
// @author       DrScarab
// @license      LicenseRef-MITNC-1.0
// @homepageURL  https://github.com/DrScarab/royalroad-not-interested
// @supportURL   https://github.com/DrScarab/royalroad-not-interested/issues
// @updateURL    https://raw.githubusercontent.com/DrScarab/royalroad-not-interested/main/royalroad-not-interested.user.js
// @downloadURL  https://raw.githubusercontent.com/DrScarab/royalroad-not-interested/main/royalroad-not-interested.user.js
// @match        https://www.royalroad.com/fictions/search*
// @icon         https://www.royalroad.com/favicon.ico
// @noframes
// @grant        GM_addStyle
// @run-at       document-idle
// ==/UserScript==

(function () {
    'use strict';

    const BTN_CLASS = 'rr-ni-btn';

    const CSS = [
        '.rr-ni-btn { cursor: pointer; }',
        '.rr-ni-btn:disabled { cursor: not-allowed; }',
        '.rr-ni-btn > span { transition: filter .15s ease; }'
    ].join('\n');

    if (typeof GM_addStyle === 'function') {
        GM_addStyle(CSS);
    } else {
        const style = document.createElement('style');
        style.textContent = CSS;
        (document.head || document.documentElement).appendChild(style);
    }

    const INNER_CLASS = [
        'inline-flex', 'items-center', 'justify-center', 'gap-2', 'cursor-pointer',
        'whitespace-nowrap', 'rounded-theme', 'tracking-wide', 'text-center',
        'active:opacity-100', 'group-disabled/btn:opacity-55',
        'group-disabled/btn:cursor-not-allowed', 'no-underline', 'transform',
        'active:scale-90', 'motion-reduce:transition-none', 'transition-all',
        'duration-150', 'grow', 'bg-secondary', 'text-on-secondary',
        'hover:brightness-110', 'hover:text-on-surface-strong', 'hover:shadow-md',
        'group-focus-visible/btn:ring-2', 'group-focus-visible/btn:ring-secondary',
        'group-focus-visible/btn:ring-offset-2', 'group-focus-visible/btn:outline-none',
        'px-3', 'py-2', 'text-sm', 'font-normal'
    ].join(' ');

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------

    function getToken() {
        const input = document.querySelector('input[name="__RequestVerificationToken"]');
        return input ? input.value : null;
    }

    function fictionIdFromCard(card) {
        const btn = card.querySelector('button[data-fiction-id]');
        if (btn) return btn.getAttribute('data-fiction-id');
        const link = card.querySelector('a[href*="/fiction/"]');
        if (link) {
            const m = link.getAttribute('href').match(/\/fiction\/(\d+)/);
            if (m) return m[1];
        }
        return null;
    }

    function setNotInterested(fictionId, mark) {
        const token = getToken();
        const fd = new FormData();
        if (token) fd.append('__RequestVerificationToken', token);
        fd.append('type', 'hide');
        fd.append('mark', String(mark));

        return fetch('/fictions/setbookmark/' + fictionId, {
            method: 'POST',
            body: fd,
            credentials: 'same-origin',
            headers: { 'X-Requested-With': 'XMLHttpRequest' }
        });
    }

    // ---------------------------------------------------------------------
    // Toast with Undo
    // ---------------------------------------------------------------------

    let toastHost = null;

    function ensureToastHost() {
        if (toastHost && document.body.contains(toastHost)) return toastHost;
        toastHost = document.createElement('div');
        toastHost.id = 'rr-ni-toast-host';
        toastHost.style.cssText = [
            'position:fixed', 'right:16px', 'bottom:16px', 'z-index:2147483647',
            'display:flex', 'flex-direction:column', 'gap:8px', 'max-width:340px',
            'pointer-events:none'
        ].join(';');
        document.body.appendChild(toastHost);
        return toastHost;
    }

    function showToast(message, onUndo) {
        const host = ensureToastHost();
        const toast = document.createElement('div');
        toast.style.cssText = [
            'pointer-events:auto', 'display:flex', 'align-items:center', 'gap:12px',
            'background:var(--color-surface-alt,#2a2a35)', 'color:var(--color-on-surface,#eaeaea)',
            'border:1px solid rgba(128,128,128,.35)', 'border-radius:8px',
            'padding:10px 12px', 'font-size:14px', 'box-shadow:0 6px 24px rgba(0,0,0,.35)',
            'opacity:0', 'transform:translateY(8px)', 'transition:opacity .18s ease, transform .18s ease'
        ].join(';');

        const text = document.createElement('span');
        text.textContent = message;
        text.style.cssText = 'flex:1;line-height:1.3';
        toast.appendChild(text);

        if (typeof onUndo === 'function') {
            const undo = document.createElement('button');
            undo.type = 'button';
            undo.textContent = 'Undo';
            undo.style.cssText = [
                'cursor:pointer', 'background:transparent', 'border:0',
                'color:var(--color-primary,#7c9cff)', 'font-weight:600',
                'font-size:14px', 'padding:2px 4px'
            ].join(';');
            undo.addEventListener('click', function () {
                dismiss();
                onUndo();
            });
            toast.appendChild(undo);
        }

        host.appendChild(toast);
        requestAnimationFrame(function () {
            toast.style.opacity = '1';
            toast.style.transform = 'translateY(0)';
        });

        const timer = setTimeout(dismiss, 7000);

        function dismiss() {
            clearTimeout(timer);
            if (!toast.parentNode) return;
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(8px)';
            setTimeout(function () { toast.remove(); }, 200);
        }

        return dismiss;
    }

    // ---------------------------------------------------------------------
    // Button + card handling
    // ---------------------------------------------------------------------

    function buildButton(fictionId) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'inline-flex group/btn focus-visible:outline-none md:w-fit w-full ' + BTN_CLASS;
        button.setAttribute('data-rr-ni-id', fictionId);
        button.setAttribute('title', 'Mark as Not Interested');
        button.setAttribute('tabindex', '0');

        const span = document.createElement('span');
        span.className = INNER_CLASS;
        span.innerHTML = '<i class="far fa-eye-slash"></i> Not Interested';
        button.appendChild(span);

        return button;
    }

    function collapseCard(card) {
        card.style.overflow = 'hidden';
        card.style.transition = 'max-height .25s ease, opacity .25s ease, margin .25s ease';
        card.style.maxHeight = card.scrollHeight + 'px';
        // force reflow so the transition has a starting value
        void card.offsetHeight;
        card.style.maxHeight = '0px';
        card.style.opacity = '0';
        card.style.marginTop = '0';
        card.style.marginBottom = '0';
        setTimeout(function () { card.style.display = 'none'; }, 260);
    }

    function restoreCard(card) {
        card.style.display = '';
        card.style.maxHeight = '';
        card.style.opacity = '';
        card.style.marginTop = '';
        card.style.marginBottom = '';
    }

    async function handleClick(event) {
        event.preventDefault();
        event.stopPropagation();

        const button = event.currentTarget;
        if (button.disabled) return;

        const fictionId = button.getAttribute('data-rr-ni-id');
        const card = button.closest('.fiction-card-expanded') || button.closest('.rr-paginate-item');
        if (!fictionId || !card) return;

        const span = button.querySelector('span');
        const original = span.innerHTML;
        button.disabled = true;
        span.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Hiding\u2026';

        try {
            const response = await setNotInterested(fictionId, true);

            const loginUrl = '/account/login?returnUrl=' + encodeURIComponent(window.location.pathname + window.location.search);
            if (response.status === 401 || (response.redirected && /\/account\/login/i.test(response.url))) {
                window.location.href = loginUrl;
                return;
            }
            if (!response.ok) throw new Error('HTTP ' + response.status);

            const title = (card.querySelector('h2') || {}).textContent || 'Fiction';
            collapseCard(card);

            showToast('Marked as Not Interested: ' + title.trim(), async function () {
                restoreCard(card);
                span.innerHTML = original;
                button.disabled = false;
                try {
                    const undoResponse = await setNotInterested(fictionId, false);
                    if (!undoResponse.ok) throw new Error('HTTP ' + undoResponse.status);
                    showToast('Removed from Not Interested.');
                } catch (e) {
                    console.error('[RR Not Interested] undo failed', e);
                    showToast('Could not undo. Please try again.');
                }
            });
        } catch (error) {
            console.error('[RR Not Interested]', error);
            span.innerHTML = original;
            button.disabled = false;
            showToast('Failed to update. Please try again.');
        }
    }

    function enhanceCard(card) {
        if (card.hasAttribute('data-rr-ni-enhanced')) return;
        const fictionId = fictionIdFromCard(card);
        if (!fictionId) return;
        card.setAttribute('data-rr-ni-enhanced', '1');

        // Put a button next to every "Preview" button (desktop + mobile layouts).
        const previewButtons = card.querySelectorAll('button[data-fiction-id]');
        previewButtons.forEach(function (preview) {
            const container = preview.parentElement;
            if (!container || container.querySelector('.' + BTN_CLASS)) return;
            const button = buildButton(fictionId);
            button.addEventListener('click', handleClick);
            container.appendChild(button);
        });

        // Fallback: if the card had no Preview button, drop one in a sensible spot.
        if (previewButtons.length === 0) {
            const titleLink = card.querySelector('h2');
            if (titleLink) {
                const wrapper = document.createElement('div');
                wrapper.className = 'flex gap-2 mt-1.5';
                const button = buildButton(fictionId);
                button.addEventListener('click', handleClick);
                wrapper.appendChild(button);
                titleLink.parentElement.appendChild(wrapper);
            }
        }
    }

    function enhanceAll(root) {
        (root || document).querySelectorAll('.fiction-card-expanded').forEach(enhanceCard);
    }

    // ---------------------------------------------------------------------
    // Bootstrap + watch for dynamically loaded results
    // ---------------------------------------------------------------------

    enhanceAll();

    const observer = new MutationObserver(function (mutations) {
        let dirty = false;
        for (const m of mutations) {
            if (m.addedNodes && m.addedNodes.length) { dirty = true; break; }
        }
        if (dirty) enhanceAll();
    });

    function startObserver() {
        if (!document.body) return;
        observer.observe(document.body, { childList: true, subtree: true });
    }

    if (document.body) {
        startObserver();
    } else {
        document.addEventListener('DOMContentLoaded', startObserver);
    }

    // Re-run when the SPA/history navigation changes the URL.
    let lastHref = location.href;
    setInterval(function () {
        if (location.href !== lastHref) {
            lastHref = location.href;
            setTimeout(function () { enhanceAll(); }, 300);
        }
    }, 500);
})();
