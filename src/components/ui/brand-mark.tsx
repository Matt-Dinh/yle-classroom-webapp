import Image from "next/image";
import { APP_LOGO } from "@/lib/brand";
import { cn } from "@/lib/utils";

export function BrandMark({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <Image
      src={APP_LOGO}
      alt=""
      width={size}
      height={size}
      className={cn("shrink-0 rounded-full bg-reward-soft object-cover ring-1 ring-line", className)}
    />
  );
}
