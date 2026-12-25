export default function Avatar({ name = "?", color = "#4F46E5", size = "md" }) {
  const initials = (name || "?")
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const sizes = {
    xs: "h-6 w-6 text-[10px]",
    sm: "h-7 w-7 text-[11px]",
    md: "h-9 w-9 text-xs",
    lg: "h-12 w-12 text-base",
  };

  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-white dark:ring-slate-900 ${sizes[size] || sizes.md}`}
      style={{ backgroundColor: color || "#4F46E5" }}
      title={name}
    >
      {initials}
    </div>
  );
}
