import { viewPaths } from "@better-auth-ui/core";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { Auth } from "@/components/auth/auth";
import { getAuthSession } from "@/lib/server/auth-session";

export const instant = false;

const authPaths = new Set(Object.values(viewPaths.auth));

export default async function AuthPage({ params }: { params: Promise<{ path: string }> }) {
  const { path } = await params;

  if (!authPaths.has(path)) {
    notFound();
  }

  const session = await getAuthSession();
  if (session && (path === "sign-in" || path === "sign-up")) {
    redirect("/chat");
  }

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 bg-background px-4 py-10">
      <Link href="/" className="flex items-center gap-2 text-sm font-semibold tracking-tight">
        <Image
          src="/logo.png"
          alt=""
          width={28}
          height={28}
          className="size-7 rounded-md"
          aria-hidden="true"
        />
        Job Agent
      </Link>

      <div className="w-full max-w-sm">
        <Auth path={path} />
      </div>

      <Link
        href="/"
        className="text-xs text-muted-foreground transition-colors hover:text-foreground"
      >
        Back to home
      </Link>
    </main>
  );
}
