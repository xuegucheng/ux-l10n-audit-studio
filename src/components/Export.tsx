import { useState } from "react";
import {
  Download,
  Copy,
  FileText,
  Table2,
  FileJson,
  Code2,
} from "lucide-react";
import { type Session } from "../core/model";
import { csv, workbook, report, scope } from "../core/report";
import { renderImages } from "./Canvas";
function Action({
  name,
  run,
  copy = false,
  z,
}: {
  name: string;
  run: () => Promise<void> | void;
  copy?: boolean;
  z: number;
}) {
  const [feedback, set] = useState("");
  return (
    <button
      onClick={async () => {
        try {
          await run();
          set(
            copy ? (z ? "已复制 ✓" : "Copied ✓") : z ? "已保存 ✓" : "Saved ✓",
          );
        } catch {
          set(z ? "操作失败" : "Failed");
        }
        setTimeout(() => set(""), 2400);
      }}
    >
      {copy ? <Copy /> : <Download />}
      {feedback || name}
    </button>
  );
}
function download(name: string, data: string | ArrayBuffer) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([data], { type: "application/octet-stream" }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export function Export({ s, z }: { s: Session; z: number }) {
  return (
    <section className="panel">
      <p>{scope[z]}</p>
      {[
        [Code2, "Client report", "客户报告", "HTML"],
        [Table2, "Issue list", "问题清单", "Excel / CSV"],
        [FileText, "Delivery summary", "交付摘要", "Markdown"],
        [FileJson, "Editable session", "可编辑会话", "JSON"],
      ].map(([Icon, en, zh, format], i) => (
        <div className="export" key={i}>
          <Icon />
          <div className="mr-auto">
            <h2>{String(z ? zh : en)}</h2>
            <p>{String(format)}</p>
            {i === 3 && (
              <strong className="text-red-700">
                {z
                  ? "含未打码原图，仅供内部保存。"
                  : "Contains unredacted originals. Keep private."}
              </strong>
            )}
          </div>
          {i === 0 &&
            ["en", "zh"].map((lang, j) => (
              <Action
                z={z}
                key={lang}
                name={j ? "中文" : "EN"}
                run={async () =>
                  download(
                    "ux_audit_report_" + lang + ".html",
                    report(s, j, await renderImages(s.screenshots)),
                  )
                }
              />
            ))}
          {i === 1 && (
            <>
              <Action
                z={z}
                name="XLSX"
                run={() => download("ux_audit_issues.xlsx", workbook(s))}
              />
              <Action
                z={z}
                name="CSV"
                run={() => download("ux_audit_issues.csv", csv(s))}
              />
            </>
          )}
          {i === 2 &&
            ["en", "zh"].map((lang, j) => (
              <div className="flex gap-2" key={lang}>
                <Action
                  z={z}
                  name={j ? "中文" : "EN"}
                  run={() =>
                    download("audit_summary_" + lang + ".md", report(s, j))
                  }
                />
                <Action
                  z={z}
                  name={(z ? "复制 " : "Copy ") + lang.toUpperCase()}
                  copy
                  run={() => navigator.clipboard.writeText(report(s, j))}
                />
              </div>
            ))}
          {i === 3 && (
            <Action
              z={z}
              name="JSON"
              run={() =>
                download("audit_session.json", JSON.stringify(s, null, 2))
              }
            />
          )}
        </div>
      ))}
    </section>
  );
}
