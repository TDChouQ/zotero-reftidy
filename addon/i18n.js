/* RefTidy UI strings. Language comes from the pref extensions.reftidy.lang: 'zh' (default) or 'en'.
   t('key', { n: 3 }) fills {n}. Pure data + lookup, no Zotero dependency apart from reading the pref. */
var RTI18n = (function () {
  const S = {
    zh: {
      // menus
      'menu.itemSub': '化学式加下标',
      'menu.itemAbbr': '补全期刊缩写',
      'menu.colAbbr': '补全本分类的期刊缩写（含子分类）',
      'menu.allSub': '整个“我的文库”：化学式加下标…',
      'menu.allAbbr': '整个“我的文库”：补全期刊缩写…',
      'menu.undo': '撤销上一次批量处理',
      'menu.reTag': '重新补齐自动标签（{tag}）',
      'menu.subAuto': '新条目自动加下标',
      'menu.abbrAuto': '新条目自动补全期刊缩写',
      'menu.prefs': 'RefTidy 设置…',
      // auto-on-add
      'auto.both': '已为新条目加下标 {sub} 条、补全期刊缩写 {abbr} 条',
      'auto.sub': '已为 {n} 条新条目的标题加下标',
      'auto.abbr': '已为 {n} 条新条目补全期刊缩写',
      // auto tag
      'tag.restored': '已为 {n} 条规则生成的缩写补回标签 {tag}',
      'tag.allPresent': '规则生成的 {n} 条缩写都带着标签 {tag}，无需补回',
      // sources and skip reasons
      'src.title': '对照表', 'src.issn': '对照表（ISSN）', 'src.variant': '对照表（刊名变体）', 'src.reverse': '对照表（反查）',
      'src.ltwa': '规则生成', 'src.sub': '化学式下标',
      'why.user-dotted': '已有带点缩写，不覆盖', 'why.already-ok': '已经是规范缩写',
      'why.unconfirmed': '现有缩写与生成结果不一致，无法确认', 'why.not-journal': '不是期刊论文',
      'why.no-title': '没有刊名', 'why.cannot-generate': '无法生成（如中文刊名）',
      // subscript batch
      'sub.progress': '正在处理 {done} / {total}…',
      'sub.doneSel': '已处理 {n} 条（共选中 {total} 条）',
      'sub.noneSel': '所选条目的标题中没有需要加下标的化学式',
      'sub.noneAll': '我的文库中没有需要加下标的标题',
      'sub.summary': '“我的文库”中有 {n} 条标题含化学式，将加上下标（只改标题里的化学式）。可以取消勾选不想改的条目，完成后可用“工具 → RefTidy → 撤销上一次批量处理”恢复。',
      'sub.verb': '修改',
      'sub.colOld': '标题（原值）', 'sub.colNew': '新值（加下标后）', 'sub.colNote': '说明',
      'sub.done': '已处理 {n} 条标题',
      // abbreviation batch
      'abbr.skipSummary': '跳过 {skip} 条（已有规范缩写 {ok}，无法确认 {unc}，非期刊论文 {nj}，其他 {other}）',
      'abbr.loadFail': '无法加载期刊缩写数据，请在“帮助 → 调试输出”或错误控制台查看详情',
      'abbr.none': '没有需要补全的期刊缩写（{skip}）。',
      'abbr.noItems': '没有可处理的文献条目。',
      'abbr.summary': '{scope}将补全 {n} 条期刊缩写：对照表 {table} 条，按 ISO 4 规则生成 {ltwa} 条（会加标签 {tag}，方便抽查）。{skip}。可以取消勾选不想改的条目；完成后可以撤销。',
      'abbr.verb': '补全',
      'abbr.colTitle': '文献标题', 'abbr.colJournal': '期刊', 'abbr.colOld': '原缩写', 'abbr.colNew': '新缩写', 'abbr.colSource': '来源',
      'abbr.colCur': '现有缩写', 'abbr.colWhy': '原因', 'abbr.empty': '（空）',
      'abbr.progress': '正在补全期刊缩写 {done} / {total}…',
      'abbr.done': '已补全 {n} 条期刊缩写：对照表 {table} 条，按 ISO 4 规则生成 {ltwa} 条（加标签 {tag}，方便抽查）。',
      'abbr.scopeCol': '分类“{name}”（含子分类）中', 'abbr.scopeAll': '“我的文库”中',
      // undo
      'undo.none': '没有可以撤销的批量处理',
      'undo.more': '\n\n（还保存着更早的 {n} 次，可以继续撤销。）',
      'undo.confirm': '恢复上一次批量处理的 {n} 条记录？{more}',
      'undo.done': '已恢复 {n} 条记录', 'undo.partly': '（{n} 条之后又被改过，未动）',
      // preview dialog
      'pv.title': 'RefTidy · 改动清单', 'pv.tabTodo': '将要修改（{n}）', 'pv.tabSkip': '跳过（{n}）',
      'pv.allSources': '全部来源', 'pv.search': '搜索标题、期刊或缩写',
      'pv.all': '全选', 'pv.none': '全不选', 'pv.invert': '反选', 'pv.export': '导出 CSV…',
      'pv.count': '已勾选 {n} / {total} 条', 'pv.ok': '{verb}所选（{n}）', 'pv.cancel': '取消',
      'pv.csvTicked': '勾选', 'pv.yes': '是', 'pv.no': '否',
      'pv.csvTodo': 'RefTidy-改动清单.csv', 'pv.csvSkip': 'RefTidy-跳过的条目.csv', 'pv.exportTitle': '导出 CSV',
      // prefs pane
      'pref.heading': '新条目自动整理',
      'pref.sub': '新条目自动加下标',
      'pref.subDesc': '新加入文库的文献标题中含有化学式（如 LiFePO4）时，自动添加 <sub> 下标标记。',
      'pref.abbr': '新条目自动补全期刊缩写',
      'pref.abbrDesc': '新加入文库的期刊论文自动补全 ISO 4 带点格式缩写（先查内置对照表，查不到再按 LTWA 规则生成并加标签 reftidy:abbr-auto）。',
      'pref.langHeading': '界面语言',
      'pref.langDesc': '菜单、提示和改动清单使用的语言，切换后立即生效。',
    },
    en: {
      'menu.itemSub': 'Subscript Chemical Formulas',
      'menu.itemAbbr': 'Fill In Journal Abbreviations',
      'menu.colAbbr': 'Fill In Journal Abbreviations in This Collection (incl. Subcollections)',
      'menu.allSub': 'Whole “My Library”: Subscript Chemical Formulas…',
      'menu.allAbbr': 'Whole “My Library”: Fill In Journal Abbreviations…',
      'menu.undo': 'Undo Last Batch',
      'menu.reTag': 'Restore Auto Tags ({tag})',
      'menu.subAuto': 'Subscript Formulas in New Items',
      'menu.abbrAuto': 'Fill In Abbreviations for New Items',
      'menu.prefs': 'RefTidy Settings…',
      'auto.both': 'New items: subscripts added to {sub}, journal abbreviations filled in for {abbr}',
      'auto.sub': 'Subscripts added to the titles of {n} new items',
      'auto.abbr': 'Journal abbreviations filled in for {n} new items',
      'tag.restored': 'Restored the tag {tag} on {n} rule-generated abbreviations',
      'tag.allPresent': 'All {n} rule-generated abbreviations already carry the tag {tag}',
      'src.title': 'Table', 'src.issn': 'Table (ISSN)', 'src.variant': 'Table (title variant)', 'src.reverse': 'Table (reverse lookup)',
      'src.ltwa': 'ISO 4 rules', 'src.sub': 'Formula subscripts',
      'why.user-dotted': 'Has a dotted abbreviation; left as is', 'why.already-ok': 'Already correct',
      'why.unconfirmed': 'Existing abbreviation differs from the generated one; cannot confirm', 'why.not-journal': 'Not a journal article',
      'why.no-title': 'No journal title', 'why.cannot-generate': 'Cannot generate (e.g. a Chinese title)',
      'sub.progress': 'Processing {done} / {total}…',
      'sub.doneSel': 'Processed {n} items ({total} selected)',
      'sub.noneSel': 'No chemical formulas to subscript in the selected titles',
      'sub.noneAll': 'No titles in My Library need subscripts',
      'sub.summary': '{n} titles in “My Library” contain chemical formulas and will get subscripts (only the formulas change). Untick any you want to keep as they are; afterwards Tools → RefTidy → Undo Last Batch restores them.',
      'sub.verb': 'Change',
      'sub.colOld': 'Title (current)', 'sub.colNew': 'New title (with subscripts)', 'sub.colNote': 'Note',
      'sub.done': 'Processed {n} titles',
      'abbr.skipSummary': 'Skipped {skip} (already correct {ok}, cannot confirm {unc}, not journal articles {nj}, other {other})',
      'abbr.loadFail': 'Could not load the journal abbreviation data; see Help → Debug Output or the Error Console',
      'abbr.none': 'No journal abbreviations to fill in ({skip}).',
      'abbr.noItems': 'No items to process.',
      'abbr.summary': '{scope}{n} journal abbreviations will be filled in: {table} from the table, {ltwa} generated by ISO 4 rules (tagged {tag} for checking). {skip}. Untick any you want to keep as they are; this can be undone.',
      'abbr.verb': 'Fill In',
      'abbr.colTitle': 'Item title', 'abbr.colJournal': 'Journal', 'abbr.colOld': 'Current', 'abbr.colNew': 'New', 'abbr.colSource': 'Source',
      'abbr.colCur': 'Current abbreviation', 'abbr.colWhy': 'Reason', 'abbr.empty': '(empty)',
      'abbr.progress': 'Filling in journal abbreviations {done} / {total}…',
      'abbr.done': 'Filled in {n} journal abbreviations: {table} from the table, {ltwa} generated by ISO 4 rules (tagged {tag} for checking).',
      'abbr.scopeCol': 'In the collection “{name}” (incl. subcollections), ', 'abbr.scopeAll': 'In “My Library”, ',
      'undo.none': 'Nothing to undo',
      'undo.more': '\n\n({n} earlier batches are kept and can be undone too.)',
      'undo.confirm': 'Restore the {n} records changed by the last batch?{more}',
      'undo.done': 'Restored {n} records', 'undo.partly': ' ({n} changed again since; left alone)',
      'pv.title': 'RefTidy · Changes', 'pv.tabTodo': 'To change ({n})', 'pv.tabSkip': 'Skipped ({n})',
      'pv.allSources': 'All sources', 'pv.search': 'Search title, journal or abbreviation',
      'pv.all': 'Select All', 'pv.none': 'Select None', 'pv.invert': 'Invert', 'pv.export': 'Export CSV…',
      'pv.count': '{n} of {total} ticked', 'pv.ok': '{verb} Selected ({n})', 'pv.cancel': 'Cancel',
      'pv.csvTicked': 'Ticked', 'pv.yes': 'yes', 'pv.no': 'no',
      'pv.csvTodo': 'RefTidy-changes.csv', 'pv.csvSkip': 'RefTidy-skipped.csv', 'pv.exportTitle': 'Export CSV',
      'pref.heading': 'Tidy new items automatically',
      'pref.sub': 'Subscript chemical formulas in new items',
      'pref.subDesc': 'When a new item’s title contains a chemical formula (e.g. LiFePO4), add <sub> markup.',
      'pref.abbr': 'Fill in journal abbreviations for new items',
      'pref.abbrDesc': 'New journal articles get an ISO 4 dotted abbreviation (built-in table first; otherwise generated from the LTWA rules and tagged reftidy:abbr-auto).',
      'pref.langHeading': 'Interface language',
      'pref.langDesc': 'Language of the menus, messages and the change list; takes effect immediately.',
    },
  };

  const PREF = 'extensions.reftidy.lang';
  let forced = null;     // for tests

  function lang() {
    if (forced) return forced;
    let v = null;
    try { v = Zotero.Prefs.get(PREF, true); } catch (e) {}
    return v === 'en' ? 'en' : 'zh';
  }

  function t(key, vars = {}) {
    const table = S[lang()];
    let s = key in table ? table[key] : (key in S.zh ? S.zh[key] : key);
    return s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  }

  return { PREF, S, t, lang, setLang(l) { forced = l; } };
})();
if (typeof module !== 'undefined') module.exports = RTI18n;
