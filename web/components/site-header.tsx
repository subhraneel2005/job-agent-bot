import Image from "next/image";
import Link from "next/link";

import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 text-sm font-semibold tracking-tight">
          <Image
            src="/logo.png"
            alt=""
            width={24}
            height={24}
            className="size-6 rounded-md"
            aria-hidden="true"
          />
          Job Agent
        </Link>
        <nav className="flex items-center gap-1">
          <Link
            href="/pricing"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Pricing
          </Link>
          <ThemeToggle />
          <Link href="/auth/sign-in" className={buttonVariants({ variant: "outline", size: "sm" })}>
            Sign in
          </Link>
          <Link href="/chat" className={buttonVariants({ size: "sm" })}>
            Open app
          </Link>
        </nav>
      </div>
    </header>
  );
}
