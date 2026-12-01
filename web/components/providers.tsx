"use client";

import type { AuthSocialProvider } from "@better-auth-ui/core";
import { QueryClientProvider } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { AuthProvider } from "@/components/auth/auth-provider";
import { Toaster } from "@/components/ui/sonner";
import { authClient } from "@/lib/auth-client";
import { getQueryClient } from "@/lib/query-client";

type Props = {
  children: ReactNode;
  socialProviders: AuthSocialProvider[];
};

export function Providers({ children, socialProviders }: Props) {
  const router = useRouter();
  const queryClient = getQueryClient();

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider
        authClient={authClient}
        queryClient={queryClient}
        redirectTo="/chat"
        socialProviders={socialProviders}
        emailAndPassword={{ requireEmailVerification: false }}
        navigate={({ to, replace }) => {
          if (replace) {
            router.replace(to);
          } else {
            router.push(to);
          }
        }}
        Link={Link}
      >
        {children}

        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}
