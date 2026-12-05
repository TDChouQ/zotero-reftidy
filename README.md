# ChemSub · 化学式下标

<img src="addon/icons/icon96.png" width="72" align="right" alt="ChemSub icon">

一个 Zotero 插件：自动给文献标题里的化学式加下标，例如 `LiFePO4` → LiFePO<sub>4</sub>。

Zotero 的标题字段支持 `<sub>` 标记，用 Zotero 在 Word 里插入参考文献时，下标会直接显示出来，不用再手动改，刷新引用也不会丢。

## 功能

- **新导入的文献自动处理**：条目一加入文库就自动加下标
- **右键处理所选条目**：选中文献 → 右键 →“化学式加下标”
- **整库处理**：工具 → ChemSub 化学式下标 → 处理整个“我的文库”（先显示要改几条，确认后才改）
- **一键撤销**：同一菜单下“撤销上一次批量处理”
- 只改标题；已经手动加过 `<sub>`/`<sup>` 的标题不会动

## 识别示例

| 原标题 | 处理后 |
|---|---|
| LiFePO4 | LiFePO<sub>4</sub> |
| LiNi0.8Co0.1Mn0.1O2 | LiNi<sub>0.8</sub>Co<sub>0.1</sub>Mn<sub>0.1</sub>O<sub>2</sub> |
| LiMnxFe1-xPO4 | LiMn<sub>x</sub>Fe<sub>1-x</sub>PO<sub>4</sub> |
| NaNi1/3Fe1/3Mn1/3O2 | NaNi<sub>1/3</sub>Fe<sub>1/3</sub>Mn<sub>1/3</sub>O<sub>2</sub> |
| Na3V2(PO4)3 | Na<sub>3</sub>V<sub>2</sub>(PO<sub>4</sub>)<sub>3</sub> |
| Ti3C2Tx、SiOx | Ti<sub>3</sub>C<sub>2</sub>T<sub>x</sub>、SiO<sub>x</sub> |

不会被改动的写法：离子（Fe3+）、层状氧化物结构标记（P2-type、O3-type）、软件名（CP2K）、缩写（NCM811、CO2RR、COVID-19）。

## 安装

1. 在 [Releases](../../releases) 下载最新的 `ChemSub-x.x.x.xpi`
2. Zotero → 工具 → 插件 → 右上角齿轮 → Install Plugin From File，选择下载的文件
3. 重启 Zotero

适用于 Zotero 7–10，已在 Zotero 10.0.8 上测试。从 1.2.0 起支持自动更新：发布新版本后，Zotero 会自动检测并安装，无需手动下载。

## 开发

```bash
node tests/test_core.js      # 运行识别规则测试
python scripts/build.py      # 打包到 dist/，并更新 update.json
```

发布新版本：修改 `addon/manifest.json` 中的版本号 → 运行 `scripts/build.py` → 提交并推送 `update.json` → 用 `gh release create v<版本号> dist/ChemSub-<版本号>.xpi` 发布。

识别规则在 `addon/chemsub.js`，菜单、自动处理和撤销在 `addon/plugin.js`。

## 许可证

[MIT](LICENSE)
