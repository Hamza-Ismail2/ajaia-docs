import type { ComponentProps } from "react";

const variants = {
  primary: "bg-accent text-white hover:bg-[color-mix(in_srgb,var(--accent),black_8%)]",
  secondary: "border border-line bg-bg hover:bg-hover",
  ghost: "text-muted hover:bg-hover hover:text-ink",
};

export function Button({
  variant = "secondary",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: keyof typeof variants }) {
  return (
    <button
      type="button"
      className={`press inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-md px-3 font-medium disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
