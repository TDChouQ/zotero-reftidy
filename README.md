# RefTidy · 文献信息整理

**中文** | [English](README.en.md)

<img src="addon/icons/icon96.png" width="72" align="right" alt="RefTidy icon">

一个用于 Zotero 7–10 的轻量文献信息整理插件，提供两项常用功能：

1. **化学式自动加下标**：给文献标题中的化学式添加 `<sub>` 标记（如 `LiFePO4` → LiFePO<sub>4</sub>），在 Word 插入与刷新参考文献时下标自动生效、不会丢失。
2. **期刊缩写自动补全（ISO 4 带点格式）**：为期刊论文补全规范的带点缩写（如 `Advanced Materials` → `Adv. Mater.`），优先查内置期刊对照表，未命中时按 ISO 4（LTWA）规则本地生成，全程离线、无网络请求。

## 功能与菜单

- **新条目自动整理**：文献加入文库 1 秒后自动执行已启用的整理项（化学式加下标 / 补全期刊缩写），两项变更合并为单次保存，不覆盖批量处理的撤销记录。
- **条目右键菜单**（选中文献 → 右键）：
  - `化学式加下标`
  - `补全期刊缩写`（直接执行并弹出统计摘要）
- **分类右键菜单**（选中分类 → 右键）：
  - `补全本分类的期刊缩写（含子分类）`（递归包含所有子分类中的常规文献；执行前先弹出改动清单，非真实分类时自动隐藏）
- **工具菜单**（`工具 → RefTidy`）：
  - `整个“我的文库”：化学式加下标…`
  - `整个“我的文库”：补全期刊缩写…`
  - 分类和整库批量处理前都会先弹出**改动清单**：逐条列出“原值 → 新值”和来源（对照表 / 对照表（ISSN）/ 对照表（刊名变体）/ 规则生成），可搜索、按来源筛选、全选/全不选/反选，只执行勾选的条目，并可导出 CSV（Excel 可直接打开）；“跳过”页列出每条被跳过的原因
  - `撤销上一次批量处理`（保留最近 5 次批量处理，可逐次撤销；仅当字段仍等于上次写入的值时才恢复，同时撤销标签变更）
  - `重新补齐自动标签（reftidy:abbr-auto）`（插件在本地记录了哪些缩写是按规则生成的；若标签被其他插件或操作删掉，而缩写仍是生成的值，一键补回）
  - `新条目自动加下标` / `新条目自动补全期刊缩写` 快捷开关
  - `RefTidy 设置…`（直接打开 Zotero 设置中的 RefTidy 面板）

## 设置

可在 **Zotero 设置 → RefTidy** 面板或 **工具 → RefTidy** 菜单中随时开关：

- `新条目自动加下标`（`extensions.reftidy.subOnAdd`，默认开启）
- `新条目自动补全期刊缩写`（`extensions.reftidy.abbrOnAdd`，默认开启）
- `界面语言`：中文（默认）或 English（`extensions.reftidy.lang`），菜单、提示和改动清单随之切换，立即生效

## 期刊缩写判定规则

仅处理 `journalArticle`（期刊论文），其余文献类型直接跳过：

1. **优先查内置对照表**（`addon/data/journals.json`，约 3,900 种化学、材料、能源、环境期刊）：
   - 刊名做 HTML 实体解码、去标签、Unicode NFKC、小写、去标点与句首 `the` 后精确匹配；
   - 刊名对不上时按条目的 **ISSN** 匹配（ISSN 字段可含多个 ISSN）。期刊改名后 ISSN 不变，所以多个候选或刊名明显不同时以刊名为准，例如 `Applied Catalysis B: Environmental` 的老文章仍得到 `Appl. Catal. B Environ.`；
   - 再试**刊名变体**：带副标题、括号或 PubMed 式写法（如 `Journal of materials chemistry. A, Materials for energy and sustainability`）时，取开头能对上表中刊名的最长部分；`Journal of Physics` 这类系列刊名的前半段不算。
