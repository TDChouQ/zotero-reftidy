# RefTidy

[中文](README.md) | **English**

<img src="addon/icons/icon96.png" width="72" align="right" alt="RefTidy icon">

A small Zotero 7–10 plugin that tidies two things in your references:

1. **Subscripts in chemical formulas**: adds `<sub>` markup to formulas in item titles (`LiFePO4` → LiFePO<sub>4</sub>), so the subscripts survive when citations are inserted or refreshed in Word.
2. **Journal abbreviations (ISO 4, with dots)**: fills in the journal abbreviation of journal articles (`Advanced Materials` → `Adv. Mater.`). It looks the journal up in a built-in table first and otherwise generates the abbreviation offline from the ISO 4 / LTWA rules. No network access.

The interface is in Chinese by default; switch it to English in **Zotero Settings → RefTidy → Interface language**.

## Features and menus

- **New items**: one second after an item is added, RefTidy applies whichever of the two is switched on. Both changes are saved together and do not replace the undo record of a batch.
- **Item context menu** (select items → right-click): `Subscript Chemical Formulas`, `Fill In Journal Abbreviations` (runs at once and shows a summary).
- **Collection context menu**: `Fill In Journal Abbreviations in This Collection (incl. Subcollections)`.
- **Tools → RefTidy**:
  - `Whole “My Library”: Subscript Chemical Formulas…` and `Whole “My Library”: Fill In Journal Abbreviations…`
  - Collection and whole-library batches first open a **change list**: every item's current → new value and where the new value comes from (table / table via ISSN / table via title variant / ISO 4 rules). You can search, filter by source, tick or untick items, and export the list as CSV (opens directly in Excel). Only ticked items are changed. A second tab lists the skipped items and why.
  - `Undo Last Batch`: the last 5 batches are kept and can be undone one by one. A field is restored only if it still holds the value RefTidy wrote.
  - `Restore Auto Tags (reftidy:abbr-auto)`: RefTidy keeps a local record of the abbreviations it generated from rules; if their tag was removed but the abbreviation is unchanged, this puts the tag back.
  - Switches for the two new-item features, and `RefTidy Settings…`

## Settings

In **Zotero Settings → RefTidy** or **Tools → RefTidy**:

- `Subscript chemical formulas in new items` (`extensions.reftidy.subOnAdd`, on by default)
- `Fill in journal abbreviations for new items` (`extensions.reftidy.abbrOnAdd`, on by default)
- `Interface language`: 中文 (default) or English (`extensions.reftidy.lang`); menus, messages and the change list switch at once

## How the journal abbreviation is decided

Only journal articles are processed.

1. **Built-in table** (`addon/data/journals.json`, about 3,900 chemistry, materials, energy and environment journals):
   - exact match on the journal title after decoding HTML entities, removing tags, Unicode NFKC, lower-casing, and dropping punctuation and a leading “the”;
   - otherwise by the item's **ISSN** (the field may hold several). A renamed journal keeps its ISSN, so when several journals share it or the title clearly differs, the title decides: an old article in `Applied Catalysis B: Environmental` still gets `Appl. Catal. B Environ.`;
   - otherwise a **title variant**: for titles with a subtitle, parentheses or PubMed-style punctuation (`Journal of materials chemistry. A, Materials for energy and sustainability`), the longest leading part that is a journal in the table. The head of a series such as `Journal of Physics` does not count.
2. **ISO 4 / LTWA rules** (`addon/data/overrides.json` + `addon/data/ltwa.json`) when the table has no match. Single-word titles (`Nature`, `Nanoscale`), all-capital acronyms (`ACS`, `IEEE`), words with digits or inner capitals (`ChemSusChem`, `WIREs`) and section letters (`A`, `B`) are kept; articles, prepositions and conjunctions are dropped; multi-word LTWA phrases are matched first (`New Zealand` → `N. Z.`); each remaining word is abbreviated from the word overrides, the exact LTWA entry, its singular, or the longest stem. Compound words the LTWA does not list keep their prefix (`Bioorganic` → `Bioorg.`). Titles in Chinese or other non-Latin scripts are skipped.
3. **Existing abbreviations are protected**:
   - empty, or identical to the full title: filled in;
   - contains a dot (`Adv. Mater.`, `J. Phys.: Condens. Matter`): **never overwritten**;
   - no dots: dots are added if it matches the target without them (`Nat Energy` → `Nat. Energy`); if it differs, it is corrected only when the target comes from the built-in table, otherwise it is left alone (“cannot confirm”);
   - no journal title but a dotless abbreviation: the table is searched in reverse to add the dots.
