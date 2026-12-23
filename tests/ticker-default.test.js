/**
 * Default Ticker Lookup gear and Enter-key finance search.
 * Run: node tests/ticker-default.test.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, '..', 'css/styles.css'), 'utf8');
const gsmodalSrc = fs.readFileSync(path.join(__dirname, '..', 'js/gsmodal.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(__dirname, '..', 'js/app.js'), 'utf8');
const configSrc = fs.readFileSync(path.join(__dirname, '..', 'js/config.js'), 'utf8');

const searchStart = html.indexOf('<div id="search-modal"');
const searchEnd = html.indexOf('<div id="ticker-default-modal"');
const searchHtml = html.slice(searchStart, searchEnd);
const googleAt = searchHtml.indexOf('aria-label="Google Financial"');
const gearAt = searchHtml.indexOf('id="ticker-default-gear"');
assert.ok(googleAt !== -1 && gearAt > googleAt, 'the gear sits to the right of the Google button');
assert.ok(searchHtml.includes('id="ticker-default-gear"') && searchHtml.includes('class="icon-settings"'), 'the gear button uses the Lucide settings gear');
assert.ok(!searchHtml.slice(searchHtml.indexOf('id="ticker-default-gear"'), searchHtml.indexOf('id="ticker-history-list"')).includes('fa-cog'), 'the gear button does not use the Font Awesome cog');
assert.ok(css.includes('grid-template-columns:repeat(3,minmax(0,1fr)) max-content max-content'), 'the notes button and gear stay to the right of the three finance buttons');
assert.ok(searchHtml.indexOf('aria-label="Google Financial"') < searchHtml.indexOf('id="ticker-notes-button"') && searchHtml.indexOf('id="ticker-notes-button"') < searchHtml.indexOf('id="ticker-default-gear"'), 'the notes button sits between Google and the gear');

const modalHtml = html.slice(searchEnd, html.indexOf('<div id="color-theme-modal"'));
assert.ok(modalHtml.includes('Default Ticker Lookup:'), 'the modal asks Default Ticker Lookup:');
assert.ok(modalHtml.includes('id="ticker-default-modal-title"') && modalHtml.includes('ui-modal__title-icon icon-settings'), 'the Default Ticker Lookup title starts with the Lucide gear');
assert.ok(modalHtml.includes('id="ticker-default-yahoo"') && modalHtml.includes('>Yahoo<'), 'Yahoo is a radio option');
assert.ok(modalHtml.includes('id="ticker-default-finviz"') && modalHtml.includes('>Finviz<'), 'Finviz is a radio option');
assert.ok(modalHtml.includes('id="ticker-default-google"') && modalHtml.includes('>Google<'), 'Google is a radio option');
assert.ok(/id="ticker-default-yahoo"[^>]*checked/.test(modalHtml), 'Yahoo is the default radio');
assert.ok(modalHtml.indexOf('ticker-default-yahoo') < modalHtml.indexOf('ticker-default-finviz'), 'Yahoo is listed above Finviz');
assert.ok(modalHtml.indexOf('ticker-default-finviz') < modalHtml.indexOf('ticker-default-google'), 'Finviz is listed above Google');
assert.ok(css.includes('.ticker-default-modal__options .settings-modal__check-label{font-size:1rem}'), 'Yahoo, Finviz, and Google use 1rem');
assert.ok(configSrc.indexOf("'ticker-default-modal'") < configSrc.indexOf("'search-modal'"), 'Escape closes the default modal before Search');
assert.ok(appSrc.includes("readDefaultTickerLookup"), 'Enter uses the saved default finance search');

function makeEl(id, extra) {
    const listeners = {};
    const el = Object.assign({
        id: id,
        value: '',
        checked: false,
        dataset: {},
        attrs: {},
        focused: false,
        focus: function () { this.focused = true; },
        getAttribute: function (name) { return this.attrs[name] == null ? null : this.attrs[name]; },
        setAttribute: function (name, value) { this.attrs[name] = String(value); },
        addEventListener: function (type, fn) {
            if (!listeners[type]) listeners[type] = [];
            listeners[type].push(fn);
        },
        dispatch: function (type, event) {
            (listeners[type] || []).forEach(function (fn) { fn(event || { preventDefault: function () {}, key: '' }); });
        }
    }, extra || {});
    return el;
}

function loadDefault(seed) {
    const store = {};
    if (seed) store.startpage_ticker_lookup_default = seed;
    const radios = [
        makeEl('ticker-default-yahoo', { value: 'yahoo', checked: true }),
        makeEl('ticker-default-finviz', { value: 'finviz' }),
        makeEl('ticker-default-google', { value: 'google' })
    ];
    const elements = {
        'ticker-default-gear': makeEl('ticker-default-gear'),
        'ticker-default-yahoo': radios[0],
        'ticker-default-finviz': radios[1],
        'ticker-default-google': radios[2],
        'ticker-default-modal': makeEl('ticker-default-modal'),
        'ticker-lookup-input': makeEl('ticker-lookup-input'),
        'ticker-lookup-form': makeEl('ticker-lookup-form'),
        'search-modal-form': makeEl('search-modal-form'),
        'search-modal-input': makeEl('search-modal-input'),
        'search-modal': makeEl('search-modal'),
        'ticker-history-toggle': makeEl('ticker-history-toggle'),
        'ticker-history-list': makeEl('ticker-history-list', { hidden: true })
    };
    const opened = [];
    const context = {
        document: {
            readyState: 'loading',
            addEventListener: function () {},
            getElementById: function (id) { return elements[id] || null; },
            querySelectorAll: function (selector) {
                return selector === 'input[name="ticker-default-lookup"]' ? radios : [];
            },
            querySelector: function () { return null; }
        },
        window: {},
        localStorage: {
            getItem: function (key) { return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null; },
            setItem: function (key, value) { store[key] = String(value); }
        },
        console: console,
        encodeURIComponent: encodeURIComponent,
        setTimeout: function () {},
        setInterval: function () { return 0; },
        clearTimeout: function () {},
        clearInterval: function () {},
        openUiModal: function () {},
        closeUiModal: function () {},
        openExternalUrl: function (url) { opened.push(url); },
        restoreLinkSearchFocus: function () {}
    };
    context.window.document = context.document;
    context.window.addEventListener = function () {};
    vm.createContext(context);
    vm.runInContext(gsmodalSrc, context, { filename: 'js/gsmodal.js' });
    vm.runInContext(appSrc.replace(/^window\.\w+ = \w+;$/gm, ''), context, { filename: 'js/app.js' });
    context.bindTickerDefaultLookup();
    context.setupSearchModalForm();
    return { context: context, elements: elements, radios: radios, store: store, opened: opened };
}

const fresh = loadDefault();
assert.strictEqual(fresh.context.readDefaultTickerLookup(), 'yahoo', 'missing storage defaults to Yahoo');
assert.strictEqual(fresh.radios[0].checked, true, 'Yahoo starts selected');

fresh.radios[1].checked = true;
fresh.radios[0].checked = false;
fresh.radios[1].dispatch('change', { target: fresh.radios[1] });
assert.strictEqual(fresh.store.startpage_ticker_lookup_default, 'finviz', 'choosing Finviz saves the default');
assert.strictEqual(fresh.context.readDefaultTickerLookup(), 'finviz');

fresh.elements['ticker-lookup-input'].value = 'msft';
fresh.elements['ticker-lookup-input'].dispatch('keydown', { key: 'Enter', preventDefault: function () {} });
assert.strictEqual(fresh.opened.length, 1);
assert.strictEqual(fresh.opened[0], 'https://finviz.com/stock?t=MSFT', 'Enter opens the saved default finance search');

fresh.opened.length = 0;
fresh.elements['ticker-lookup-form'].dispatch('submit', {
    submitter: { value: 'yahoo' },
    preventDefault: function () {}
});
assert.strictEqual(fresh.opened[0], 'https://finance.yahoo.com/quote/MSFT', 'the Yahoo button still opens Yahoo');

const google = loadDefault('google');
assert.strictEqual(google.radios[2].checked, true, 'a saved Google default checks Google');
google.elements['ticker-lookup-input'].value = 'AAPL';
google.elements['ticker-lookup-input'].dispatch('keydown', { key: 'Enter', preventDefault: function () {} });
assert.ok(google.opened[0].indexOf('https://www.google.com/search?') === 0, 'Enter opens Google when Google is the default');

const invalid = loadDefault('nasdaq');
assert.strictEqual(invalid.context.readDefaultTickerLookup(), 'yahoo', 'an unknown saved value falls back to Yahoo');

console.log('ticker-default.test.js: ok');
