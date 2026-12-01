import type { AuthSocialProvider } from "@better-auth-ui/core";
import { GeistPixelSquare } from "geist/font/pixel/square";
import type { Metadata } from "next";

import { Providers } from "@/components/providers";
import { ThemeProvider } from "@/components/theme-provider";
import { cn } from "@/lib/utils";
import "./globals.css";

export const metadata: Metadata = {
  title: "Job Agent",
  description: "A personal job-hunting agent that finds startups and drafts outreach for you.",
};

function socialProviders(): AuthSocialProvider[] {
  const providers: AuthSocialProvider[] = [];
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    providers.push("google");
  }
  if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
    providers.push("github");
  }
  return providers;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("h-full", "antialiased", GeistPixelSquare.variable, "font-sans")}
    >
      <body className="min-h-full bg-background">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <Providers socialProviders={socialProviders()}>{children}</Providers>
        </ThemeProvider>
      </body>
    </html>
  );
}
