import { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ScanLine,
  ShieldCheck,
  Plus,
  FolderOpen,
  RotateCcw,
  ArrowRight,
  ArrowLeft,
  ChevronRight,
  ChartNoAxesColumn,
  ClipboardList,
  Images,
  Check,
  Globe2,
} from "lucide-react";
import { demo } from "./fixtures/demo";
import {
  blank,
  parseSession,
  levels,
  summary,
  type Session,
} from "./core/model";
import { scope, contextLabels, local } from "./core/report";
import { Editor, decode } from "./components/Canvas";
import { Findings } from "./components/Findings";
import { Export } from "./components/Export";
import "./style.css";
function App() {
  const [s, update] = useState<Session>(demo),
    [step, go] = useState(0),
    [z, lang] = useState(0),
    [dirty, mark] = useState(false),
    [focus, select] = useState(""),
    [saved, feedback] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const t = (en: string, zh: string) => (z ? zh : en);
  const titles = z
    ? ["测试背景", "截图批注与打码", "记录与审阅问题", "导出客户报告"]
    : [
        "Test Context",
        "Annotate & Redact Screenshots",
        "Log & Review Findings",
        "Export Client Report",
      ];
  function change(next: Session) {
    mark(true);
    update(next);
  }
  function replace(next: Session) {
    if (
      dirty &&
      !confirm(
        t(
          "Replace unsaved work? Export JSON first to keep it.",
          "替换未保存的项目？如需保留，请先导出 JSON。",
        ),
      )
    )
      return;
    mark(false);
    update(next);
    go(0);
    select("");
  }
  useEffect(() => {
    document.documentElement.lang = z ? "zh-CN" : "en";
  }, [z]);
  useEffect(() => {
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    if (dirty) window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const stats = summary(s);
  function move(i: number, id = "") {
    select(id);
    go(i);
    window.scrollTo(0, 0);
  }
  return (
    <>
      <div className="privacy">
        <ShieldCheck />
        {t(
          "100% Local Offline — Screenshots never leave this browser",
          "100% 本地离线 — 截图与数据绝不离开当前浏览器",
        )}
      </div>
      <header>
        <div className="wrap flex items-center flex-wrap gap-3">
          <div className="logo">
            <ScanLine />
          </div>
          <strong className="mr-auto text-xl tracking-tight">
            UX L10n Audit Studio
          </strong>
          <button className="plain" onClick={() => replace(demo())}>
            <RotateCcw />
            {t("Load Built-in Demo (5 Findings)", "加载内置演示（5 条记录）")}
          </button>
          <button className="plain" onClick={() => lang(1 - z)}>
            <Globe2 />
            <span className={z ? "muted" : ""}>EN</span> /{" "}
            <span className={z ? "" : "muted"}>中文</span>
          </button>
        </div>
      </header>
      <main className="wrap">
        <nav>
          {titles.map((v, i) => (
            <button
              key={i}
              className={i === step ? "active" : ""}
              onClick={() => move(i)}
            >
              <i>{i < step ? <Check /> : i + 1}</i>
              {v}
            </button>
          ))}
        </nav>
        <div className="heading">
          <div className="mr-auto">
            <h1>{titles[step]}</h1>
            <p>
              {
                [
                  t(
                    "Define the product, environment and scope of your audit.",
                    "设置审计产品、测试环境与范围。",
                  ),
                  t(
                    "Mark issues and cover sensitive details before sharing.",
                    "标记问题并在分享前遮盖敏感信息。",
                  ),
                  t(
                    "Document observations, copy changes and retest checks.",
                    "记录观察结果、文案修改与复测检查。",
                  ),
                  t(
                    "Review all redactions and written content before sharing.",
                    "分享前请核对打码区域与文字内容。",
                  ),
                ][step]
              }
            </p>
          </div>
          {step === 0 && (
            <>
              <button onClick={() => file.current?.click()}>
                <FolderOpen />
                {t("Open JSON", "打开 JSON")}
              </button>
              <input
                hidden
                ref={file}
                type="file"
                accept=".json"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  try {
                    const next = parseSession(await f.text());
                    for (const a of next.screenshots) {
                      const img = await decode(a.dataUrl);
                      if (
                        img.naturalWidth !== a.width ||
                        img.naturalHeight !== a.height
                      )
                        throw Error();
                    }
                    replace(next);
                  } catch {
                    alert(t("Invalid session file", "会话文件无效"));
                  }
                }}
              />
              <button
                onClick={() =>
                  replace({
                    context: {
                      ...blank,
                      testDate: new Date().toISOString().slice(0, 10),
                    },
                    screenshots: [],
                    findings: [],
                  })
                }
              >
                <Plus />
                {t("New audit", "新建审计")}
              </button>
            </>
          )}
        </div>
        {step === 0 && (
          <div className="layout">
            <section className="panel">
              <h2>
                <ClipboardList />
                {t("Audit details", "审计信息")}
              </h2>
              <div className="fields">
                {(
                  [
                    "productName",
                    "testDate",
                    "auditGoal",
                    "deviceAndOs",
                    "networkEnv",
                    "auditorScopeNote",
                  ] as const
                ).map((k) => {
                  const props = {
                    value: s.context[k],
                    onChange: (
                      e: React.ChangeEvent<
                        HTMLInputElement | HTMLTextAreaElement
                      >,
                    ) =>
                      change({
                        ...s,
                        context: { ...s.context, [k]: e.target.value },
                      }),
                  };
                  const wide = k === "auditGoal" || k === "auditorScopeNote";
                  return (
                    <label key={k} className={wide ? "col-span-full" : ""}>
                      {contextLabels[z][Object.keys(blank).indexOf(k)]}
                      {wide ? (
                        <textarea rows={2} {...props} />
                      ) : (
                        <input
                          type={k === "testDate" ? "date" : "text"}
                          {...props}
                        />
                      )}
                    </label>
                  );
                })}
              </div>
              <div className="scope">
                <ShieldCheck />
                {scope[z]}
              </div>
            </section>
            <aside className="panel overview">
              <h2>
                <ChartNoAxesColumn />
                {t("Audit overview", "审计概览")}
              </h2>
              <div className="totals">
                <strong>{stats.total}</strong>
                {t("Findings", "条记录")}
                <Images />
                {s.screenshots.length} {t("Screenshots", "张截图")}
              </div>
              <div className="bar">
                {levels.map((k) => (
                  <div
                    key={k}
                    className={k}
                    style={{ flex: stats.severity[k] }}
                  />
                ))}
              </div>
              <div className="legend">
                {levels.map((k) => (
                  <span key={k}>
                    <i className={k} />
                    {local(k, z)} <b>{stats.severity[k]}</b>
                  </span>
                ))}
              </div>
              <div className="flex justify-between items-center mt-7 mb-2">
                <b>{t("Findings", "问题记录")}</b>
                <button className="link" onClick={() => move(2)}>
                  {t("Review all", "查看全部")}
                  <ArrowRight />
                </button>
              </div>
              {s.findings.slice(0, 5).map((f) => (
                <button
                  key={f.id}
                  className="item"
                  onClick={() => move(2, f.id)}
                >
                  <small>{f.id}</small>
                  <span className="truncate mr-auto">{f.screenName}</span>
                  <span className={"pill " + f.severity}>
                    {local(f.severity, z)}
                  </span>
                  <ChevronRight />
                </button>
              ))}
              {!stats.total && (
                <p>{t("Add findings in step 3.", "在第 3 步添加记录。")}</p>
              )}
            </aside>
          </div>
        )}
        {step === 1 && (
          <Editor
            t={t}
            assets={s.screenshots}
            change={(screenshots) =>
              change({
                ...s,
                screenshots,
                findings: s.findings.map((f) => {
                  const a = screenshots.find((a) => a.id === f.screenshotId);
                  return {
                    ...f,
                    screenshotId: a?.id,
                    calloutNumber: a?.annotations.some(
                      (m) =>
                        m.type === "callout" && m.number === f.calloutNumber,
                    )
                      ? f.calloutNumber
                      : undefined,
                  };
                }),
              })
            }
          />
        )}
        {step === 2 && (
          <Findings
            s={s}
            save={(findings) => {
              change({ ...s, findings });
              feedback(t("Saved ✓", "已保存 ✓"));
              setTimeout(() => feedback(""), 2200);
            }}
            t={t}
            z={z}
            focus={focus}
          />
        )}
        {step === 3 && <Export s={s} z={z} />}
        <footer>
          {step > 0 && (
            <button onClick={() => move(step - 1)}>
              <ArrowLeft />
              {t("Back", "上一步")}
            </button>
          )}
          <small>
            {t(
              "Memory only · Export JSON to keep your work",
              "仅保存在内存中 · 请导出 JSON 留存",
            )}
          </small>
          {step < 3 && (
            <button className="primary ml-auto" onClick={() => move(step + 1)}>
              {t("Next", "下一步")} · {titles[step + 1]}
              <ArrowRight />
            </button>
          )}
        </footer>
        {saved && <div className="toast">{saved}</div>}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
