import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>© 2026 Job Agent</p>
        <nav className="flex items-center gap-5">
          <Link href="/pricing" className="transition-colors hover:text-foreground">
            Pricing
          </Link>
          <Link href="/chat" className="transition-colors hover:text-foreground">
            Open app
          </Link>
        </nav>
      </div>
    </footer>
  );
}
