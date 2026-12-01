import { BrandMark } from "@/components/brand-mark";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import type { BrandName } from "@/lib/brands";
import { cn } from "@/lib/utils";

type Props = {
  name: BrandName;
  label: string;
  size?: "badge" | "button";
  className?: string;
};

/**
 * A logo and its name kept together as one visual unit.
 * Small text uses an outline badge; normal text uses an outline button.
 */
export function BrandTag({ name, label, size = "button", className }: Props) {
  const mark = <BrandMark name={name} className="size-3.5" />;

  if (size === "badge") {
    return (
      <Badge
        variant="outline"
        className={cn("h-6 gap-1.5 px-2 text-[11px] font-medium", className)}
      >
        {mark}
        {label}
      </Badge>
    );
  }

  return (
    <span
      className={cn(
        buttonVariants({ variant: "outline", size: "sm" }),
        "h-7 cursor-default gap-1.5 px-2 text-xs",
        className
      )}
    >
      {mark}
      {label}
    </span>
  );
}
