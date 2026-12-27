import { it, expect } from "vitest";
import { demo } from "../fixtures/demo";
import { parseSession, rect, summary } from "./model";
import { csv, workbook, report } from "./report";
import * as XLSX from "xlsx";
it("counts all outcomes and categories", () => {
  const stats = summary(demo());
  expect(stats.total).toBe(5);
  expect(stats.severity).toEqual({ High: 2, Medium: 2, Low: 0, Pass: 1 });
  expect(Object.values(stats.category)).toEqual([1, 1, 1, 1, 1]);
});
it("clips reversed drags", () =>
  expect(rect(2, 0.75, -1, -1)).toEqual({ x: 0, y: 0, w: 1, h: 0.75 }));
it.each(["=", " +", "-", "@", "\t"])(
  "quotes CSV and neutralizes %s",
  (prefix) => {
    const s = demo();
    s.findings[0].actual = prefix + 'a,"b"';
    expect(csv(s)).toContain("\"'" + prefix + 'a,""b"""');
  },
);
it("reads both worksheets", () => {
  const b = XLSX.read(workbook(demo()));
  expect(b.SheetNames).toEqual(["Summary", "Findings"]);
  expect(b.Sheets.Findings.L1.v).toBe("Screenshot Ref");
  expect(b.Sheets.Findings.A6.v).toBe("UX-05");
});
it("round trips", () =>
  expect(parseSession(JSON.stringify(demo()))).toEqual(demo()));
it("rejects remote evidence", () => {
  const s = demo();
  s.screenshots[0].dataUrl = "https://example.invalid";
  expect(() => parseSession(JSON.stringify(s))).toThrow();
});
it.each([true, false])("clean English template html=%s", (html) => {
  const s = demo();
  s.screenshots = [];
  for (const f of s.findings) {
    delete f.currentCopyZh;
    delete f.suggestedCopyZh;
    delete f.screenshotId;
    delete f.calloutNumber;
  }
  const out = report(s, 0, html ? new Map() : undefined);
  expect(out).not.toMatch(/[\u3400-\u9fff]|·\s*(?:<|$)| {2}/m);
  expect(out).toContain(
    html ? "Scope &amp; Limitations" : "Scope & Limitations",
  );
});
it("escapes user text and embeds only rendered evidence", () => {
  const s = demo();
  s.context.productName = "<script>";
  const out = report(
    s,
    1,
    new Map(s.screenshots.map((a) => [a.id, "data:image/png;base64,AAAA"])),
  );
  expect(out).not.toContain("<script>");
  expect(out).not.toContain(s.screenshots[0].dataUrl);
  expect(out).toContain("复测检查");
});
