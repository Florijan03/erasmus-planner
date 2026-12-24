type Props = {
  size: number;
  leaf?: boolean;
  dim?: boolean;
};

// The Naranča design's signature shape: a Valencian orange, optionally with a leaf.
export function Orange({ size, leaf = false, dim = false }: Props) {
  return (
    <svg
      width={size}
      height={Math.round(size * 1.15)}
      viewBox="0 0 100 115"
      aria-hidden="true"
      className="orange"
    >
      {leaf && (
        <>
          <path d="M50 24 L53 12" stroke="var(--leaf)" strokeWidth="3" strokeLinecap="round" />
          <path d="M53 16 C 58 3, 78 -1, 92 6 C 82 18, 66 22, 53 16Z" fill="var(--leaf)" />
        </>
      )}
      <circle cx="50" cy="67" r="46" fill={dim ? "var(--orange-dim)" : "var(--orange)"} />
      <circle cx="34" cy="50" r="9" fill="#fff" opacity="0.28" />
    </svg>
  );
}
