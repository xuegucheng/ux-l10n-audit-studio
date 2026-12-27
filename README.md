# UX L10n Audit Studio

**[Open the live demo](https://xuegucheng.github.io/ux-l10n-audit-studio/) · [Download v1.0.0 offline HTML](https://github.com/xuegucheng/ux-l10n-audit-studio/releases/download/v1.0.0/index.html)**

Save `index.html` and double-click it in a modern desktop browser. You can disconnect before opening it. No Node.js, installation or account is needed to run the downloaded file.

Turn a manual walkthrough into a bilingual UX and Simplified Chinese copy review. The app starts with five fictional observations and four simulated PNG screens. Switch between English and 中文 at any time. Report labels follow the selected export language. Your observations stay in the language you wrote them in.

## Try the fictional audit

| ID | Screen and outcome | Observation | Recommendation or retest |
| --- | --- | --- | --- |
| UX-01 | Inventory · High | 无效数据 → 第 18 行缺少仓库名称，请补全后重新导入。 | Omit the warehouse on row 18, correct it and retry. |
| UX-02 | Checkout · Medium | 提交命令 → 提交订单 · 自由运送 → 免运费 | Check both labels before confirmation. |
| UX-03 | Mobile delivery · Medium | 查看预计运费与关税说明 overlaps the price at 375px. | Allow wrapping and check the price remains visible. |
| UX-04 | Storefront · High | Fonts and static assets delay first paint for a simulated 8.4 seconds. | Retest a cold load with fallback fonts. |
| UX-05 | Order summary · Pass | Tax and shipping are visible before checkout. | Preserve this passing check in the next review. |

## From evidence to delivery

1. **Test Context** — Choose New audit or Open JSON. Record the product, goal, device, OS, network, date and limits. You can reopen [the sample](samples/demo-audit-session.json).
2. **Annotate & Redact Screenshots** — Drop PNG, JPG or WebP files on the upload area. Drag a numbered box around a problem. Use Redact over private details. Click a mark to select it. Undo removes the last mark on the current image.
3. **Log & Review Findings** — Add or edit observations. Link an image and box number, compare copy, and record how to verify each fix. Filter by severity to plan retesting.
4. **Export Client Report** — Open the EN or ZH HTML locally and print to PDF. Each screenshot is flattened with Canvas and embedded once in the evidence section. The XLSX includes Summary and Findings. CSV carries the same finding columns in one flat table. Copy or download a Markdown summary for a milestone update.

**Keep session JSON private.** It includes the original unredacted images so marks can be changed later. Work lives in memory until you export it. Save JSON before closing or refreshing. Check every screenshot, file name and free-text field before delivery. Drawing a mask covers pixels only. Remove unused images as the HTML includes all of them.

## What this tool does NOT do

- No cloud uploads, database, telemetry or external API calls. The online demo needs an initial page load. The standalone file contains all app code and styles.
- No screen recording, crawling, remote access, VPN or simulated location changes.
- No real payments, proxy identity verification or specialist legal, medical or financial translation.
- No nationwide conclusions from one test. One device on one network represents a single observation. The client decides all final copy and fixes.

## Develop and verify

Use Node.js 24 and npm. Installing dependencies requires network access, including the official SheetJS distribution. From a checkout run:

```sh
npm ci
npm run dev
```

For release checks, stop the dev server and run:

```sh
npm test
npm run build
npm run smoke
```

Vitest checks the model and exports. The optional smoke test uses an installed Chrome browser through Playwright Core, opens the built file offline, checks redacted pixels, downloads and JSON restore, then checks a 375px viewport. The only build artifact is `dist/index.html`. Pushes to main run tests and deploy the build through GitHub Actions with Pages set to GitHub Actions.

React, TypeScript and Tailwind power the four steps in `src/components` and `src/main.tsx`. Pure TypeScript in `src/core` handles validation, statistics and document generation. The browser supplies flattened PNGs to the HTML renderer. Vite and vite-plugin-singlefile inline the app.

## 简中速览

下载顶部的单文件，断网双击打开。先填写测试背景，再上传截图、拖动编号框或黑色遮罩，逐条记录问题和复测方法，最后导出中英文报告。浏览器打印可另存 PDF。所有案例均为虚构。

**关闭前请导出 JSON。该文件包含未打码原图，仅供内部续编。** 交付前请检查报告内所有截图、文件名和文字。单设备、单网络的单次观察不能代表全国，文案和修复由客户最终决定。

[MIT License](LICENSE) · UX L10n Audit Studio Contributors
