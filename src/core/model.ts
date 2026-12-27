export const categories = [
  "UX Friction",
  "Simplified Chinese Copy",
  "Error Message / Actionability",
  "Layout / Truncation",
  "Network / Loading",
] as const;
export const levels = ["High", "Medium", "Low", "Pass"] as const;
export const blank = {
  productName: "",
  auditGoal: "",
  deviceAndOs: "",
  networkEnv: "",
  testDate: "",
  auditorScopeNote: "",
};
export type AuditContext = typeof blank;
export type AuditFinding = {
  id: string;
  step: string;
  screenName: string;
  category: (typeof categories)[number];
  severity: (typeof levels)[number];
  expected: string;
  actual: string;
  currentCopyZh?: string;
  suggestedCopyZh?: string;
  rationaleEn: string;
  retestSteps: string;
  screenshotId?: string;
  calloutNumber?: number;
};
export type Annotation = { x: number; y: number; w: number; h: number } & (
  { type: "callout"; number: number } | { type: "redact" }
);
export type ScreenshotAsset = {
  id: string;
  name: string;
  dataUrl: string;
  width: number;
  height: number;
  annotations: Annotation[];
};
export type Session = {
  context: AuditContext;
  screenshots: ScreenshotAsset[];
  findings: AuditFinding[];
};
export function rect(x: number, y: number, a: number, b: number) {
  const clamp = (n: number) => Math.min(1, Math.max(0, n));
  const [l, r] = [clamp(x), clamp(a)].sort((i, j) => i - j),
    [t, d] = [clamp(y), clamp(b)].sort((i, j) => i - j);
  return { x: l, y: t, w: r - l, h: d - t };
}
export function summary(s: Session) {
  const count = <T extends string>(
    keys: readonly T[],
    field: "category" | "severity",
  ) =>
    Object.fromEntries(
      keys.map((k) => [k, s.findings.filter((f) => f[field] === k).length]),
    ) as Record<T, number>;
  return {
    total: s.findings.length,
    severity: count(levels, "severity"),
    category: count(categories, "category"),
  };
}
export function parseSession(json: string): Session {
  const s: Session = JSON.parse(json);
  const strings = (...fields: unknown[]) =>
    fields.every((x) => typeof x === "string");
  const pos = (v: unknown) => Number.isSafeInteger(v) && Number(v) > 0;
  const unique = (xs: unknown[]) => new Set(xs).size === xs.length;
  if (
    !strings(
      ...Object.keys(blank).map((k) => s.context[k as keyof AuditContext]),
    ) ||
    !Array.isArray(s.screenshots) ||
    !Array.isArray(s.findings) ||
    !unique(s.screenshots.map((a) => a.id)) ||
    !unique(s.findings.map((f) => f.id)) ||
    !s.screenshots.every(
      (a) =>
        a.id &&
        strings(a.name, a.id, a.dataUrl) &&
        /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(
          a.dataUrl,
        ) &&
        pos(a.width) &&
        pos(a.height) &&
        a.width * a.height <= 64000000 &&
        Array.isArray(a.annotations) &&
        unique(
          a.annotations.flatMap((b) =>
            b.type === "callout" ? [b.number] : [],
          ),
        ) &&
        a.annotations.every(
          (b) =>
            (b.type === "redact" || (b.type === "callout" && pos(b.number))) &&
            [b.x, b.y, b.w, b.h].every(
              (n) => Number.isFinite(n) && n >= 0 && n <= 1,
            ) &&
            b.x + b.w <= 1.00000001 &&
            b.y + b.h <= 1.00000001 &&
            b.w > 0 &&
            b.h > 0,
        ),
    ) ||
    !s.findings.every(
      (f) =>
        f.id &&
        strings(
          f.id,
          f.step,
          f.screenName,
          f.expected,
          f.actual,
          f.rationaleEn,
          f.retestSteps,
          f.currentCopyZh ?? "",
          f.suggestedCopyZh ?? "",
          f.screenshotId ?? "",
        ) &&
        levels.includes(f.severity) &&
        categories.includes(f.category) &&
        ((!f.screenshotId && !f.calloutNumber) ||
          s.screenshots.some(
            (a) =>
              a.id === f.screenshotId &&
              (f.calloutNumber === undefined ||
                a.annotations.some(
                  (b) => b.type === "callout" && b.number === f.calloutNumber,
                )),
          )),
    )
  )
    throw Error("Invalid session");
  return s;
}
