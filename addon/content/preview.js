/* RefTidy preview dialog: list of "old -> new" changes, tick the ones to apply, export as CSV.
   Opened by RefTidyPlugin.showPreview() with io = window.arguments[0]:
     { summary, verb, columns, rows: [{ cells, source, checked }], skipColumns, skipped: [{ cells }],
       exportCSV(win, text, name) }
   On "apply" it sets io.accepted = true and io.selected = [row indices]. */
(function () {
  const io = window.arguments[0];
  const L = io.l10n;
  const $ = id => document.getElementById(id);
  let tab = 'todo';

  // static texts in the plugin's interface language
  document.title = L.title;
  document.documentElement.lang = L.lang === 'en' ? 'en' : 'zh-CN';
  $('search').placeholder = L.search;
  for (const id of ['all', 'none', 'invert', 'export', 'cancel']) $(id).textContent = L[id];

  $('summary').textContent = io.summary;
  $('tab-todo').textContent = L.tabTodo(io.rows.length);
  $('tab-skip').textContent = L.tabSkip(io.skipped.length);

  const sources = [...new Set(io.rows.map(r => r.source))];
  const sel = $('source');
  for (const [v, label] of [['', L.allSources], ...sources.map(s => [s, s])]) {
    const o = document.createElement('option');
    o.value = v;
    o.textContent = label;
    sel.append(o);
  }
  if (sources.length < 2) sel.classList.add('hidden');

  function visible(list) {
    const q = $('search').value.trim().toLowerCase();
    const src = tab === 'todo' ? sel.value : '';
    return list.map((r, i) => ({ r, i })).filter(({ r }) =>
      (!src || r.source === src) && (!q || r.cells.some(c => String(c).toLowerCase().includes(q))));
  }

  function render() {
    const todo = tab === 'todo';
    const cols = todo ? io.columns : io.skipColumns;
    const list = todo ? io.rows : io.skipped;
    $('tab-todo').classList.toggle('on', todo);
    $('tab-skip').classList.toggle('on', !todo);
    $('selbtns').classList.toggle('hidden', !todo);
    sel.classList.toggle('hidden', !todo || sources.length < 2);

    const thead = $('thead');
    thead.textContent = '';
    const hr = document.createElement('tr');
    if (todo) { const th = document.createElement('th'); th.className = 'c'; hr.append(th); }
    for (const c of cols) { const th = document.createElement('th'); th.textContent = c; hr.append(th); }
    thead.append(hr);

    const tbody = $('tbody');
    tbody.textContent = '';
    const frag = document.createDocumentFragment();
    for (const { r, i } of visible(list)) {
      const tr = document.createElement('tr');
      if (todo) {
        tr.classList.toggle('off', !r.checked);
        const td = document.createElement('td');
        td.className = 'c';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = r.checked;
        cb.addEventListener('change', () => { r.checked = cb.checked; tr.classList.toggle('off', !r.checked); count(); });
        td.append(cb);
        tr.append(td);
      }
      r.cells.forEach((c, k) => {
        const td = document.createElement('td');
        td.textContent = c;
        td.title = c;
        if (k === 0) td.className = 't';
        if (todo && k === io.newCol) td.className = 'new';
        if (todo && k === io.oldCol) td.className = 'old';
        tr.append(td);
      });
      frag.append(tr);
    }
    tbody.append(frag);
    count();
  }

  function count() {
    const n = io.rows.filter(r => r.checked).length;
    $('count').textContent = L.count(n, io.rows.length);
    $('ok').textContent = L.ok(io.verb, n);
    $('ok').disabled = n === 0;
  }

  const setVisible = f => { for (const { r } of visible(io.rows)) r.checked = f(r.checked); render(); };
  $('all').addEventListener('click', () => setVisible(() => true));
  $('none').addEventListener('click', () => setVisible(() => false));
  $('invert').addEventListener('click', () => setVisible(c => !c));
  $('search').addEventListener('input', render);
  sel.addEventListener('change', render);
  $('tab-todo').addEventListener('click', () => { tab = 'todo'; render(); });
  $('tab-skip').addEventListener('click', () => { tab = 'skip'; render(); });

  const csvCell = s => (/[",\r\n]/.test(String(s)) ? '"' + String(s).replace(/"/g, '""') + '"' : String(s));
  $('export').addEventListener('click', () => {
    const todo = tab === 'todo';
    const head = todo ? [L.csvTicked, ...io.columns] : io.skipColumns;
    const lines = [head.map(csvCell).join(',')];
    for (const { r } of visible(todo ? io.rows : io.skipped)) {
      lines.push((todo ? [r.checked ? L.yes : L.no, ...r.cells] : r.cells).map(csvCell).join(','));
    }
    // plain \n: Zotero.File.putContentsAsync turns it into \r\n on Windows
    io.exportCSV(window, lines.join('\n') + '\n', todo ? L.csvTodo : L.csvSkip);
  });

  $('cancel').addEventListener('click', () => window.close());
  $('ok').addEventListener('click', () => {
    io.accepted = true;
    io.selected = io.rows.map((r, i) => (r.checked ? i : -1)).filter(i => i >= 0);
    window.close();
  });
  window.addEventListener('keydown', e => { if (e.key === 'Escape') window.close(); });

  render();
})();
