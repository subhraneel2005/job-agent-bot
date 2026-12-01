"use client";

import { CheckIcon, CopyIcon, ExternalLinkIcon, RefreshCwIcon } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

type Flow = {
  userCode: string;
  verificationUrl: string;
  interval: number;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConnected: (session: { email?: string; orgName?: string }) => void;
};

export function ConnectDialog({ open, onOpenChange, onConnected }: Props) {
  const [phase, setPhase] = useState<"loading" | "waiting" | "connected" | "error">("loading");
  const [flow, setFlow] = useState<Flow | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const start = useCallback(async () => {
    setPhase("loading");
    setError("");
    setFlow(null);
    setCopied(false);
    try {
      const response = await fetch("/api/auth/opencode/start", { method: "POST" });
      const data = (await response.json()) as {
        userCode?: string;
        verificationUrl?: string;
        interval?: number;
        error?: string;
      };
      if (!response.ok || !data.userCode || !data.verificationUrl) {
        throw new Error(data.error ?? "Could not start sign-in.");
      }
      setFlow({
        userCode: data.userCode,
        verificationUrl: data.verificationUrl,
        interval: data.interval ?? 5,
      });
      setPhase("waiting");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not start sign-in.");
      setPhase("error");
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      void start();
    }, 0);
    return () => clearTimeout(timer);
  }, [open, start]);

  useEffect(() => {
    if (!open || phase !== "waiting" || !flow) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const poll = async () => {
      try {
        const response = await fetch("/api/auth/opencode/poll", { method: "POST" });
        const data = (await response.json()) as {
          status?: string;
          interval?: number;
          session?: { email?: string; orgName?: string };
          message?: string;
        };
        if (cancelled) return;
        if (data.status === "connected") {
          setPhase("connected");
          onConnected(data.session ?? {});
          return;
        }
        if (data.status === "error" || data.status === "expired") {
          setError(data.message ?? "Sign-in expired. Start again.");
          setPhase("error");
          return;
        }
        setFlow((current) =>
          current && data.interval ? { ...current, interval: data.interval } : current
        );
        timer = setTimeout(poll, Math.max(5, data.interval ?? flow.interval) * 1000);
      } catch {
        if (cancelled) return;
        setError("Lost connection while waiting. Try again.");
        setPhase("error");
      }
    };

    timer = setTimeout(poll, Math.max(5, flow.interval) * 1000);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [open, phase, flow, onConnected]);

  const copy = async () => {
    if (!flow) return;
    await navigator.clipboard.writeText(flow.userCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Image
              src="/opencode-logo.png"
              alt=""
              width={24}
              height={24}
              className="rounded-sm"
            />
            <DialogTitle>Connect OpenCode</DialogTitle>
          </div>
          <DialogDescription>
            Sign in to your Console account. The agent uses it for inference, so your usage stays on your plan.
          </DialogDescription>
        </DialogHeader>

        {phase === "connected" ? (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <div className="flex size-10 items-center justify-center rounded-full bg-muted text-primary">
              <CheckIcon className="size-5" />
            </div>
            <p className="font-medium">Connected</p>
            <p className="text-sm text-muted-foreground">
              OpenCode is ready. Close this window and start chatting.
            </p>
            <Button className="mt-2" onClick={() => onOpenChange(false)}>
              Done
            </Button>
          </div>
        ) : phase === "error" ? (
          <div className="space-y-3 py-2">
            <p className="text-sm text-destructive">{error}</p>
            <Button variant="outline" onClick={() => void start()}>
              <RefreshCwIcon />
              Try again
            </Button>
          </div>
        ) : phase === "loading" || !flow ? (
          <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
            <Spinner />
            Opening OpenCode…
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">1. Open the approval link.</p>
              <a
                href={flow.verificationUrl}
                target="_blank"
                rel="noreferrer"
                className={cn(buttonVariants({ variant: "outline" }), "w-full justify-between")}
              >
                Open OpenCode
                <ExternalLinkIcon />
              </a>
            </div>

            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">2. Approve and pick a workspace.</p>
              <div className="flex items-center justify-between gap-2 rounded-xl border bg-muted px-3 py-2">
                <span className="font-mono text-lg tracking-[0.2em]" translate="no">
                  {flow.userCode}
                </span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => void copy()}
                  aria-label="Copy device code"
                >
                  {copied ? <CheckIcon /> : <CopyIcon />}
                </Button>
              </div>
            </div>

            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Spinner />
              Waiting for approval…
            </div>
          </div>
        )}

        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => {
              if (phase === "waiting") void start();
              else onOpenChange(false);
            }}
          >
            {phase === "waiting" ? "Start over" : "Close"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
