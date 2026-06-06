import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import padRaw from "./assets/CHAMP-PAD.svg?raw";
import gloveRaw from "./assets/CHAMP-GLOVE.svg?raw";
import {
  applyColors,
  bboxInSvg,
  downloadJSON,
  exportPNG,
  parseLayers,
  prettify,
  randomHex,
  svgScale,
  type Box,
  type Layer,
} from "./lib/svg";
import {
  EXCLUDED_LAYER_IDS,
  GROUPS,
  LOGO_TARGET,
  labelFor,
  type GearKey,
} from "./lib/labels";
import { PRESETS, buildPresetColors } from "./lib/presets";
import { type LogoModel } from "./lib/personalization";
import LayerControl from "./components/LayerControl";
import PresetBar from "./components/PresetBar";
import PersonalizePanel from "./components/PersonalizePanel";

const SVGS: Record<GearKey, string> = { pad: padRaw, glove: gloveRaw };
const GEAR_META: Record<GearKey, { label: string; tagline: string }> = {
  pad: { label: "Batting Pads", tagline: "Leg Guard · Pro Series" },
  glove: { label: "Batting Gloves", tagline: "Test Series · Player Edition" },
};
const STORAGE_KEY = "champ-by-you/v2";

type ColorMap = Record<string, string>;
type DragSession = {
  el: Element;
  scale: number;
  startX: number;
  startY: number;
  box: Box;
  w: number;
  h: number;
  freeX: number;
  freeY: number;
  startOx: number;
  startOy: number;
  curOx?: number;
  curOy?: number;
};

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

interface Saved {
  colors?: Record<GearKey, ColorMap>;
  logos?: Record<GearKey, LogoModel | null>;
}

