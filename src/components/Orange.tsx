import { useId } from "react";

type Props = {
  size: number; // width in px; the leaf above it adds a fifth to the height
  leaf?: boolean;
  dim?: boolean; // a month that isn't the chosen one
};

// The design's signature: a flat Valencian orange with a soft shaded side, a
// highlight and a green stem; with `leaf`, a whole leaf leaning off the stem.
// The orange's centre is 61 % down its box (see .fruit-label).
export function Orange({ size, leaf = false, dim = false }: Props) {
  const clip = useId();
  return (
    <svg width={size} height={Math.round(size * 1.22)} viewBox="0 -12 100 122" aria-hidden="true" className="orange">
      <clipPath id={clip}>
        <circle cx="50" cy="62" r="46" />
      </clipPath>
      <circle cx="50" cy="62" r="46" fill={dim ? "var(--orange-dim)" : "var(--orange)"} />
      {!dim && (
        <>
          <circle
            clipPath={`url(#${clip})`}
            cx="39"
            cy="49"
            r="49"
            fill="none"
            stroke="var(--orange-shade)"
            strokeWidth="21"
            opacity=".32"
          />
          <ellipse cx="31" cy="39" rx="6.5" ry="4" fill="#fff" opacity=".55" transform="rotate(-30 31 39)" />
        </>
      )}
      <circle cx="50" cy="17.5" r="2.6" fill={dim ? "var(--orange-stem-dim)" : "var(--leaf)"} />
      {leaf && (
        <>
          <path d="M50 17c7.2-19.8 27-28.8 43.2-22.3-6.5 18-25.2 28.1-43.2 22.3z" fill="var(--leaf)" />
          <path d="M50 17q19.8-13.7 37.8-19.8" stroke="var(--leaf-vein)" strokeWidth="1.4" fill="none" />
        </>
      )}
    </svg>
  );
}
