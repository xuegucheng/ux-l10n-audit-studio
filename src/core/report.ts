import * as XLSX from "xlsx";
import {
  summary,
  levels,
  categories,
  type Session,
  type AuditFinding,
} from "./model";
export const scope = [
  "Single-device, single-network observation only. Results cannot represent all regions of China. The client makes all final wording and remediation decisions.",
  "仅限单设备、单网络的单次观察，不能代表全国所有地区。所有文案与修复决策由客户最终决定。",
];
export const contextLabels = [
  [
    "Product",
    "Test goal",
    "Device & OS",
    "Network",
    "Test date",
    "Scope notes",
  ],
  ["产品", "测试目标", "设备与系统", "网络环境", "测试日期", "范围备注"],
];
export const labels = [
  [
    "Issue ID",
    "Step",
    "Screen",
    "Category",
    "Severity",
    "Expected",
    "Actual",
    "Current ZH Copy",
    "Suggested ZH Copy",
    "Rationale",
    "Retest Check",
    "Screenshot Ref",
  ],
  [
    "编号",
    "步骤",
    "页面",
    "分类",
    "严重度",
    "预期",
    "实际",
    "原中文文案",
    "建议中文文案",
    "原因",
    "复测检查",
    "截图引用",
  ],
];
export const local = (v: string, z: number) =>
  z
    ? ([
        "高",
        "中",
        "低",
        "通过",
        "体验阻碍",
        "简中文案",
        "错误与操作指引",
        "布局与截断",
        "网络与加载",
      ][[...levels, ...categories].findIndex((k) => k === v)] ?? v)
    : v;
export const join = (...v: (string | undefined)[]) =>
  v
    .map((x) => x?.trim())
    .filter(Boolean)
    .join(" · ");
export function row(f: AuditFinding, z = 0) {
  return [
    f.id,
    f.step,
    f.screenName,
    local(f.category, z),
    local(f.severity, z),
    f.expected,
    f.actual,
    f.currentCopyZh || "",
    f.suggestedCopyZh || "",
    f.rationaleEn,
    f.retestSteps,
    join(f.screenshotId, f.calloutNumber ? "#" + f.calloutNumber : ""),
  ];
}
const meta = (s: Session, z = 0) =>
  Object.values([
    "productName",
    "auditGoal",
    "deviceAndOs",
    "networkEnv",
    "testDate",
    "auditorScopeNote",
  ] as const).map((k, i) => [contextLabels[z][i], s.context[k]]);
const table = (s: Session) => [labels[0], ...s.findings.map((f) => row(f))];
export function csv(s: Session) {
  return (
    "\ufeff" +
    table(s)
      .map((r) =>
        r
          .map(
            (v) =>
              '"' +
              (/^[\s\u0000]*[=+@-]|^[\t\r\n]/.test(v) ? "'" : "") +
              v.replaceAll('"', '""') +
              '"',
          )
          .join(","),
      )
      .join("\r\n")
  );
}
export function workbook(s: Session) {
  const book = XLSX.utils.book_new(),
    stats = summary(s);
  function add(name: string, data: (string | number)[][]) {
    const sheet = XLSX.utils.aoa_to_sheet(data);
    sheet["!cols"] = data[0].map((_, i) => ({
      wch: Math.min(
        55,
        Math.max(14, ...data.map((r) => String(r[i]).length + 3)),
      ),
    }));
    XLSX.utils.book_append_sheet(book, sheet, name);
  }
  add("Summary", [
    ...meta(s),
    ["Scope & Limitations", scope[0]],
    ["Total", stats.total],
    ...Object.entries(stats.severity),
    ...Object.entries(stats.category),
  ]);
  add("Findings", table(s));
  return XLSX.write(book, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
}
const escape = (v: string) =>
  v
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export function report(
  s: Session,
  z: number,
  images?: ReadonlyMap<string, string>,
) {
  const html = images !== undefined;
  const title = z ? "体验与简中本地化审计" : "UX & Simplified Chinese Audit";
  const heading = (n: number, v: string) =>
    html
      ? "<h" + n + ">" + escape(v) + "</h" + n + ">"
      : "#".repeat(n) + " " + v.replaceAll("<", "&lt;");
  const field = ([k, v]: string[]) =>
    !v.trim()
      ? ""
      : html
        ? '<div class="' +
          (k === labels[z][8]
            ? "suggested"
            : k === labels[z][7]
              ? "current"
              : "detail") +
          '"><b>' +
          escape(k) +
          "</b> " +
          escape(v) +
          "</div>"
        : "- **" + escape(k) + "** " + v.replaceAll("<", "&lt;");
  const stats = summary(s);
  const parts = [
    heading(1, join(s.context.productName, title)),
    ...meta(s, z).slice(1).map(field),
    heading(2, z ? "范围与限制" : "Scope & Limitations"),
    scope[z],
    heading(2, z ? "结果概览" : "Summary"),
    join(...levels.map((k) => local(k, z) + " " + stats.severity[k])),
  ];
  for (const f of s.findings) {
    const r = row(f, z);
    parts.push(
      html ? "<article>" : "",
      heading(2, join(...r.slice(0, 5))),
      ...r.map((v, i) => (i >= 5 ? field([labels[z][i], v]) : "")),
      html ? "</article>" : "",
    );
  }
  if (!images) return parts.filter(Boolean).join("\n\n");
  for (const a of s.screenshots) {
    const url = images.get(a.id);
    if (!url?.startsWith("data:image/png;base64,"))
      throw Error("Missing evidence");
    parts.push(
      "<figure>" +
        heading(2, join(a.id, a.name)) +
        '<img alt="Evidence" src="' +
        escape(url) +
        '"></figure>',
    );
  }
  return (
    '<!doctype html><html lang="' +
    (z ? "zh-CN" : "en") +
    '"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>' +
    escape(title) +
    "</title><style>body{font:16px/1.6 system-ui;color:#18233a;max-width:900px;margin:auto;padding:4%;overflow-wrap:anywhere}article,figure{margin:22px 0;padding:18px;border:1px solid #ccd6df;border-radius:12px}b{color:#14695e;display:inline-block;min-width:160px}h2{font-size:19px}.current{background:#fff0ef}.suggested{background:#def7ef}img{max-width:100%;max-height:75vh}@media print{@page{margin:15mm}body{font-size:10pt;padding:0}article,figure{break-inside:avoid}h2{break-after:avoid}img{max-height:210mm}}</style><body>" +
    parts.join("\n") +
    "</body></html>"
  );
}
