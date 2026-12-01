import Image from "next/image";

import { brandAssets, type BrandName } from "@/lib/brands";
import { cn } from "@/lib/utils";

type Props = {
  name: BrandName;
  className?: string;
};

export function BrandMark({ name, className }: Props) {
  const brand = brandAssets[name];

  return (
    <Image
      src={brand.src}
      alt=""
      width={brand.width}
      height={brand.height}
      sizes="24px"
      unoptimized={brand.src.endsWith(".svg")}
      aria-hidden="true"
      className={cn(
        "inline-block size-[1.15em] shrink-0 object-contain align-[-0.18em]",
        brand.invertOnDark && "dark:invert",
        className
      )}
    />
  );
}
