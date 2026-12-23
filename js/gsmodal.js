var TICKER_HISTORY_KEY = 'startpage_ticker_history';
var TICKER_HISTORY_MAX = 10;

function readTickerHistory() {
    try {
        var raw = localStorage.getItem(TICKER_HISTORY_KEY);
        var parsed = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(parsed)) return [];
        return parsed.map(function (item) {
            return String(item || '').trim().toUpperCase();
        }).filter(Boolean).slice(0, TICKER_HISTORY_MAX);
    } catch (e) {
        return [];
    }
}

function rememberTickerLookup(ticker) {
    var symbol = String(ticker || '').trim().toUpperCase();
    if (!symbol) return;
    var next = [symbol].concat(readTickerHistory().filter(function (item) {
        return item !== symbol;
    })).slice(0, TICKER_HISTORY_MAX);
    try {
        localStorage.setItem(TICKER_HISTORY_KEY, JSON.stringify(next));
    } catch (e) { /* ignore quota / private mode */ }
}

function renderTickerHistoryList() {
    var list = document.getElementById('ticker-history-list');
    if (!list) return;
    var items = readTickerHistory();
    list.innerHTML = '';
    items.forEach(function (symbol) {
        var option = document.createElement('button');
        option.type = 'button';
        option.className = 'search-modal__ticker-history-option';
        option.setAttribute('role', 'option');
        option.setAttribute('data-ticker', symbol);
        option.textContent = symbol;
        option.addEventListener('click', function () {
            applyTickerHistoryChoice(symbol);
        });
        list.appendChild(option);
    });
}

function positionTickerHistoryList() {
    var list = document.getElementById('ticker-history-list');
    var title = document.getElementById('ticker-lookup-title');
    var panel = typeof document.querySelector === 'function'
        ? document.querySelector('#search-modal .search-modal__panel')
        : null;
    if (!list || list.hidden || !title || !panel) return;
    if (typeof title.getBoundingClientRect !== 'function' || typeof panel.getBoundingClientRect !== 'function') return;
    var titleRect = title.getBoundingClientRect();
    var panelRect = panel.getBoundingClientRect();
    var borderTop = panel.clientTop || 0;
    list.style.top = (titleRect.bottom - panelRect.top - borderTop) + 'px';
    list.style.left = 'auto';
    list.style.right = '1rem';
}

function setTickerHistoryExpanded(open) {
    var list = document.getElementById('ticker-history-list');
    var toggle = document.getElementById('ticker-history-toggle');
    if (open) renderTickerHistoryList();
    if (list) list.hidden = !open;
    if (toggle) {
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        toggle.title = open ? 'Hide last 10 tickers' : 'Show last 10 tickers';
    }
    if (open) positionTickerHistoryList();
}

function applyTickerHistoryChoice(symbol) {
    var input = document.getElementById('ticker-lookup-input');
    var ticker = String(symbol || '').trim().toUpperCase();
    if (!input || !ticker) return;
    input.value = ticker;
    input.focus();
    setTickerHistoryExpanded(false);
}

function bindTickerHistory() {
    var toggle = document.getElementById('ticker-history-toggle');
    var list = document.getElementById('ticker-history-list');
    if (toggle && toggle.getAttribute('data-history-bound') !== '1') {
        toggle.setAttribute('data-history-bound', '1');
        toggle.addEventListener('click', function (event) {
            event.preventDefault();
            setTickerHistoryExpanded(toggle.getAttribute('aria-expanded') !== 'true');
        });
    }
    if (list && list.getAttribute('data-history-bound') !== '1') {
        list.setAttribute('data-history-bound', '1');
    }
    if (typeof window !== 'undefined' && window.addEventListener && window.__tickerHistoryResizeBound !== '1') {
        window.__tickerHistoryResizeBound = '1';
        window.addEventListener('resize', function () {
            positionTickerHistoryList();
        });
    }
}

function openSearchModal() {
    const modal = document.getElementById('search-modal');
    const input = document.getElementById('search-modal-input');

    if (!modal || !input) return;

    openUiModal('search-modal');
    bindTickerHistory();
    setTickerHistoryExpanded(false);

    input.value = '';
    var ticker = document.getElementById('ticker-lookup-input');
    if (ticker) ticker.value = '';
    setTimeout(() => {
        input.focus();
    }, 50);
}

function closeSearchModal() {
    setTickerHistoryExpanded(false);
    closeUiModal('search-modal');
    restoreLinkSearchFocus();
}

function clearSearchModalField(inputId) {
    var input = document.getElementById(inputId);
    if (!input) return;
    input.value = '';
    input.focus();
}