2. **未命中时按 ISO 4 / LTWA 规则生成**（`addon/data/overrides.json` + `addon/data/ltwa.json`）：保留单字刊名（如 `Nature`、`Nanoscale`）、全大写缩略词（如 `ACS`、`IEEE`）、带数字或内嵌大写的品牌词（如 `ChemSusChem`、`WIREs`、`eScience`）以及分辑字母（如 `A`、`B`）；去除停用词；先整体匹配 LTWA 中的多词短语（如 `New Zealand` → `N. Z.`、`South African` → `S. Afr.`），其余单词按词级覆盖 → 精确词表 → 单数形式 → 最长词干匹配并生成带点缩写；LTWA 未收录的合成词保留前缀、缩写其余部分（如 `Bioorganic` → `Bioorg.`、`Sonochemistry` → `Sonochem.`）。含中文或非拉丁字母的刊名不生成、直接跳过。
3. **保护已有规范缩写**：
   - 若“期刊缩写”为空，或与完整刊名相同：写入目标缩写。
   - 若已有缩写**包含句点 `.`**（如 `Adv. Mater.`、`J. Phys.: Condens. Matter`）：视为已有规范缩写，**绝不覆盖**。
   - 若已有缩写**不含句点**：去点后与目标一致则补上句点（如 `Nat Energy` → `Nat. Energy`）；若不一致，仅在命中内置对照表时用权威表值纠正（如 `Adv Funct Materials` → `Adv. Funct. Mater.`），否则跳过（标记为“无法确认”）。
   - 若缺少完整刊名但已有无点缩写：尝试通过内置对照表反向匹配补点（如 `Nat Commun` → `Nat. Commun.`）。
4. **抽查标签**：由 LTWA 规则自动生成的条目会加上 `reftidy:abbr-auto` 标签，方便筛选复核；日后若命中内置对照表并更新，会自动移除该标签。用 Zotero Connector 保存时，Zotero 会在保存后按保存会话的标签列表重写一次条目标签，把这个标签冲掉；因此新条目自动补全后的 30 秒内，标签一旦被删（包括其他插件改写标签列表），插件会立即补回（每条最多 3 次，30 秒到时再做最后一次检查）。

## 化学式识别示例

| 原标题 | 处理后 |
|---|---|
| LiFePO4 | LiFePO<sub>4</sub> |
| LiNi0.8Co0.1Mn0.1O2 | LiNi<sub>0.8</sub>Co<sub>0.1</sub>Mn<sub>0.1</sub>O<sub>2</sub> |
| LiMnxFe1-xPO4 | LiMn<sub>x</sub>Fe<sub>1-x</sub>PO<sub>4</sub> |
| NaNi1/3Fe1/3Mn1/3O2 | NaNi<sub>1/3</sub>Fe<sub>1/3</sub>Mn<sub>1/3</sub>O<sub>2</sub> |
| Na3V2(PO4)3 | Na<sub>3</sub>V<sub>2</sub>(PO<sub>4</sub>)<sub>3</sub> |
| Ti3C2Tx、SiOx | Ti<sub>3</sub>C<sub>2</sub>T<sub>x</sub>、SiO<sub>x</sub> |
| Li x Mn 1- y Co y O 2（导入时被空格拆开） | Li<sub>x</sub>Mn<sub>1-y</sub>Co<sub>y</sub>O<sub>2</sub> |

有些数据库把下标作为单独的格式标记提供，导入 Zotero 时标记被去掉、留下空格，化学式就被拆成 `Li x Mn 1- y Co y O 2`、`LiMn 2 O 4` 这样。插件会把这种被拆开的化学式拼回去再加下标；只有整段都能拼成一个化学式时才改，`In 2 steps`、`Li 5 V`、`Figure S 2` 这类不会动。

不会被改动的写法：离子（`Fe3+`）、层状氧化物结构标记（`P2-type`、`O3-type`）、软件名（`CP2K`）、常见缩略词（`NCM811`、`CO2RR`、`COVID-19`），以及已手动包含 `<sub>`/`<sup>` 的标题。

