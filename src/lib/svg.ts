export interface Layer {
  /** The raw SVG element id, used as a stable key. */
  id: string;
  /** Human friendly label shown in the UI. */
  name: string;
  /** The original fill colour shipped in the SVG (expanded 6-digit hex). */
  defaultColor: string;
  /** How many fillable shapes live inside this zone. */
  shapeCount: number;
}

const NONE = "none";

/** Turn an id like "FRONT_LOGO_PATCH" / "PIPING-2" into "Front Logo Patch" / "Piping 2". */
export function prettify(id: string): string {
  return id
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Expand shorthand (#fff) to full (#ffffff) and lowercase, so <input type=color> is happy. */
export function expandHex(color: string): string {
  const c = color.trim().toLowerCase();
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(c);
  if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`;
  return c;
}

/** Every shape inside a zone that carries a paintable fill (skips outlines/stitching with fill="none"). */
function fillTargets(layerEl: Element): Element[] {
  const targets: Element[] = [];
  const consider = (el: Element) => {
    const f = el.getAttribute("fill");
    if (f && f.toLowerCase() !== NONE) targets.push(el);
  };
  consider(layerEl);
  layerEl.querySelectorAll("[fill]").forEach(consider);
  return targets;
}

/** Read the editable zones (direct id'd children of the <svg>) and their default colours. */
export function parseLayers(svg: SVGSVGElement): Layer[] {
  const layers: Layer[] = [];
  for (const child of Array.from(svg.children)) {
    const id = child.getAttribute("id");
    if (!id) continue;
    const targets = fillTargets(child);
    if (targets.length === 0) continue;
    const name = child.getAttribute("data-name") || id;
    const firstFill = targets[0].getAttribute("fill") || "#cccccc";
    layers.push({
      id,
      name: prettify(name),
      defaultColor: expandHex(firstFill),
      shapeCount: targets.length,
    });
  }
  return layers;
}

/** Paint every zone in the colour map onto the live SVG. */
export function applyColors(svg: SVGSVGElement, colors: Record<string, string>) {
  for (const [id, color] of Object.entries(colors)) {
    const layerEl = svg.querySelector(`#${CSS.escape(id)}`);
    if (!layerEl) continue;
    for (const target of fillTargets(layerEl)) {
      target.setAttribute("fill", color);
    }
  }
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Bounding box of an element expressed in the SVG's own viewBox coordinate
 * system. Uses screen rects + the inverse screen CTM so element-level
 * transforms and viewBox scaling are all accounted for.
 */
export function bboxInSvg(svg: SVGSVGElement, el: Element): Box | null {
  const ctm = svg.getScreenCTM();
  if (!ctm) return null;
  const rect = (el as SVGGraphicsElement).getBoundingClientRect();
  const inv = ctm.inverse();
  const p1 = svg.createSVGPoint();
  p1.x = rect.left;
  p1.y = rect.top;
  const p2 = svg.createSVGPoint();
  p2.x = rect.right;
  p2.y = rect.bottom;
  const a = p1.matrixTransform(inv);
  const b = p2.matrixTransform(inv);
  return { x: a.x, y: a.y, width: b.x - a.x, height: b.y - a.y };
}

/** Pixels-per-viewBox-unit, used to convert pointer deltas into SVG units. */
export function svgScale(svg: SVGSVGElement): number {
  const ctm = svg.getScreenCTM();
  return ctm ? ctm.a : 1;
}

function triggerDownload(href: string, filename: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function downloadJSON(data: unknown, filename: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  triggerDownload(url, filename);
  URL.revokeObjectURL(url);
}

/** Rasterise the current SVG to a high-resolution PNG and download it. */
export function exportPNG(
  svg: SVGSVGElement,
  filename: string,
  options: { scale?: number; background?: string | null } = {}
): Promise<void> {
  const { scale = 3, background = null } = options;
  const vb = svg.viewBox.baseVal;
  const width = vb && vb.width ? vb.width : svg.clientWidth || 1024;
  const height = vb && vb.height ? vb.height : svg.clientHeight || 1024;

  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));

  // Strip interactive-only artefacts so the export is a clean product render.
  clone.querySelectorAll(".champ-hover, .champ-selected").forEach((el) => {
    el.classList.remove("champ-hover", "champ-selected");
  });
  clone.querySelectorAll("[data-editable]").forEach((el) => {
    el.removeAttribute("data-editable");
    (el as HTMLElement).style.cursor = "";
  });
  clone.querySelectorAll("[data-drag]").forEach((el) => {
    el.removeAttribute("data-drag");
    (el as HTMLElement).style.cursor = "";
  });

  const xml = new XMLSerializer().serializeToString(clone);
  const src = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(xml)))}`;

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas 2D context unavailable"));
        return;
      }
      if (background) {
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error("PNG encoding failed"));
          return;
        }
        const url = URL.createObjectURL(blob);
        triggerDownload(url, filename);
        URL.revokeObjectURL(url);
        resolve();
      }, "image/png");
    };
    img.onerror = () => reject(new Error("Failed to rasterise SVG"));
    img.src = src;
  });
}

export function randomHex(): string {
  return `#${Math.floor(Math.random() * 0xffffff)
    .toString(16)
    .padStart(6, "0")}`;
}
