/* DCG-LIFE-001 댕냥 생활백과 — 클라이언트 검색·필터 (외부 API·트래킹 없음)
 * 검색 인덱스(search-index-{lang}.json)는 검색 입력을 처음 만질 때만 지연 로드한다. */
(function () {
  'use strict';

  var cfgEl = document.getElementById('app-config');
  var list = document.getElementById('cards');
  if (!cfgEl || !list) return;

  var cfg;
  try { cfg = JSON.parse(cfgEl.textContent); } catch (e) { return; }
  if (!cfg || !cfg.strings) return;

  var cards = Array.prototype.slice.call(list.querySelectorAll('li.card'));
  var input = document.getElementById('q');
  var searchBox = input ? input.closest('.search-box') : null;
  var clearBtn = document.getElementById('q-clear');
  var countEl = document.getElementById('result-count');
  var emptyEl = document.getElementById('empty-state');
  var speciesChips = Array.prototype.slice.call(document.querySelectorAll('#species-filter .chip'));
  var categoryChips = Array.prototype.slice.call(document.querySelectorAll('#category-filter .chip'));

  var state = { q: '', species: 'all', category: 'all' };
  var indexById = null;
  var indexState = 'idle'; /* idle | loading | ready | error */
  var indexPromise = null;
  var debounceTimer = null;

  function norm(s) {
    s = String(s == null ? '' : s);
    if (s.normalize) { try { s = s.normalize('NFKC'); } catch (e) {} }
    return s.toLowerCase();
  }

  function fmt(tpl, n) { return String(tpl).replace('{n}', String(n)); }

  function loadIndex() {
    if (indexPromise) return indexPromise;
    indexState = 'loading';
    indexPromise = fetch(cfg.index, { credentials: 'same-origin' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (data) {
        var items = (data && data.items) ? data.items : [];
        indexById = {};
        for (var i = 0; i < items.length; i++) {
          var it = items[i];
          it._hay = norm([it.t, it.k, it.m, it.w, it.h, it.v].join(' '));
          indexById[it.i] = it;
        }
        indexState = 'ready';
        return indexById;
      })
      .catch(function () {
        indexState = 'error';
        return null;
      });
    return indexPromise;
  }

  function matchesFilters(card) {
    if (state.species !== 'all' && card.getAttribute('data-species') !== state.species) return false;
    if (state.category !== 'all' && card.getAttribute('data-category') !== state.category) return false;
    return true;
  }

  function matchesQuery(card, tokens) {
    if (!tokens.length) return true;
    if (indexState !== 'ready' || !indexById) return false;
    var it = indexById[card.getAttribute('data-id')];
    if (!it) return false;
    for (var i = 0; i < tokens.length; i++) {
      if (it._hay.indexOf(tokens[i]) === -1) return false;
    }
    return true;
  }

  function syncChips() {
    var i;
    for (i = 0; i < speciesChips.length; i++) {
      speciesChips[i].setAttribute('aria-pressed', speciesChips[i].getAttribute('data-species') === state.species ? 'true' : 'false');
    }
    for (i = 0; i < categoryChips.length; i++) {
      categoryChips[i].setAttribute('aria-pressed', categoryChips[i].getAttribute('data-category') === state.category ? 'true' : 'false');
    }
  }

  function syncUrl() {
    try {
      var p = new URLSearchParams();
      if (state.q.trim()) p.set('q', state.q.trim());
      if (state.species !== 'all') p.set('species', state.species);
      if (state.category !== 'all') p.set('category', state.category);
      var qs = p.toString();
      var next = location.pathname + (qs ? '?' + qs : '') + location.hash;
      history.replaceState(null, '', next);
    } catch (e) {}
  }

  function apply() {
    var q = norm(state.q).trim();
    var tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    var searchActive = tokens.length > 0;

    if (searchActive && (indexState === 'idle' || indexState === 'loading')) {
      if (countEl) countEl.textContent = cfg.strings.loading;
      loadIndex().then(apply);
      return;
    }

    var visible = 0;
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var ok = matchesFilters(card) && matchesQuery(card, tokens);
      card.hidden = !ok;
      if (ok) visible++;
    }

    var filterActive = searchActive || state.species !== 'all' || state.category !== 'all';
    var searchFailed = searchActive && indexState === 'error';
    if (countEl) {
      if (searchFailed) countEl.textContent = cfg.strings.indexError;
      else countEl.textContent = fmt(filterActive ? cfg.strings.filtered : cfg.strings.all, visible);
    }
    if (emptyEl) emptyEl.hidden = !(visible === 0 && filterActive && !searchFailed);
    if (clearBtn) clearBtn.hidden = state.q.length === 0;
    if (searchBox) searchBox.classList.toggle('has-value', state.q.length > 0);
    syncChips();
  }

  function scheduleApply() {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(function () {
      debounceTimer = null;
      apply();
    }, 100);
  }

  function setSpecies(v) {
    state.species = v;
    apply();
    syncUrl();
  }
  function setCategory(v) {
    state.category = v;
    apply();
    syncUrl();
  }

  /* Events */
  if (input) {
    input.addEventListener('focus', function () { loadIndex().then(function () { if (state.q.trim()) apply(); }); });
    input.addEventListener('input', function () {
      state.q = input.value;
      if (state.q.trim()) loadIndex();
      if (clearBtn) clearBtn.hidden = state.q.length === 0;
      if (searchBox) searchBox.classList.toggle('has-value', state.q.length > 0);
      scheduleApply();
      syncUrl();
    });
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && input.value) {
        input.value = '';
        state.q = '';
        apply();
        syncUrl();
      }
    });
  }
  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      if (input) { input.value = ''; input.focus(); }
      state.q = '';
      apply();
      syncUrl();
    });
  }
  speciesChips.forEach(function (btn) {
    btn.addEventListener('click', function () { setSpecies(btn.getAttribute('data-species')); });
  });
  categoryChips.forEach(function (btn) {
    btn.addEventListener('click', function () { setCategory(btn.getAttribute('data-category')); });
  });

  /* Initial state from URL (?q=&species=&category=) */
  try {
    var params = new URLSearchParams(location.search);
    var q0 = params.get('q');
    var s0 = params.get('species');
    var c0 = params.get('category');
    if (q0) { state.q = q0.slice(0, 80); if (input) input.value = state.q; }
    if (s0 && speciesChips.some(function (b) { return b.getAttribute('data-species') === s0; })) state.species = s0;
    if (c0 && categoryChips.some(function (b) { return b.getAttribute('data-category') === c0; })) state.category = c0;
  } catch (e) {}

  apply();
})();