## 数据来源

- **LTWA 缩写词表**（`addon/data/ltwa.json`）：由 ISSN 国际中心（[issn.org](https://www.issn.org/)）发布的 LTWA `2021-07-02` 版本转换生成，原始 CSV 取自 [github.com/JabRef/ltwa](https://github.com/JabRef/ltwa)。该副本把多种语言合并在同一行，英文词条有时带有法文/俄文写法（如 `medical → méd.`），转换时对纯 ASCII 词条统一取不带重音的写法（`Med.`）；部分英文词条在该副本里只剩带重音的拼法（如 `bìolog-`、`medicīn-`），转换时会为英语/多语种词条补一个去重音的键（只补空缺，不覆盖已有词条），`atmospher-` 这类只剩外文写法的个别词条在 `scripts/build_ltwa.py` 的 `PATCHES` 中补齐。LTWA 的具体再分发许可未见明确说明（JabRef 的副本也注明“license unclear”），如有权利方异议会及时调整。
- **内置期刊对照表与词级覆盖**（`addon/data/journals.json`、`addon/data/overrides.json`）：由 `scripts/build_journals.js` 生成——作者整理的 `data/curated.json` 优先；其余条目取自 JabRef 的期刊缩写列表（[abbrv.jabref.org](https://github.com/JabRef/abbrv.jabref.org)，CC0）中化学、材料、能源、环境方向的期刊，统一换算成现行 ISO 4 写法，与规则生成结果冲突的条目按作者在 `data/decisions.csv` 中的裁定处理；ISSN 取自 Crossref 公开的期刊列表（[titleFile.csv](https://ftp.crossref.org/titlelist/titleFile.csv)）。缩写风格以 ISO 4 为准（如 `J. Clean. Prod.`、`Sustain.`）；`J. Alloys Compd.`、`J. Environ. Manage.` 这类 Elsevier 通行写法通过词级覆盖保留。

## 安装

1. 在 [Releases](../../releases) 下载最新的 `RefTidy-x.x.x.xpi`
2. 打开 Zotero → 工具 → 插件 → 右上角齿轮 → Install Plugin From File，选择下载的文件
3. 重启 Zotero

适用于 Zotero 7–10。支持通过 `update.json` 自动检查更新。若此前安装过旧版 ChemSub，建议先卸载 ChemSub 后再安装 RefTidy。

## 开发与发布

无 npm 依赖，使用纯 JavaScript（Node 24 运行测试）与 Python 3.11（生成数据与打包）：

```bash
python scripts/make_icons.py                             # 生成图标 SVG 与 16–256 px PNG
python scripts/build_ltwa.py <path-to-ltwa_20210702.csv>  # 从 LTWA CSV 生成 addon/data/ltwa.json
node scripts/build_journals.js <jabref-dir> <titleFile.csv> [conflicts.csv]  # 生成 journals.json，冲突条目写入 conflicts.csv
node tests/test_subscript.js                             # 运行化学式下标测试
node tests/test_abbrev.js                                # 运行期刊缩写与判定测试
node tests/test_i18n.js                                  # 检查中英文界面文字是否一一对应
python scripts/build.py                                  # 打包到 dist/RefTidy-<version>.xpi 并更新 update.json
```

发布新版本：更新 `addon/manifest.json` 版本号 → 运行 `python scripts/build.py` → 提交并推送 `update.json` → 执行 `gh release create v<version> dist/RefTidy-<version>.xpi`。

代码结构：化学式规则在 `addon/subscript.js`，期刊缩写与判定逻辑在 `addon/abbrev.js`，Zotero 菜单/自动整理/批量与撤销在 `addon/plugin.js`，设置面板在 `addon/prefs.xhtml`。界面文字（中文 / 英文）在 `addon/i18n.js`。图标由 `python scripts/make_icons.py` 生成（只需 Pillow）。

每次推送到 `main` 或提交 PR 时，GitHub Actions（`.github/workflows/test.yml`）会自动运行两套测试并试打包。

## 许可证

[MIT](LICENSE)
