import { shopInitial } from "@/lib/format";

const SIZES = {
  sm: "h-6 w-6 rounded-md text-xs",
  md: "h-8 w-8 rounded-lg text-sm",
  lg: "h-12 w-12 rounded-xl text-xl",
} as const;

/** Letter tile standing in for a marketplace logo (no brand identity used). */
export function ShopTile({ name, size = "md" }: { name: string; size?: keyof typeof SIZES }) {
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center bg-brand-light font-bold text-brand-text ${SIZES[size]}`}
    >
      {shopInitial(name)}
    </span>
  );
}
