import { useRef } from "react";
import { ACCEPTED_LOGO_TYPES, type LogoModel } from "../lib/personalization";

interface Props {
  logoTargetLabel: string;
  logo: LogoModel | null;
  onUploadLogo: (file: File) => void;
  onLogoScale: (scale: number) => void;
  onResetLogoPosition: () => void;
  onRemoveLogo: () => void;
}

export default function PersonalizePanel({
  logoTargetLabel,
  logo,
  onUploadLogo,
  onLogoScale,
  onResetLogoPosition,
  onRemoveLogo,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);

  const pickFile = () => fileRef.current?.click();

  return (
    <div className="space-y-6">
      <section>
        <header className="mb-2 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
            Team Logo
          </h3>
          <span className="text-[11px] text-[#9CA3AF]">→ {logoTargetLabel}</span>
        </header>

        <input
          ref={fileRef}
          type="file"
          accept={ACCEPTED_LOGO_TYPES}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onUploadLogo(file);
            e.target.value = "";
          }}
        />

        {!logo ? (
          <button
            type="button"
            onClick={pickFile}
            className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#E5E7EB] bg-[#F8F9FA] px-4 py-7 text-center transition-colors hover:border-lime-400 hover:bg-lime-50/40"
          >
            <span className="grid h-10 w-10 place-items-center rounded-full bg-lime-100 text-lime-700">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <path d="M17 8l-5-5-5 5M12 3v12" />
              </svg>
            </span>
            <span className="text-sm font-medium text-[#111827]">
              Upload team logo
            </span>
            <span className="text-[11px] text-[#6B7280]">
              PNG, SVG, JPG or WEBP · transparent supported
            </span>
          </button>
        ) : (
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-3">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg border border-[#E5E7EB] bg-[repeating-conic-gradient(#eee_0%_25%,#fff_0%_50%)] bg-[length:12px_12px]">
                <img src={logo.src} alt="logo" className="max-h-10 max-w-10 object-contain" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[#111827]">
                  {logo.name}
                </p>
                <p className="text-[11px] text-[#6B7280]">
                  Drag on the product to reposition
                </p>
              </div>
            </div>

            <div className="mt-3">
              <div className="mb-1 flex items-center justify-between text-[11px] text-[#6B7280]">
                <span>Size</span>
                <span>{Math.round(logo.scale * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.25}
                max={1}
                step={0.01}
                value={logo.scale}
                onChange={(e) => onLogoScale(Number(e.target.value))}
                className="w-full accent-lime-600"
              />
            </div>

            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={pickFile}
                className="flex-1 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#374151] hover:bg-[#F3F4F6]"
              >
                Replace
              </button>
              <button
                type="button"
                onClick={onResetLogoPosition}
                className="flex-1 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#374151] hover:bg-[#F3F4F6]"
              >
                Recenter
              </button>
              <button
                type="button"
                onClick={onRemoveLogo}
                className="flex-1 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
              >
                Remove
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
