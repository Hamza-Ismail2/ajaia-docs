const initials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

/** Decorative: always shown next to, or labelled with, the person's name. */
export function Avatar({ name, size = 28 }: { name: string; size?: number }) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: size * 0.39 }}
      className="inline-flex shrink-0 items-center justify-center rounded-full border border-line bg-hover font-medium text-muted"
    >
      {initials(name)}
    </span>
  );
}
