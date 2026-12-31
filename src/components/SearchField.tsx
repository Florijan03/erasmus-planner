"use client";

import { useRef, type InputHTMLAttributes } from "react";
import { useI18n } from "@/i18n/I18n";

// A field to search in, with ✕ at its right once something is typed: it
// empties the field and leaves the cursor there. Esc does the same.
export function SearchField({
  value,
  onValue,
  className,
  ...input
}: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & {
  value: string;
  onValue: (value: string) => void;
}) {
  const { t } = useI18n();
  const ref = useRef<HTMLInputElement>(null);
  return (
    <span className="search-field">
      <input
        {...input}
        ref={ref}
        className={className}
        value={value}
        onChange={(e) => onValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && value) {
            e.preventDefault();
            e.stopPropagation(); // the field empties; the sheet it is in stays
            onValue("");
          }
          input.onKeyDown?.(e);
        }}
      />
      {value && (
        <button
          type="button"
          className="search-clear"
          aria-label={t.clearSearch}
          onClick={() => {
            onValue("");
            ref.current?.focus();
          }}
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      )}
    </span>
  );
}
