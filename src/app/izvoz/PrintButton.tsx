"use client";

// Opens the browser's print dialog, where the plan can be saved as a PDF.
export function PrintButton() {
  return (
    <button type="button" className="btn" onClick={() => window.print()}>
      Spremi kao PDF
    </button>
  );
}
