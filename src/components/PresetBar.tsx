import { PRESETS } from "../lib/presets";

interface Props {
  activeId: string | null;
  onApply: (presetId: string) => void;
}

export default function PresetBar({ activeId, onApply }: Props) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {PRESETS.map((preset) => {
        const active = activeId === preset.id;
        return (
          <button
            key={preset.id}
            type="button"
            onClick={() => onApply(preset.id)}
            className={`flex items-center gap-3 rounded-xl border p-2.5 text-left transition-all ${
              active
                ? "border-lime-500 ring-2 ring-lime-500/25 bg-lime-50"
                : "border-[#E5E7EB] bg-white hover:border-zinc-300 hover:shadow-sm"
            }`}
          >
            <span className="flex shrink-0 overflow-hidden rounded-lg ring-1 ring-black/10">
              {preset.swatch.map((c) => (
                <span
                  key={c}
                  className="h-9 w-3.5"
                  style={{ backgroundColor: c }}
                />
              ))}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-[#111827]">
                {preset.name}
              </span>
              <span className="block truncate text-[11px] text-[#6B7280]">
                {preset.description}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
