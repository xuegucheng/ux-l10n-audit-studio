import { useEffect, useRef, useState } from "react";
import {
  SquareDashed,
  Square,
  Undo2,
  Trash2,
  Upload,
  ImagePlus,
} from "lucide-react";
import { rect, type Annotation, type ScreenshotAsset } from "../core/model";
export async function decode(src: string) {
  const img = new Image();
  img.src = src;
  await img.decode();
  if (img.naturalWidth * img.naturalHeight > 64000000) throw Error();
  return img;
}
function paint(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  marks: Annotation[],
  selected = -1,
) {
  const W = (canvas.width = img.naturalWidth),
    H = (canvas.height = img.naturalHeight);
  const g = canvas.getContext("2d")!;
  g.drawImage(img, 0, 0);
  const r = Math.max(10, Math.min(W, H) * 0.028);
  for (const a of marks) {
    const x = W * a.x,
      y = H * a.y,
      w = W * a.w,
      h = H * a.h;
    if (a.type === "redact") {
      g.fillStyle = "#000";
      g.fillRect(
        Math.floor(x),
        Math.floor(y),
        Math.ceil(x + w) - Math.floor(x),
        Math.ceil(y + h) - Math.floor(y),
      );
    } else {
      g.strokeStyle = g.fillStyle = "#e31f39";
      g.lineWidth = r / 5;
      g.strokeRect(x, y, w, h);
      const cx = Math.max(r, x),
        cy = Math.max(r, y);
      g.beginPath();
      g.arc(cx, cy, r, 0, 7);
      g.fill();
      g.fillStyle = "white";
      g.font = "bold " + r + "px Arial";
      g.textBaseline = "middle";
      g.textAlign = "center";
      g.fillText(String(a.number), cx, cy, r * 1.7);
    }
  }
  const a = marks[selected];
  if (a) {
    g.setLineDash([6, 5]);
    g.strokeStyle = "#8974ff";
    g.lineWidth = 3;
    g.strokeRect(W * a.x - 4, H * a.y - 4, W * a.w + 8, H * a.h + 8);
  }
}
export async function renderImages(assets: ScreenshotAsset[]) {
  const images = new Map<string, string>();
  for (const a of assets) {
    const c = document.createElement("canvas");
    paint(c, await decode(a.dataUrl), a.annotations);
    const url = c.toDataURL();
    if (!url.startsWith("data:image/png;")) throw Error();
    images.set(a.id, url);
  }
  return images;
}
type T = (en: string, zh: string) => string;
export function Editor({
  assets,
  change,
  t,
}: {
  assets: ScreenshotAsset[];
  change: (a: ScreenshotAsset[]) => void;
  t: T;
}) {
  const [index, set] = useState(0);
  const a = assets[index];
  async function upload(files: FileList) {
    try {
      const added: ScreenshotAsset[] = [];
      for (const file of Array.from(files)) {
        if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw Error();
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result));
          r.onerror = reject;
          r.readAsDataURL(file);
        });
        const img = await decode(dataUrl);
        added.push({
          id: "S-" + crypto.randomUUID().slice(0, 8),
          dataUrl,
          name: file.name,
          width: img.naturalWidth,
          height: img.naturalHeight,
          annotations: [],
        });
      }
      if (added.length) {
        change([...assets, ...added]);
        set(assets.length);
      }
    } catch {
      alert(
        t(
          "Use valid PNG, JPG or WebP images up to 64 MP.",
          "请使用有效的 PNG、JPG 或 WebP 图片，最多 6400 万像素。",
        ),
      );
    }
  }
  return (
    <div className="layout reverse">
      <aside className="panel">
        <label
          className="drop"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void upload(e.dataTransfer.files);
          }}
        >
          <ImagePlus size={26} />
          {t("Drop or upload screenshots", "拖入或上传截图")}
          <small>PNG / JPG / WebP</small>
          <input
            hidden
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              if (e.target.files) void upload(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
        {assets.map((s, i) => (
          <button
            className={"asset " + (index === i ? "on" : "")}
            key={s.id}
            onClick={() => set(i)}
          >
            <span className="truncate">{s.name}</span>
            <small>{s.annotations.length}</small>
          </button>
        ))}
      </aside>
      {a ? (
        <Board
          key={a.id}
          a={a}
          t={t}
          update={(annotations) =>
            change(assets.map((s) => (s === a ? { ...a, annotations } : s)))
          }
          remove={() => {
            if (
              confirm(
                t(
                  "Remove screenshot and unlink findings?",
                  "删除截图并取消问题关联？",
                ),
              )
            ) {
              set(0);
              change(assets.filter((s) => a !== s));
            }
          }}
        />
      ) : (
        <div className="panel grid place-items-center">
          <Upload />
        </div>
      )}
    </div>
  );
}
function Board({
  a,
  t,
  update,
  remove,
}: {
  a: ScreenshotAsset;
  t: T;
  update: (b: Annotation[]) => void;
  remove: () => void;
}) {
  const [box, tool] = useState(true),
    [sel, select] = useState(-1),
    [img, load] = useState<HTMLImageElement>(),
    [preview, draft] = useState<Annotation>();
  const canvas = useRef<HTMLCanvasElement>(null),
    start = useRef<number[]>([]),
    marks = a.annotations;
  useEffect(() => {
    decode(a.dataUrl).then(load);
  }, [a]);
  useEffect(() => {
    if (img)
      paint(canvas.current!, img, preview ? [...marks, preview] : marks, sel);
  }, [img, marks, preview, sel]);
  function point(e: React.PointerEvent) {
    const b = e.currentTarget.getBoundingClientRect();
    return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height];
  }
  function mark(e: React.PointerEvent): Annotation {
    const [x, y] = start.current,
      [u, v] = point(e),
      b = rect(x, y, u, v);
    return box
      ? {
          ...b,
          type: "callout",
          number:
            1 +
            Math.max(
              0,
              ...marks.map((m) => (m.type === "callout" ? m.number : 0)),
            ),
        }
      : { ...b, type: "redact" };
  }
  function commit(m: Annotation[]) {
    update(m);
    select(-1);
  }
  return (
    <section className="panel">
      <div className="flex flex-wrap gap-2">
        <button className={box ? "primary" : ""} onClick={() => tool(true)}>
          <SquareDashed />
          {t("# Box", "# 编号框")}
        </button>
        <button className={!box ? "primary" : ""} onClick={() => tool(false)}>
          <Square fill="currentColor" />
          {t("Redact", "打码")}
        </button>
        <button
          disabled={!marks.length}
          onClick={() => commit(marks.slice(0, -1))}
        >
          <Undo2 />
          {t("Undo", "撤销")}
        </button>
        <button
          disabled={sel < 0}
          onClick={() => commit(marks.filter((_, i) => i !== sel))}
        >
          {t("Delete Selected", "删除所选")}
        </button>
        <button disabled={!marks.length} onClick={() => commit([])}>
          {t("Clear", "清空")}
        </button>
        <button title={t("Remove screenshot", "删除截图")} onClick={remove}>
          <Trash2 />
        </button>
      </div>
      <p className="my-4">
        {t(
          "Drag to draw. Click a mark to select it.",
          "拖动绘制，单击已有标注即可选中。",
        )}
      </p>
      <canvas
        ref={canvas}
        className="max-w-full max-h-[60vh] mx-auto touch-none cursor-crosshair"
        onPointerDown={(e) => {
          if (!e.isPrimary) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          start.current = point(e);
          select(-1);
        }}
        onPointerMove={(e) => {
          if (e.isPrimary && start.current.length) draft(mark(e));
        }}
        onPointerCancel={() => {
          start.current = [];
          draft(undefined);
        }}
        onPointerUp={(e) => {
          if (!e.isPrimary || !start.current.length) return;
          const m = mark(e),
            [x, y] = start.current;
          start.current = [];
          draft(undefined);
          if (m.w * a.width >= 1 && m.h * a.height >= 1) commit([...marks, m]);
          else
            marks.forEach((b, i) => {
              if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h)
                select(i);
            });
        }}
      />
    </section>
  );
}
