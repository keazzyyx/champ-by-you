import { useEffect, useState } from "react";
import type { Layer } from "../lib/svg";
import { expandHex } from "../lib/svg";

interface Props {
  layer: Layer;
  label: string;
  value: string;
  selected: boolean;
  onChange: (color: string) => void;
  onSelect: () => void;
  onHover: (hovering: boolean) => void;
  registerRef: (el: HTMLDivElement | null) => void;
}

const HEX_RE = /^#[0-9a-f]{6}$/i;

export default function LayerControl({
  layer,
  label,
  value,
  selected,
  onChange,
  onSelect,
  onHover,
  registerRef,
}: Props) {
  const [draft, setDraft] = useState(value);
  const isDefault = expandHex(value) === expandHex(layer.defaultColor);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const commitDraft = (raw: string) => {
    let next = raw.trim().toLowerCase();
    if (next && !next.startsWith("#")) next = `#${next}`;
    if (HEX_RE.test(next)) onChange(next);
    else setDraft(value);
  };

  return (
    <div
      ref={registerRef}
      onClick={onSelect}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      className={`group flex items-center gap-3 rounded-xl border bg-white px-3 py-2.5 transition-all ${
        selected
          ? "border-lime-500 ring-2 ring-lime-500/30 shadow-sm"
          : "border-[#E5E7EB] hover:border-zinc-300 hover:shadow-sm"
      }`}
    >
      <label className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
        <span
          className="block h-9 w-9 rounded-full ring-1 ring-inset ring-black/10 shadow-sm"
          style={{ backgroundColor: value }}
        />
        <input
          type="color"
          className="champ-swatch absolute inset-0 h-9 w-9 rounded-full opacity-0"
          value={expandHex(value)}
          onChange={(e) => onChange(e.target.value)}
          aria-label={`${label} colour`}
        />
      </label>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-[#111827]">{label}</p>
        <p className="text-[11px] text-[#9CA3AF]">
          {layer.shapeCount > 1 ? `${layer.shapeCount} parts` : "1 part"}
        </p>
      </div>

      <div
        className="flex items-center gap-1.5"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={(e) => commitDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          }}
          spellCheck={false}
          className="w-[86px] rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] px-2 py-1 text-center font-mono text-xs uppercase tracking-wide text-[#374151] outline-none focus:border-lime-500 focus:bg-white"
        />
        <button
          type="button"
          onClick={() => onChange(expandHex(layer.defaultColor))}
          disabled={isDefault}
          title="Reset to original"
          className="grid h-7 w-7 place-items-center rounded-lg text-[#9CA3AF] transition-colors enabled:hover:bg-[#F3F4F6] enabled:hover:text-[#374151] disabled:opacity-30"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
          </svg>
        </button>
      </div>
    </div>
  );
}
