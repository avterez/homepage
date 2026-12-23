/**
 * Notes button and modal on the Search modal ticker row.
 * Run: node tests/ticker-notes.test.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, '..', 'css/styles.css'), 'utf8');
const lucide = fs.readFileSync(path.join(__dirname, '..', 'css/lucide/lucide.css'), 'utf8');
const gsmodalSrc = fs.readFileSync(path.join(__dirname, '..', 'js/gsmodal.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(__dirname, '..', 'js/app.js'), 'utf8');
const configSrc = fs.readFileSync(path.join(__dirname, '..', 'js/config.js'), 'utf8');

const searchStart = html.indexOf('<div id="search-modal"');
const searchEnd = html.indexOf('<div id="ticker-default-modal"');
const searchHtml = html.slice(searchStart, searchEnd);
const googleAt = searchHtml.indexOf('aria-label="Google Financial"');
const notesAt = searchHtml.indexOf('id="ticker-notes-button"');
const gearAt = searchHtml.indexOf('id="ticker-default-gear"');
assert.ok(googleAt !== -1 && notesAt > googleAt && gearAt > notesAt, 'the notes button sits between Google and the gear');
assert.ok(searchHtml.includes('class="icon-notebook-pen"'), 'the notes button uses the Lucide notebook-pen icon');
assert.ok(lucide.includes('.icon-notebook-pen::before { content: "\\e596"; }'), 'notebook-pen is in the Lucide font stylesheet');

const notesStart = html.indexOf('<div id="ticker-notes-modal"');
const notesHtml = html.slice(notesStart, html.indexOf('<div id="color-theme-modal"'));
assert.ok(notesHtml.includes('icon-notebook-pen') && notesHtml.includes('Notes:'), 'the notes modal title is the notebook-pen icon and Notes:');
assert.ok(notesHtml.includes('id="ticker-notes-input"') && notesHtml.includes('<textarea'), 'the notes modal body is a text box');
assert.ok(notesHtml.includes('ui-modal--top'), 'the notes modal uses the top placement');
assert.ok(configSrc.indexOf("'ticker-notes-modal'") < configSrc.indexOf("'search-modal'"), 'Escape closes Notes before Search');
assert.ok(appSrc.includes("'ticker-notes-modal': closeTickerNotesModal"), 'Escape uses the notes close handler');
assert.ok(css.includes('#ticker-notes-modal.is-open{z-index:220}'), 'the notes modal opens above Search');
assert.ok(css.includes('.ticker-notes-modal.ui-modal--top{align-items:flex-start;padding-top:5vh}'), 'the notes modal starts at the 5% vertical mark');

function makeEl(id, extra) {
    const listeners = {};
    const el = Object.assign({
        id: id,
        value: '',
        attrs: {},
        getAttribute: function (name) { return this.attrs[name] == null ? null : this.attrs[name]; },
        setAttribute: function (name, value) { this.attrs[name] = String(value); },
        addEventListener: function (type, fn) {
            if (!listeners[type]) listeners[type] = [];
            listeners[type].push(fn);
        },
        dispatch: function (type, event) {
            (listeners[type] || []).forEach(function (fn) { fn(event || { preventDefault: function () {} }); });
        },
        focus: function () { this.focused = true; }
    }, extra || {});
    return el;
}

function loadNotes(seed) {
    const store = {};
    if (seed != null) store.startpage_ticker_notes = seed;
    const opened = [];
    const elements = {
        'ticker-notes-button': makeEl('ticker-notes-button'),
        'ticker-notes-input': makeEl('ticker-notes-input'),
        'ticker-notes-modal': makeEl('ticker-notes-modal'),
        'ticker-history-list': makeEl('ticker-history-list', { hidden: true }),
        'ticker-history-toggle': makeEl('ticker-history-toggle', { attrs: { 'aria-expanded': 'false' } })
    };
    const context = {
        document: {
            getElementById: function (id) { return elements[id] || null; }
        },
        localStorage: {
            getItem: function (key) { return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null; },
            setItem: function (key, value) { store[key] = String(value); }
        },
        openUiModal: function (id) { opened.push(id); },
        closeUiModal: function () {}
    };
    vm.createContext(context);
    vm.runInContext(gsmodalSrc, context);
    context.bindTickerNotes();
    return { context: context, elements: elements, store: store, opened: opened };
}

const loaded = loadNotes('Watch NVDA');
loaded.elements['ticker-notes-button'].dispatch('click', { preventDefault: function () {} });
assert.deepStrictEqual(loaded.opened, ['ticker-notes-modal'], 'the notes button opens the Notes modal');
assert.strictEqual(loaded.elements['ticker-notes-input'].value, 'Watch NVDA', 'opening Notes restores the saved text');
assert.strictEqual(loaded.elements['ticker-notes-input'].focused, true, 'opening Notes focuses the text box');

loaded.elements['ticker-notes-input'].value = 'Earnings next week';
loaded.elements['ticker-notes-input'].dispatch('input');
assert.strictEqual(loaded.store.startpage_ticker_notes, 'Earnings next week', 'typing in the notes box saves the text');

loaded.context.closeTickerNotesModal();
assert.strictEqual(loaded.store.startpage_ticker_notes, 'Earnings next week', 'closing Notes keeps the saved text');

console.log('ticker-notes.test.js: ok');
