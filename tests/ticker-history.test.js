/**
 * Last 10 ticker history in the Search modal.
 * Run: node tests/ticker-history.test.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const gsmodalSrc = fs.readFileSync(path.join(__dirname, '..', 'js/gsmodal.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(__dirname, '..', 'js/app.js'), 'utf8');

const searchStart = html.indexOf('<div id="search-modal"');
const searchEnd = html.indexOf('<div id="color-theme-modal"');
const searchHtml = html.slice(searchStart, searchEnd);
const titleAt = searchHtml.indexOf('id="ticker-lookup-title"');
const titleHtml = searchHtml.slice(titleAt, searchHtml.indexOf('</h4>', titleAt));
assert.ok(titleHtml.includes('>Ticker Lookup<'), 'the ticker title still reads Ticker Lookup');
assert.ok(titleHtml.includes('>Last 10<'), 'Last 10 is on the Ticker Lookup title row');
assert.ok(titleHtml.includes('search-modal__ticker-history-chevron--down'), 'Last 10 uses the same down chevron as Position');
assert.ok(titleHtml.includes('id="ticker-history-toggle"'), 'the Last 10 control is a toggle');
assert.ok(
    /id="ticker-history-list"[\s\S]*role="listbox"[\s\S]*hidden/.test(searchHtml),
    'the Last 10 listbox starts hidden'
);
assert.ok(appSrc.includes('rememberTickerLookup(ticker)'), 'a ticker lookup records the symbol');
assert.ok(gsmodalSrc.includes('positionTickerHistoryList'), 'opening Last 10 positions the listbox');
const css = fs.readFileSync(path.join(__dirname, '..', 'css/styles.css'), 'utf8');
assert.ok(css.includes('.search-modal__ticker-history-list{display:flex;flex-direction:column;position:absolute;right:1rem;left:auto;'), 'the listbox is absolutely positioned 1rem from the Search modal right border');
assert.ok(css.includes('width:max-content'), 'the listbox is only as wide as its content');
assert.ok(css.includes('padding:0.15rem 1.5rem'), 'each ticker has 0.15rem vertical padding and 1.5rem spacing on both sides');
assert.ok(css.includes('margin:0 0 0 1.25rem'), 'the remove x sits 1.25rem to the right of the ticker');
assert.ok(gsmodalSrc.includes('forgetTickerLookup'), 'clicking the x removes the ticker from history');
assert.ok(gsmodalSrc.includes('launchTickerLookup'), 'choosing a ticker runs the selected default lookup');

function makeEl(id, extra) {
    const listeners = {};
    const el = Object.assign({
        id: id,
        value: '',
        hidden: false,
        innerHTML: '',
        size: 1,
        attrs: {},
        children: [],
        textContent: '',
        focused: false,
        focus: function () { this.focused = true; },
        getAttribute: function (name) { return this.attrs[name] == null ? null : this.attrs[name]; },
        setAttribute: function (name, value) { this.attrs[name] = String(value); },
        addEventListener: function (type, fn) {
            if (!listeners[type]) listeners[type] = [];
            listeners[type].push(fn);
        },
        dispatch: function (type, event) {
            (listeners[type] || []).forEach(function (fn) { fn(event || { preventDefault: function () {} }); });
        },
        appendChild: function (child) { this.children.push(child); },
        click: function () { this.dispatch('click'); }
    }, extra || {});
    Object.defineProperty(el, 'innerHTML', {
        get: function () { return this._html || ''; },
        set: function (value) {
            this._html = String(value);
            if (value === '') this.children = [];
        }
    });
    return el;
}

function loadHistory(seed) {
    const store = {};
    if (seed) store.startpage_ticker_history = JSON.stringify(seed);
    store.startpage_ticker_lookup_default = 'finviz';
    const elements = {
        'search-modal': makeEl('search-modal'),
        'search-modal-input': makeEl('search-modal-input'),
        'ticker-lookup-input': makeEl('ticker-lookup-input'),
        'ticker-history-toggle': makeEl('ticker-history-toggle', { attrs: { 'aria-expanded': 'false' } }),
        'ticker-history-list': makeEl('ticker-history-list', { hidden: true })
    };
    const context = {
        document: {
            getElementById: function (id) { return elements[id] || null; },
            createElement: function (tag) { return makeEl(tag); }
        },
        localStorage: {
            getItem: function (key) { return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null; },
            setItem: function (key, value) { store[key] = String(value); }
        },
        openUiModal: function () {},
        closeUiModal: function () {},
        restoreLinkSearchFocus: function () {},
        setTimeout: function (fn) { fn(); },
        launchTickerLookup: function (which) { context.launched = (context.launched || []).concat([which]); }
    };
    vm.createContext(context);
    vm.runInContext(gsmodalSrc, context);
    return { context: context, elements: elements, store: store };
}

function historyChoice(list, index) {
    return list.children[index].children[0];
}

function historyRemove(list, index) {
    return list.children[index].children[1];
}

const loaded = loadHistory(['MSFT', 'AAPL']);
loaded.context.rememberTickerLookup('  aapl  ');
assert.deepStrictEqual(JSON.parse(loaded.store.startpage_ticker_history), ['AAPL', 'MSFT']);

for (let i = 1; i <= 11; i += 1) {
    loaded.context.rememberTickerLookup('T' + i);
}
const capped = JSON.parse(loaded.store.startpage_ticker_history);
assert.strictEqual(capped.length, 10, 'history keeps only the last 10 tickers');
assert.strictEqual(capped[0], 'T11');
assert.strictEqual(capped[9], 'T2');

loaded.context.openSearchModal();
assert.strictEqual(loaded.elements['ticker-history-list'].hidden, true, 'opening Search hides the listbox');
assert.strictEqual(loaded.elements['ticker-history-toggle'].getAttribute('aria-expanded'), 'false');

loaded.elements['ticker-history-toggle'].dispatch('click');
assert.strictEqual(loaded.elements['ticker-history-list'].hidden, false, 'the down arrow shows the listbox');
assert.strictEqual(loaded.elements['ticker-history-toggle'].getAttribute('aria-expanded'), 'true');
assert.strictEqual(loaded.elements['ticker-history-list'].children.length, 10);
assert.strictEqual(historyChoice(loaded.elements['ticker-history-list'], 0).textContent, 'T11');
assert.strictEqual(loaded.elements['ticker-history-list'].children[0].getAttribute('data-ticker'), 'T11');
assert.strictEqual(historyRemove(loaded.elements['ticker-history-list'], 0).children[0].className, 'fa-solid fa-times', 'each ticker remove control uses the same x as the close button');
assert.ok(css.includes('.search-modal__ticker-history-remove{margin:0 0 0 1.25rem;padding:0;border:0;background:transparent;color:var(--color-muted)'), 'the remove x uses the close button color');
assert.ok(css.includes('.search-modal__ticker-history-remove i{font-size:1rem;line-height:1.4rem}'), 'the Last 10 remove x is 1rem');
assert.ok(css.includes('.ui-modal__close i,.attribution-modal__icon,.sync-modal__icon i{font-size:1.25rem;line-height:1.75rem}'), 'the modal close x stays 1.25rem');

historyChoice(loaded.elements['ticker-history-list'], 0).click();
assert.strictEqual(loaded.elements['ticker-lookup-input'].value, 'T11');
assert.strictEqual(loaded.elements['ticker-history-list'].hidden, true, 'choosing a ticker closes the listbox');
assert.deepStrictEqual(loaded.context.launched, ['finviz'], 'choosing a ticker runs the selected default lookup');

const one = loadHistory(['AAPL']);
one.context.setTickerHistoryExpanded(true);
assert.strictEqual(one.elements['ticker-history-list'].hidden, false);
assert.strictEqual(one.elements['ticker-history-list'].children.length, 1, 'one stored ticker still renders as a listbox option');
historyChoice(one.elements['ticker-history-list'], 0).click();
assert.strictEqual(one.elements['ticker-lookup-input'].value, 'AAPL', 'clicking the only ticker fills the field');
assert.strictEqual(one.elements['ticker-history-list'].hidden, true);

const removable = loadHistory(['MSFT', 'AAPL', 'NVDA']);
removable.context.setTickerHistoryExpanded(true);
historyRemove(removable.elements['ticker-history-list'], 1).click();
assert.deepStrictEqual(JSON.parse(removable.store.startpage_ticker_history), ['MSFT', 'NVDA'], 'clicking x removes that ticker');
assert.strictEqual(removable.elements['ticker-history-list'].children.length, 2);
assert.strictEqual(historyChoice(removable.elements['ticker-history-list'], 1).textContent, 'NVDA');
assert.strictEqual(removable.elements['ticker-lookup-input'].value, '', 'removing a ticker does not fill the field');
assert.strictEqual(removable.elements['ticker-history-list'].hidden, false, 'removing a ticker leaves the listbox open');
assert.ok(!removable.context.launched, 'removing a ticker does not run a lookup');

const dismissed = loadHistory(['MSFT', 'AAPL']);
dismissed.context.openSearchModal();
dismissed.context.setTickerHistoryExpanded(true);
assert.strictEqual(dismissed.elements['ticker-history-list'].hidden, false);
dismissed.elements['search-modal'].dispatch('click', { target: dismissed.elements['ticker-history-list'] });
assert.strictEqual(dismissed.elements['ticker-history-list'].hidden, false, 'clicking the Last 10 list leaves it open');
dismissed.elements['search-modal'].dispatch('click', { target: dismissed.elements['ticker-history-toggle'] });
assert.strictEqual(dismissed.elements['ticker-history-list'].hidden, false, 'clicking Last 10 does not dismiss through the modal handler');
dismissed.elements['search-modal'].dispatch('click', { target: dismissed.elements['search-modal-input'] });
assert.strictEqual(dismissed.elements['ticker-history-list'].hidden, true, 'clicking elsewhere on the Search modal hides the Last 10 list');
assert.strictEqual(dismissed.elements['ticker-history-toggle'].getAttribute('aria-expanded'), 'false');
assert.strictEqual(dismissed.elements['ticker-lookup-input'].value, '', 'dismissing the list does not fill the ticker field');

loaded.context.rememberTickerLookup('');
assert.strictEqual(JSON.parse(loaded.store.startpage_ticker_history).length, 10, 'a blank ticker is not stored');

console.log('ticker-history.test.js: ok');
