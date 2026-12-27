import { useState } from "react";
import { Plus, Pencil, Trash2, ArrowRight, CheckCheck } from "lucide-react";
import {
  levels,
  categories,
  type Session,
  type AuditFinding,
} from "../core/model";
import { join, labels, local } from "../core/report";
type T = (en: string, zh: string) => string;
export function Findings({
  s,
  save,
  t,
  z,
  focus,
}: {
  s: Session;
  save: (fs: AuditFinding[]) => void;
  t: T;
  z: number;
  focus: string;
}) {
  const [filter, set] = useState(""),
    [draft, edit] = useState<AuditFinding>();
  const fs = s.findings;
  function add() {
    let n = 1;
    while (fs.some((f) => f.id === "UX-" + String(n).padStart(2, "0"))) n++;
    edit({
      id: "UX-" + String(n).padStart(2, "0"),
      category: categories[0],
      severity: "Medium",
      step: String(fs.length + 1),
      screenName: "",
      expected: "",
      actual: "",
      rationaleEn: "",
      retestSteps: "",
    });
  }
  const l = labels[z];
  return (
    <>
      <div className="flex flex-wrap gap-2 mb-4">
        {["", ...levels].map((k) => (
          <button
            key={k}
            className={filter === k ? "primary" : ""}
            onClick={() => set(k)}
          >
            {local(k, z) || t("All", "全部")}
          </button>
        ))}
        <button className="ml-auto" onClick={add}>
          <Plus />
          {t("Add finding", "新增记录")}
        </button>
      </div>
      {draft && (
        <dialog
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onCancel={() => edit(undefined)}
        >
          <form
            className="panel grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              save(
                fs.some((f) => f.id === draft.id)
                  ? fs.map((f) => (f.id === draft.id ? draft : f))
                  : [...fs, draft],
              );
              edit(undefined);
              set("");
            }}
          >
            <h2 className="col-span-full">{draft.id}</h2>
            {(
              [
                "step",
                "screenName",
                "category",
                "severity",
                "expected",
                "actual",
                "currentCopyZh",
                "suggestedCopyZh",
                "rationaleEn",
                "retestSteps",
              ] as const
            ).map((k, i) => (
              <label key={k}>
                {l[i + 1]}
                {k === "category" || k === "severity" ? (
                  <select
                    value={draft[k]}
                    onChange={(e) => edit({ ...draft, [k]: e.target.value })}
                  >
                    {(k === "category" ? categories : levels).map((v) => (
                      <option key={v} value={v}>
                        {local(v, z)}
                      </option>
                    ))}
                  </select>
                ) : (
                  <textarea
                    rows={i < 2 ? 1 : 2}
                    required={!k.endsWith("Zh")}
                    value={draft[k] || ""}
                    onChange={(e) => edit({ ...draft, [k]: e.target.value })}
                  />
                )}
              </label>
            ))}
            <label>
              {l[11]}
              <select
                value={draft.screenshotId || ""}
                onChange={(e) =>
                  edit({
                    ...draft,
                    screenshotId: e.target.value,
                    calloutNumber: undefined,
                  })
                }
              >
                <option value="">—</option>
                {s.screenshots.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("Box number", "编号框")}
              <select
                value={draft.calloutNumber || ""}
                onChange={(e) =>
                  edit({
                    ...draft,
                    calloutNumber: Number(e.target.value) || undefined,
                  })
                }
              >
                <option value="">—</option>
                {s.screenshots
                  .find((a) => a.id === draft.screenshotId)
                  ?.annotations.map(
                    (a) =>
                      a.type === "callout" && (
                        <option key={a.number} value={a.number}>
                          #{a.number}
                        </option>
                      ),
                  )}
              </select>
            </label>
            <button type="button" onClick={() => edit(undefined)}>
              {t("Cancel", "取消")}
            </button>
            <button className="primary">{t("Save finding", "保存记录")}</button>
          </form>
        </dialog>
      )}
      {fs
        .filter((f) => !filter || filter === f.severity)
        .sort((a, b) => Number(b.id === focus) - Number(a.id === focus))
        .map((f) => (
          <article className="panel mb-4" key={f.id}>
            <div className="flex flex-wrap items-center gap-3 mb-3">
              <span className={"pill " + f.severity}>
                {local(f.severity, z)}
              </span>
              <h2>{join(f.id, f.screenName)}</h2>
              <p>
                {join(
                  f.step,
                  local(f.category, z),
                  f.screenshotId,
                  f.calloutNumber ? "#" + f.calloutNumber : "",
                )}
              </p>
              <button className="ml-auto" onClick={() => edit(f)}>
                <Pencil />
                {t("Edit", "编辑")}
              </button>
              <button
                title={t("Delete", "删除")}
                onClick={() => {
                  if (confirm(t("Delete ", "删除 ") + f.id + "?"))
                    save(fs.filter((v) => v !== f));
                }}
              >
                <Trash2 />
              </button>
            </div>
            {([5, 6, 9] as const).map((i, j) => (
              <p key={i}>
                <b>{l[i]} </b>
                {[f.expected, f.actual, f.rationaleEn][j]}
              </p>
            ))}
            {(f.currentCopyZh || f.suggestedCopyZh) && (
              <div className="compare">
                {f.currentCopyZh && (
                  <span>
                    <small>{l[7]}</small>
                    {f.currentCopyZh}
                  </span>
                )}
                {f.currentCopyZh && f.suggestedCopyZh && <ArrowRight />}
                {f.suggestedCopyZh && (
                  <span>
                    <small>{l[8]}</small>
                    {f.suggestedCopyZh}
                  </span>
                )}
              </div>
            )}
            <div className="flex items-center gap-2 mt-3">
              <CheckCheck color="#119374" />
              <b>{l[10]}</b>
              {f.retestSteps}
            </div>
          </article>
        ))}
      {!fs.some((f) => !filter || filter === f.severity) && (
        <p>{t("No matching findings.", "没有符合条件的记录。")}</p>
      )}
    </>
  );
}
