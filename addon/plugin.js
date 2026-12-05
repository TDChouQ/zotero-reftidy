/* ChemSub: Zotero glue (menus, notifier, batch + undo). Core logic is ChemSub.convert in chemsub.js */
ChemSubPlugin = {
  PREF_AUTO: 'extensions.chemsub.autoOnAdd',
  PREF_LAST: 'extensions.chemsub.lastBatch',
  observerID: null,
  ids: ['chemsub-item-sep', 'chemsub-item', 'chemsub-tools'],

  init({ rootURI } = {}) {
    this.icon = rootURI ? rootURI + 'icons/icon32.png' : '';
    this.observerID = Zotero.Notifier.registerObserver({
      notify: async (event, type, ids) => {
        if (type !== 'item' || event !== 'add' || !this.getAuto()) return;
        try {
          await Zotero.Promise.delay(1000);                       // let translators finish writing fields
          const items = (await Zotero.Items.getAsync(ids)).filter(Boolean);
          const batch = await this.processItems(items);
          if (batch.length) this.toast(`已为 ${batch.length} 条新条目的标题加下标`);
        } catch (e) { Zotero.logError(e); }
      }
    }, ['item'], 'chemsub');
  },

  shutdown() {
    if (this.observerID) Zotero.Notifier.unregisterObserver(this.observerID);
    this.observerID = null;
  },

  getAuto() { return Zotero.Prefs.get(this.PREF_AUTO, true) !== false; },
  setAuto(v) { Zotero.Prefs.set(this.PREF_AUTO, !!v, true); },

  /* compute changes without saving */
  plan(items) {
    const out = [];
    for (const item of items) {
      if (!item || !item.isRegularItem() || !item.library.editable) continue;
      const old = item.getField('title');
      const { title, found } = ChemSub.convert(old);
      if (found.length && title !== old) out.push({ item, old, title });
    }
    return out;
  },

  async processItems(items, remember = false) {
    const batch = [];
    for (const { item, old, title } of this.plan(items)) {
      item.setField('title', title);
      await item.saveTx();
      batch.push({ l: item.libraryID, k: item.key, o: old, n: title });
    }
    if (remember && batch.length) Zotero.Prefs.set(this.PREF_LAST, JSON.stringify(batch), true);
    return batch;
  },

  async runSelected(win) {
    const items = win.ZoteroPane.getSelectedItems();
    const batch = await this.processItems(items, true);
    this.toast(batch.length ? `已处理 ${batch.length} 条（共选中 ${items.length} 条）` : '所选条目的标题中没有需要加下标的化学式');
  },

  async runAll(win) {
    const all = await Zotero.Items.getAll(Zotero.Libraries.userLibraryID, true, false);
    const todo = this.plan(all);
    if (!todo.length) { this.toast('我的文库中没有需要加下标的标题'); return; }
    const ok = Services.prompt.confirm(win, 'ChemSub',
      `将在“我的文库”中修改 ${todo.length} 条标题（只改标题里的化学式下标）。\n` +
      `完成后可用“工具 → ChemSub → 撤销上一次批量处理”恢复。\n\n继续吗？`);
    if (!ok) return;
    const batch = await this.processItems(todo.map(t => t.item), true);
    this.toast(`已处理 ${batch.length} 条标题`);
  },

  async undo(win) {
    let batch = [];
    try { batch = JSON.parse(Zotero.Prefs.get(this.PREF_LAST, true) || '[]'); } catch (e) {}
    if (!batch.length) { this.toast('没有可以撤销的批量处理'); return; }
    if (!Services.prompt.confirm(win, 'ChemSub', `恢复上一次批量处理的 ${batch.length} 条标题？`)) return;
    let n = 0;
    for (const b of batch) {
      const item = Zotero.Items.getByLibraryAndKey(b.l, b.k);
      if (!item || item.getField('title') !== b.n) continue;      // changed since: leave it alone
      item.setField('title', b.o);
      await item.saveTx();
      n++;
    }
    Zotero.Prefs.set(this.PREF_LAST, '[]', true);
    this.toast(`已恢复 ${n} 条标题`);
  },

  toast(msg) {
    const pw = new Zotero.ProgressWindow({ closeOnClick: true });
    pw.changeHeadline('ChemSub');
    pw.addDescription(msg);
    pw.show();
    pw.startCloseTimer(4000);
  },

  addMenus(win) {
    const doc = win.document;
    if (doc.getElementById('chemsub-item')) return;
    const mk = (tag, attrs = {}) => {
      const e = doc.createXULElement(tag);
      for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
      return e;
    };
    const itemMenu = doc.getElementById('zotero-itemmenu');
    if (itemMenu) {
      itemMenu.appendChild(mk('menuseparator', { id: 'chemsub-item-sep' }));
      const mi = mk('menuitem', { id: 'chemsub-item', label: '化学式加下标', class: 'menuitem-iconic', image: this.icon });
      mi.addEventListener('command', () => this.runSelected(win).catch(e => Zotero.logError(e)));
      itemMenu.appendChild(mi);
    }
    const tools = doc.getElementById('menu_ToolsPopup');
    if (tools) {
      const menu = mk('menu', { id: 'chemsub-tools', label: 'ChemSub 化学式下标', class: 'menu-iconic', image: this.icon });
      const pop = mk('menupopup');
      const all = mk('menuitem', { label: '处理整个“我的文库”…' });
      all.addEventListener('command', () => this.runAll(win).catch(e => Zotero.logError(e)));
      const undo = mk('menuitem', { label: '撤销上一次批量处理' });
      undo.addEventListener('command', () => this.undo(win).catch(e => Zotero.logError(e)));
      const auto = mk('menuitem', { label: '新导入的条目自动加下标', type: 'checkbox' });
      auto.addEventListener('command', () => this.setAuto(auto.getAttribute('checked') === 'true'));
      pop.addEventListener('popupshowing', () => auto.setAttribute('checked', this.getAuto() ? 'true' : 'false'));
      pop.append(all, undo, mk('menuseparator'), auto);
      menu.appendChild(pop);
      tools.appendChild(menu);
    }
  },

  removeMenus(win) {
    for (const id of this.ids) {
      const e = win.document.getElementById(id);
      if (e) e.remove();
    }
  },
};