4. **Check tag**: abbreviations generated from the rules are tagged `reftidy:abbr-auto` so you can review them; the tag is removed if the table later supplies the value. When items are saved with the Zotero Connector, Zotero rewrites the item's tags right after saving and would drop this tag; for 30 seconds after a new item is processed RefTidy puts it back (at most 3 times, plus a final check).

## Examples of formula subscripts

| Title | Result |
|---|---|
| LiFePO4 | LiFePO<sub>4</sub> |
| LiNi0.8Co0.1Mn0.1O2 | LiNi<sub>0.8</sub>Co<sub>0.1</sub>Mn<sub>0.1</sub>O<sub>2</sub> |
| LiMnxFe1-xPO4 | LiMn<sub>x</sub>Fe<sub>1-x</sub>PO<sub>4</sub> |
| Na3V2(PO4)3 | Na<sub>3</sub>V<sub>2</sub>(PO<sub>4</sub>)<sub>3</sub> |

Formulas that arrive split by spaces are joined again: some databases deliver subscripts as separate markup, and when it is dropped on import the title reads `Li x Mn 1- y Co y O 2` or `LiMn 2 O 4`. RefTidy closes such a run up (`Li<sub>x</sub>Mn<sub>1-y</sub>Co<sub>y</sub>O<sub>2</sub>`) only when the whole run forms one formula, so `In 2 steps`, `Li 5 V` or `Figure S 2` stay as they are.

Left unchanged: ions (`Fe3+`), layered-oxide labels (`P2-type`), software names (`CP2K`), common acronyms (`NCM811`, `CO2RR`, `COVID-19`), and titles that already contain `<sub>`/`<sup>`.

## Data sources

- **LTWA** (`addon/data/ltwa.json`): converted from the LTWA 2021-07-02 list of the ISSN International Centre ([issn.org](https://www.issn.org/)), via [github.com/JabRef/ltwa](https://github.com/JabRef/ltwa). That copy merges several languages into one row, so the conversion keeps the accent-free form for plain-English keys and adds accent-free keys for English/multi-language entries that only survive with diacritics (`bìolog-`, `medicīn-`). The redistribution licence of the LTWA is not stated explicitly; it will be adjusted if the rights holder objects.
- **Journal table** (`addon/data/journals.json`): built by `scripts/build_journals.js` from the author's `data/curated.json` (takes precedence), the chemistry / materials / energy / environment titles of the JabRef abbreviation lists ([abbrv.jabref.org](https://github.com/JabRef/abbrv.jabref.org), CC0) converted to current ISO 4, and the author's rulings in `data/decisions.csv`. ISSNs come from Crossref's public [title list](https://ftp.crossref.org/titlelist/titleFile.csv). The style is ISO 4 (`J. Clean. Prod.`, `Sustain.`); a few publisher forms are kept through word overrides (`J. Alloys Compd.`, `J. Environ. Manage.`, `Int. J. Hydrogen Energy`).

## Install

1. Download the latest `RefTidy-x.x.x.xpi` from [Releases](../../releases).
2. In Zotero: Tools → Plugins → gear icon → Install Plugin From File, and pick the file.

Works with Zotero 7–10 and updates itself through `update.json`.

## Development

Plain JavaScript (tests run on Node) and Python 3 for data and packaging; no npm dependencies.

```bash
python scripts/make_icons.py                             # icon SVGs and 16–256 px PNGs
python scripts/build_ltwa.py <ltwa_20210702.csv>         # addon/data/ltwa.json
node scripts/build_journals.js <jabref-dir> <titleFile.csv> [conflicts.csv]  # addon/data/journals.json
node tests/test_subscript.js
node tests/test_abbrev.js
node tests/test_i18n.js                                  # Chinese and English strings match
python scripts/build.py                                  # dist/RefTidy-<version>.xpi and update.json
```

Release: bump the version in `addon/manifest.json` → `python scripts/build.py` → commit and push `update.json` → `gh release create v<version> dist/RefTidy-<version>.xpi`. GitHub Actions runs the tests on every push.

Code: formula rules in `addon/subscript.js`, abbreviation logic in `addon/abbrev.js`, Zotero integration in `addon/plugin.js`, interface strings in `addon/i18n.js`, the change list in `addon/content/`, settings in `addon/prefs.xhtml`.

## License

[MIT](LICENSE)