function loadSaved(): Saved | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const saved = useRef<Saved | null>(loadSaved()).current;

  const [gear, setGear] = useState<GearKey>("pad");
  const [colors, setColors] = useState<Record<GearKey, ColorMap>>(
    saved?.colors ?? { pad: {}, glove: {} }
  );
  const [layers, setLayers] = useState<Record<GearKey, Layer[]>>({
    pad: [],
    glove: [],
  });
  const [logos, setLogos] = useState<Record<GearKey, LogoModel | null>>(
    saved?.logos ?? { pad: null, glove: null }
  );
  const [activePreset, setActivePreset] = useState<
    Record<GearKey, string | null>
  >({ pad: null, glove: null });
  const [panelTab, setPanelTab] = useState<"design" | "personalize">("design");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<{
    name: string;
    x: number;
    y: number;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const hostRef = useRef<HTMLDivElement>(null);
  const controlRefs = useRef(new Map<string, HTMLDivElement>());
  const dragRef = useRef<DragSession | null>(null);

  // Mirrors so DOM event handlers always read the latest values.
  const gearRef = useRef(gear);
  const colorsRef = useRef(colors);
  const logosRef = useRef(logos);
  gearRef.current = gear;
  colorsRef.current = colors;
  logosRef.current = logos;

  const getSvg = useCallback(
    () => hostRef.current?.querySelector("svg") as SVGSVGElement | null,
    []
  );

  const flash = useCallback((message: string) => {
    setToast(message);
    window.clearTimeout((flash as { _t?: number })._t);
    (flash as { _t?: number })._t = window.setTimeout(
      () => setToast(null),
      2200
    );
  }, []);

  /* ----- Drag (logo + text) inside their allowed boundaries ----- */
  const onDragMove = useCallback((e: PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = (e.clientX - d.startX) / d.scale;
    const dy = (e.clientY - d.startY) / d.scale;
    const ox = clamp(d.startOx + dx / d.freeX, -1, 1);
    const oy = clamp(d.startOy + dy / d.freeY, -1, 1);
    d.curOx = ox;
    d.curOy = oy;
    const cx = d.box.x + d.box.width / 2 + ox * d.freeX;
    const cy = d.box.y + d.box.height / 2 + oy * d.freeY;
    d.el.setAttribute("x", String(cx - d.w / 2));
    d.el.setAttribute("y", String(cy - d.h / 2));
  }, []);

  const onDragEnd = useCallback(() => {
    const d = dragRef.current;
    dragRef.current = null;
    window.removeEventListener("pointermove", onDragMove);
    if (!d || d.curOx === undefined) return;
    const g = gearRef.current;
    setLogos((prev) => {
      const l = prev[g];
      if (!l) return prev;
      return { ...prev, [g]: { ...l, ox: d.curOx!, oy: d.curOy! } };
    });
  }, [onDragMove]);

  const onOverlayPointerDown = useCallback(
    (e: Event) => {
      const pe = e as PointerEvent;
      const el = pe.currentTarget as SVGElement;
      const kind = el.getAttribute("data-drag");
      const svg = getSvg();
      if (!kind || !svg) return;
      pe.preventDefault();
      pe.stopPropagation();
      const scale = svgScale(svg);
      const g = gearRef.current;
      const logo = logosRef.current[g];
      const target = svg.querySelector(`#${CSS.escape(LOGO_TARGET[g])}`);
      const box = target ? bboxInSvg(svg, target) : null;
      if (!logo || !box) return;
      let w = box.width * logo.scale;
      let h = w / logo.ratio;
      if (h > box.height) {
        h = box.height;
        w = h * logo.ratio;
      }
      dragRef.current = {
        el,
        scale,
        startX: pe.clientX,
        startY: pe.clientY,
        box,
        w,
        h,
        freeX: Math.max(1e-3, (box.width - w) / 2),
        freeY: Math.max(1e-3, (box.height - h) / 2),
        startOx: logo.ox,
        startOy: logo.oy,
      };
      window.addEventListener("pointermove", onDragMove);
      window.addEventListener("pointerup", onDragEnd, { once: true });
    },
    [getSvg, onDragMove, onDragEnd]
  );

  /* ----- Build the logo + text overlay group on top of the product ----- */
  const placeOverlays = useCallback(() => {
    const svg = getSvg();
    if (!svg) return;
    const NS = "http://www.w3.org/2000/svg";
    const XLINK = "http://www.w3.org/1999/xlink";
    svg.querySelector("#champ-overlay")?.remove();
    const group = document.createElementNS(NS, "g");
    group.setAttribute("id", "champ-overlay");

    const g = gearRef.current;
    const logo = logosRef.current[g];
    if (logo) {
      const target = svg.querySelector(`#${CSS.escape(LOGO_TARGET[g])}`);
      const box = target ? bboxInSvg(svg, target) : null;
      if (box) {
        let w = box.width * logo.scale;
        let h = w / logo.ratio;
        if (h > box.height) {
          h = box.height;
          w = h * logo.ratio;
        }
        const freeX = Math.max(0, (box.width - w) / 2);
        const freeY = Math.max(0, (box.height - h) / 2);
        const cx = box.x + box.width / 2 + clamp(logo.ox, -1, 1) * freeX;
        const cy = box.y + box.height / 2 + clamp(logo.oy, -1, 1) * freeY;

        const clip = document.createElementNS(NS, "clipPath");
        clip.setAttribute("id", "champ-logo-clip");
        clip.setAttribute("clipPathUnits", "userSpaceOnUse");
        const cr = document.createElementNS(NS, "rect");
        cr.setAttribute("x", String(box.x));
        cr.setAttribute("y", String(box.y));
        cr.setAttribute("width", String(box.width));
        cr.setAttribute("height", String(box.height));
        clip.appendChild(cr);
        group.appendChild(clip);

        const img = document.createElementNS(NS, "image");
        img.setAttribute("href", logo.src);
        img.setAttributeNS(XLINK, "xlink:href", logo.src);
        img.setAttribute("x", String(cx - w / 2));
        img.setAttribute("y", String(cy - h / 2));
        img.setAttribute("width", String(w));
        img.setAttribute("height", String(h));
        img.setAttribute("preserveAspectRatio", "xMidYMid meet");
        img.setAttribute("clip-path", "url(#champ-logo-clip)");
        img.setAttribute("data-drag", "logo");
        (img as unknown as HTMLElement).style.cursor = "move";
        img.addEventListener("pointerdown", onOverlayPointerDown);
        group.appendChild(img);
      }
    }

    svg.appendChild(group);
  }, [getSvg, onOverlayPointerDown]);

  /* ----- Inject the active gear, parse zones, wire interactions ----- */
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    controlRefs.current.clear();
    setSelectedId(null);
    setHoveredId(null);
    setTooltip(null);

    host.innerHTML = SVGS[gear];
    const svg = host.querySelector("svg") as SVGSVGElement | null;
    if (!svg) return;

    const editable = parseLayers(svg).filter(
      (l) => !EXCLUDED_LAYER_IDS.has(l.id)
    );
    setLayers((prev) => ({ ...prev, [gear]: editable }));

    for (const layer of editable) {
      const el = svg.querySelector(`#${CSS.escape(layer.id)}`);
      if (el) el.setAttribute("data-editable", layer.id);
    }

    const cur = colorsRef.current[gear] ?? {};
    const merged: ColorMap = {};
    for (const layer of editable) {
      merged[layer.id] = cur[layer.id] ?? layer.defaultColor;
    }
    applyColors(svg, merged);
    setColors((prev) => ({ ...prev, [gear]: merged }));
    placeOverlays();
  }, [gear, placeOverlays]);

  // Hover / click interactions on the product (delegated, attached once).
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const labelOf = (id: string) => labelFor(id, prettify(id));

    const over = (e: Event) => {
      const t = (e.target as Element).closest("[data-editable]");
      if (!t) return;
      const id = t.getAttribute("data-editable")!;
      setHoveredId(id);
      const r = t.getBoundingClientRect();
      setTooltip({ name: labelOf(id), x: r.left + r.width / 2, y: r.top });
    };
    const out = (e: Event) => {
      const pe = e as PointerEvent;
      const t = (pe.target as Element).closest("[data-editable]");
      if (!t) return;
      const related = pe.relatedTarget as Element | null;
      if (related && t.contains(related)) return;
      setHoveredId(null);
      setTooltip(null);
    };
    const click = (e: Event) => {
      const t = (e.target as Element).closest("[data-editable]");
      if (!t) return;
      setSelectedId(t.getAttribute("data-editable"));
      setPanelTab("design");
    };

    host.addEventListener("pointerover", over);
    host.addEventListener("pointerout", out);
    host.addEventListener("click", click);
    return () => {
      host.removeEventListener("pointerover", over);
      host.removeEventListener("pointerout", out);
      host.removeEventListener("click", click);
    };
  }, []);

  // Live recolour.
  useEffect(() => {
    const svg = getSvg();
    if (svg) applyColors(svg, colors[gear]);
  }, [colors, gear, getSvg]);

  // Rebuild the logo overlay when the logo or gear changes.
  useEffect(() => {
    placeOverlays();
  }, [logos, gear, placeOverlays]);

  // Keep overlays aligned when the stage resizes.
  useEffect(() => {
    const onResize = () => placeOverlays();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [placeOverlays]);

  // Highlight selected / hovered zones.
  useEffect(() => {
    const svg = getSvg();
    if (!svg) return;
    svg
      .querySelectorAll(".champ-hover, .champ-selected")
      .forEach((el) => el.classList.remove("champ-hover", "champ-selected"));
    if (selectedId)
      svg.querySelector(`#${CSS.escape(selectedId)}`)?.classList.add("champ-selected");
    if (hoveredId && hoveredId !== selectedId)
      svg.querySelector(`#${CSS.escape(hoveredId)}`)?.classList.add("champ-hover");
  }, [selectedId, hoveredId, gear, layers, getSvg]);

  // Scroll the matching control into view on selection.
  useEffect(() => {
    if (!selectedId) return;
    controlRefs.current
      .get(selectedId)
      ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selectedId]);

  const activeLayers = layers[gear];
  const layerLabel = useCallback(
    (l: Layer) => labelFor(l.id, l.name),
    []
  );

  const grouped = useMemo(() => {
    const byId = new Map(activeLayers.map((l) => [l.id, l]));
    const used = new Set<string>();
    const sections = GROUPS[gear]
      .map((sec) => {
        const items = sec.ids
          .map((id) => byId.get(id))
          .filter((l): l is Layer => Boolean(l));
        items.forEach((l) => used.add(l.id));
        return { title: sec.title, items };
      })
      .filter((s) => s.items.length > 0);
    const extras = activeLayers.filter((l) => !used.has(l.id));
    if (extras.length) sections.push({ title: "More", items: extras });
    return sections;
  }, [activeLayers, gear]);

  /* ----- Colour handlers ----- */
  const setLayerColor = useCallback(
    (id: string, color: string) => {
      setColors((prev) => ({ ...prev, [gear]: { ...prev[gear], [id]: color } }));
      setActivePreset((prev) => ({ ...prev, [gear]: null }));
    },
    [gear]
  );

  const applyPreset = useCallback(
    (presetId: string) => {
      const preset = PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      const next = buildPresetColors(
        gear,
        preset,
        activeLayers.map((l) => l.id)
      );
      setColors((prev) => ({ ...prev, [gear]: next }));
      setActivePreset((prev) => ({ ...prev, [gear]: presetId }));
      flash(`${preset.name} applied`);
    },
    [gear, activeLayers, flash]
  );

  const resetAll = useCallback(() => {
    setColors((prev) => ({
      ...prev,
      [gear]: Object.fromEntries(
        activeLayers.map((l) => [l.id, l.defaultColor])
      ),
    }));
    setActivePreset((prev) => ({ ...prev, [gear]: null }));
    flash("Reset to original colourway");
  }, [activeLayers, gear, flash]);

  const randomizeAll = useCallback(() => {
    setColors((prev) => ({
      ...prev,
      [gear]: Object.fromEntries(activeLayers.map((l) => [l.id, randomHex()])),
    }));
    setActivePreset((prev) => ({ ...prev, [gear]: null }));
    flash("Surprise colourway applied");
  }, [activeLayers, gear, flash]);

  /* ----- Personalization handlers ----- */
  const onUploadLogo = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        const src = reader.result as string;
        const finish = (ratio: number) => {
          setLogos((prev) => ({
            ...prev,
            [gear]: {
              src,
              name: file.name,
              mime: file.type || "image",
              ratio: ratio && isFinite(ratio) ? ratio : 1,
              scale: 0.8,
              ox: 0,
              oy: 0,
            },
          }));
          setPanelTab("personalize");
          flash("Logo added");
        };
        const probe = new Image();
        probe.onload = () =>
          finish((probe.naturalWidth || 1) / (probe.naturalHeight || 1));
        probe.onerror = () => finish(1);
        probe.src = src;
      };
      reader.readAsDataURL(file);
    },
    [gear, flash]
  );

  const setLogoScale = useCallback(
    (scale: number) =>
      setLogos((prev) => {
        const l = prev[gear];
        return l ? { ...prev, [gear]: { ...l, scale } } : prev;
      }),
    [gear]
  );
  const resetLogoPosition = useCallback(
    () =>
      setLogos((prev) => {
        const l = prev[gear];
        return l ? { ...prev, [gear]: { ...l, ox: 0, oy: 0 } } : prev;
      }),
    [gear]
  );
  const removeLogo = useCallback(() => {
    setLogos((prev) => ({ ...prev, [gear]: null }));
    flash("Logo removed");
  }, [gear, flash]);

  /* ----- Save / export ----- */
  const saveDesign = useCallback(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ colors, logos, savedAt: new Date().toISOString() })
    );
    flash("Design saved to this device");
  }, [colors, logos, flash]);

  const handleExportPNG = useCallback(async () => {
    const svg = getSvg();
    if (!svg) return;
    try {
      await exportPNG(svg, `champ-${gear}-${Date.now()}.png`, {
        scale: 3,
        background: "#ffffff",
      });
      flash("PNG exported");
    } catch {
      flash("PNG export failed");
    }
  }, [gear, getSvg, flash]);

  const handleExportJSON = useCallback(() => {
    const logo = logos[gear];
    downloadJSON(
      {
        product: "CHAMP By You",
        gear,
        gearLabel: GEAR_META[gear].label,
        preset: activePreset[gear],
        colors: colors[gear],
        logo: logo
          ? {
              name: logo.name,
              mime: logo.mime,
              scale: logo.scale,
              offset: { x: logo.ox, y: logo.oy },
              target: LOGO_TARGET[gear],
              src: logo.src,
            }
          : null,
        exportedAt: new Date().toISOString(),
      },
      `champ-${gear}-design.json`
    );
    flash("Design JSON exported");
  }, [gear, colors, logos, activePreset, flash]);

  const changedCount = useMemo(() => {
    const map = colors[gear] ?? {};
    return activeLayers.filter(
      (l) =>
        (map[l.id] ?? l.defaultColor).toLowerCase() !==
        l.defaultColor.toLowerCase()
    ).length;
  }, [activeLayers, colors, gear]);

  return (
    <div className="flex h-full min-h-screen flex-col bg-white text-[#111827]">
      {/* Header */}
      <header className="flex items-center justify-between gap-4 border-b border-[#E5E7EB] bg-white/80 px-5 py-3.5 backdrop-blur sm:px-8">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-lime-500 to-emerald-600 text-white shadow-md shadow-lime-500/25">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3l8 4v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V7l8-4z" />
            </svg>
          </div>
          <div className="leading-tight">
            <h1 className="text-lg font-semibold tracking-tight">
              CHAMP <span className="text-lime-600">By You</span>
            </h1>
            <p className="text-xs text-[#6B7280]">Cricket Equipment Configurator</p>
          </div>
        </div>

        <GearTabs gear={gear} onChange={setGear} />

        <div className="hidden text-right text-xs text-[#6B7280] sm:block">
          <p className="font-medium text-[#111827]">{GEAR_META[gear].label}</p>
          <p>{GEAR_META[gear].tagline}</p>
        </div>
      </header>

      {/* Main */}
      <main className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[1fr_minmax(380px,440px)]">
        {/* Preview stage */}
        <section className="relative flex min-h-[44vh] items-center justify-center bg-white p-6 sm:p-10">
          <div className="relative flex h-full w-full max-w-[680px] items-center justify-center">
            <div className="pointer-events-none absolute inset-x-10 inset-y-8 rounded-[2rem] bg-[radial-gradient(120%_120%_at_50%_0%,#fafafa,transparent)]" />
            <div
              ref={hostRef}
              className="champ-stage relative flex h-full max-h-[74vh] w-full max-w-[540px] items-center justify-center"
            />
            <div className="champ-shadow" />
          </div>

          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 text-xs text-[#9CA3AF]">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-lime-500" />
            Click a part to customise · {activeLayers.length} editable zones
            {changedCount > 0 && <span>· {changedCount} changed</span>}
          </div>
        </section>

        {/* Configurator panel */}
        <aside className="flex min-h-0 flex-col border-t border-[#E5E7EB] bg-[#F8F9FA] lg:border-l lg:border-t-0">
          {/* Panel header + actions */}
          <div className="space-y-3 border-b border-[#E5E7EB] bg-white p-4">
            <div className="flex rounded-xl bg-[#F1F3F5] p-1">
              {(["design", "personalize"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setPanelTab(t)}
                  className={`flex-1 rounded-lg px-3 py-1.5 text-sm font-medium capitalize transition-colors ${
                    panelTab === t
                      ? "bg-white text-[#111827] shadow-sm"
                      : "text-[#6B7280] hover:text-[#111827]"
                  }`}
                >
                  {t === "design" ? "Design" : "Personalize"}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <ActionButton primary onClick={saveDesign} label="Save">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                  <path d="M17 21v-8H7v8M7 3v5h8" />
                </svg>
              </ActionButton>
              <ActionButton onClick={handleExportPNG} label="PNG">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <circle cx="9" cy="9" r="2" />
                  <path d="M21 15l-5-5L5 21" />
                </svg>
              </ActionButton>
              <ActionButton onClick={handleExportJSON} label="JSON">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <path d="M14 2v6h6M9 13h6M9 17h6" />
                </svg>
              </ActionButton>
            </div>
          </div>

          {/* Panel content */}
          <div className="champ-scroll min-h-0 flex-1 overflow-y-auto p-4">
            {panelTab === "design" ? (
              <div className="space-y-6">
                <section>
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                      Preset Designs
                    </h3>
                    <div className="flex gap-1">
                      <IconButton label="Surprise me" onClick={randomizeAll}>
                        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="3" width="18" height="18" rx="3" />
                          <circle cx="8.5" cy="8.5" r="1.1" fill="currentColor" stroke="none" />
                          <circle cx="15.5" cy="15.5" r="1.1" fill="currentColor" stroke="none" />
                          <circle cx="15.5" cy="8.5" r="1.1" fill="currentColor" stroke="none" />
                          <circle cx="8.5" cy="15.5" r="1.1" fill="currentColor" stroke="none" />
                        </svg>
                      </IconButton>
                      <IconButton label="Reset all" onClick={resetAll}>
                        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                          <path d="M3 3v5h5" />
                        </svg>
                      </IconButton>
                    </div>
                  </div>
                  <PresetBar activeId={activePreset[gear]} onApply={applyPreset} />
                </section>

                {grouped.map((section) => (
                  <section key={section.title}>
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                      {section.title}
                    </h3>
                    <div className="space-y-2">
                      {section.items.map((layer) => (
                        <LayerControl
                          key={layer.id}
                          layer={layer}
                          label={layerLabel(layer)}
                          value={colors[gear]?.[layer.id] ?? layer.defaultColor}
                          selected={selectedId === layer.id}
                          onChange={(c) => setLayerColor(layer.id, c)}
                          onSelect={() => setSelectedId(layer.id)}
                          onHover={(h) => setHoveredId(h ? layer.id : null)}
                          registerRef={(el) => {
                            if (el) controlRefs.current.set(layer.id, el);
                            else controlRefs.current.delete(layer.id);
                          }}
                        />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            ) : (
              <PersonalizePanel
                logoTargetLabel={labelFor(LOGO_TARGET[gear], LOGO_TARGET[gear])}
                logo={logos[gear]}
                onUploadLogo={onUploadLogo}
                onLogoScale={setLogoScale}
                onResetLogoPosition={resetLogoPosition}
                onRemoveLogo={removeLogo}
              />
            )}
          </div>
        </aside>
      </main>

      {/* Hover tooltip */}
      {tooltip && (
        <div
          className="pointer-events-none fixed z-40 -translate-x-1/2 -translate-y-[140%] rounded-lg bg-[#111827] px-2.5 py-1 text-xs font-medium text-white shadow-lg"
          style={{ left: tooltip.x, top: tooltip.y }}
        >
          {tooltip.name}
          <span className="absolute left-1/2 top-full h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-[#111827]" />
        </div>
      )}

      {/* Toast */}
      <div
        className={`pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2 transition-all duration-300 ${
          toast ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
        }`}
      >
        <div className="rounded-full border border-[#E5E7EB] bg-white px-4 py-2 text-sm text-[#111827] shadow-lg">
          {toast}
        </div>
      </div>
    </div>
  );
}

function GearTabs({
  gear,
  onChange,
}: {
  gear: GearKey;
  onChange: (g: GearKey) => void;
}) {
  return (
    <div className="flex rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-1">
      {(["pad", "glove"] as GearKey[]).map((key) => (
        <button
          key={key}
          type="button"
          onClick={() => onChange(key)}
          className={`rounded-full px-5 py-1.5 text-sm font-medium transition-colors ${
            gear === key
              ? "bg-lime-500 text-white shadow-sm"
              : "text-[#6B7280] hover:text-[#111827]"
          }`}
        >
          {key === "pad" ? "Pads" : "Gloves"}
        </button>
      ))}
    </div>
  );
}

function ActionButton({
  children,
  label,
  onClick,
  primary,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
        primary
          ? "bg-lime-500 text-white hover:bg-lime-600"
          : "border border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#F3F4F6]"
      }`}
    >
      {children}
      {label}
    </button>
  );
}

function IconButton({
  children,
  label,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className="grid h-8 w-8 place-items-center rounded-lg border border-[#E5E7EB] bg-white text-[#6B7280] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827]"
    >
      {children}
    </button>
  );
}
