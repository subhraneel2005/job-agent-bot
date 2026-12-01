"use client";

import {
  ArrowLeftIcon,
  EyeIcon,
  FileTextIcon,
  RefreshCwIcon,
} from "lucide-react";
import Image from "next/image";
import { useState } from "react";

import type { ProfileData } from "@/lib/api/profile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type Props = {
  data: ProfileData | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onBack: () => void;
};

type DocumentSummary = ProfileData["documents"][number];

function formatDate(value: string) {
  const date = new Date(value.includes("T") ? value : `${value.replace(" ", "T")}Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

function formatNumber(value: number) {
  return new Intl.NumberFormat().format(value);
}

function valueText(value: unknown): string {
  if (Array.isArray(value)) return value.map(String).join(", ");
  if (value && typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export function ProfileScreen({ data, loading, error, onRefresh, onBack }: Props) {
  const [selected, setSelected] = useState<DocumentSummary | null>(null);
  const [documentText, setDocumentText] = useState<string | null>(null);
  const [documentLoading, setDocumentLoading] = useState(false);
  const [documentError, setDocumentError] = useState<string | null>(null);

  const openDocument = async (document: DocumentSummary) => {
    setSelected(document);
    setDocumentText(null);
    setDocumentError(null);
    setDocumentLoading(true);
    try {
      const response = await fetch(`/api/documents/${document.id}`, { cache: "no-store" });
      const body = (await response.json()) as { text?: string; error?: string };
      if (!response.ok || !body.text) {
        throw new Error(body.error ?? "Could not load this document.");
      }
      setDocumentText(body.text);
    } catch (caught) {
      setDocumentError(caught instanceof Error ? caught.message : "Could not load this document.");
    } finally {
      setDocumentLoading(false);
    }
  };

  const closeDocument = (open: boolean) => {
    if (open) return;
    setSelected(null);
    setDocumentText(null);
    setDocumentError(null);
  };

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-5xl space-y-4 px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <Button variant="ghost" size="sm" className="-ml-2" onClick={onBack}>
              <ArrowLeftIcon />
              Back to chat
            </Button>
            <h2 className="text-lg font-medium">Profile</h2>
            <p className="text-sm text-muted-foreground">
              Account, documents, and everything the agent remembers about you.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={onRefresh} disabled={loading}>
            <RefreshCwIcon />
            Refresh
          </Button>
        </div>

        {loading && !data ? (
          <div className="flex items-center justify-center py-16">
            <Spinner className="size-5 text-muted-foreground" />
          </div>
        ) : error && !data ? (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
            {error}
          </div>
        ) : !data ? (
          <div className="rounded-xl border p-4 text-sm text-muted-foreground">
            No profile data yet.
          </div>
        ) : (
          <>
            {error ? (
              <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
                {error}
              </div>
            ) : null}
            <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Account</CardTitle>
                <CardDescription>Who the agent is working for.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex items-center gap-2">
                  {data.account.connected ? (
                    <>
                      <Image
                        src="/opencode-logo.png"
                        alt=""
                        width={18}
                        height={18}
                        className="rounded-sm"
                      />
                      <Badge variant="secondary">OpenCode</Badge>
                    </>
                  ) : (
                    <Badge variant="secondary">Cloud AI</Badge>
                  )}
                </div>
                <dl className="grid gap-2">
                  {data.account.email ? (
                    <Detail label="Email" value={data.account.email} />
                  ) : null}
                  {data.account.orgName ? (
                    <Detail label="Workspace" value={data.account.orgName} />
                  ) : null}
                  {data.account.orgId ? (
                    <Detail label="Workspace ID" value={data.account.orgId} mono />
                  ) : null}
                  {data.account.name ? <Detail label="Name" value={data.account.name} /> : null}
                  {data.account.userEmail ? (
                    <Detail label="Contact email" value={data.account.userEmail} />
                  ) : null}
                  {data.account.github ? (
                    <Detail label="GitHub" value={data.account.github} />
                  ) : null}
                  {data.account.linkedin ? (
                    <Detail label="LinkedIn" value={data.account.linkedin} />
                  ) : null}
                  {data.account.website ? (
                    <Detail label="Website" value={data.account.website} />
                  ) : null}
                  {!data.account.email &&
                  !data.account.name &&
                  !data.account.userEmail &&
                  !data.account.github &&
                  !data.account.linkedin &&
                  !data.account.website ? (
                    <p className="text-muted-foreground">No personal details configured yet.</p>
                  ) : null}
                </dl>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>About you</CardTitle>
                <CardDescription>The agent&apos;s working profile.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <p className="whitespace-pre-wrap text-muted-foreground">
                  {data.derived.summary || "Nothing learned yet."}
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <TagGroup label="Roles" values={data.derived.roles} />
                  <TagGroup label="Skills" values={data.derived.skills} />
                  <TagGroup label="Industries" values={data.derived.industries} />
                  <TagGroup label="Locations" values={data.derived.locations} />
                  <TagGroup label="Dealbreakers" values={data.derived.exclude} destructive />
                </div>
                <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                  {data.derived.remote !== null ? (
                    <Badge variant="outline">{data.derived.remote ? "Remote" : "On-site"}</Badge>
                  ) : null}
                  {data.derived.seniority ? (
                    <Badge variant="outline">{data.derived.seniority}</Badge>
                  ) : null}
                  {data.derived.stage ? <Badge variant="outline">{data.derived.stage}</Badge> : null}
                </div>
                {Object.keys(data.profile).length ? (
                  <div className="space-y-1.5">
                    <p className="text-xs text-muted-foreground">Structured profile</p>
                    <div className="grid gap-1.5">
                      {Object.entries(data.profile).map(([key, value]) => (
                        <div key={key} className="grid grid-cols-[7rem_1fr] gap-2 text-xs">
                          <span className="truncate text-muted-foreground">{key}</span>
                          <span className="min-w-0 truncate">{valueText(value)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Documents</CardTitle>
                <CardDescription>Files uploaded to memory. Click a file to preview it.</CardDescription>
              </CardHeader>
              <CardContent>
                {data.documents.length ? (
                  <div className="overflow-x-auto rounded-lg border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>File</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Size</TableHead>
                          <TableHead>Added</TableHead>
                          <TableHead className="text-right">Preview</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {data.documents.map((document) => (
                          <TableRow key={document.id}>
                            <TableCell className="max-w-64 truncate font-medium">
                              {document.filename}
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {document.mime?.includes("pdf")
                                ? "PDF"
                                : document.filename.split(".").pop()?.toUpperCase() ?? "File"}
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {formatNumber(document.chars)} chars
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {formatDate(document.created_at)}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => void openDocument(document)}
                              >
                                <EyeIcon />
                                Preview
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No documents yet. Attach a PDF, DOCX, or Markdown file from the chat composer.
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Memory</CardTitle>
                <CardDescription>
                  {formatNumber(data.memory.chunks)} chunks · {formatNumber(data.facts.length)} facts
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.facts.length ? (
                  <ScrollArea className="h-64 pr-3">
                    <div className="space-y-2">
                      {data.facts.map((fact) => (
                        <div key={fact.id} className="rounded-lg border p-2 text-sm">
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary">{fact.kind}</Badge>
                            <span className="truncate font-medium">{fact.key}</span>
                          </div>
                          <p className="mt-1 text-muted-foreground">{fact.value}</p>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                ) : (
                  <p className="text-sm text-muted-foreground">No saved facts yet.</p>
                )}
                <div className="flex flex-wrap gap-2">
                  {Object.entries(data.memory.sources).map(([source, count]) => (
                    <Badge key={source} variant="outline">
                      {source}: {formatNumber(count)}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Activity</CardTitle>
                <CardDescription>What the agent has found and sent.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <StatBlock
                  label="Opportunities"
                  total={data.activity.opportunities.total}
                  values={data.activity.opportunities.byStatus}
                />
                <StatBlock
                  label="Outreach"
                  total={data.activity.outreach.total}
                  values={data.activity.outreach.byStatus}
                />
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border p-3">
                    <p className="text-xs text-muted-foreground">Good fit feedback</p>
                    <p className="text-lg font-medium">{formatNumber(data.activity.feedback.up)}</p>
                  </div>
                  <div className="rounded-lg border p-3">
                    <p className="text-xs text-muted-foreground">Bad fit feedback</p>
                    <p className="text-lg font-medium">{formatNumber(data.activity.feedback.down)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            </div>
          </>
        )}
      </div>

      <Dialog open={selected !== null} onOpenChange={closeDocument}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileTextIcon className="size-4" />
              {selected?.filename}
            </DialogTitle>
            <DialogDescription>
              {selected ? `${formatNumber(selected.chars)} characters` : ""}
            </DialogDescription>
          </DialogHeader>

          {documentLoading ? (
            <div className="flex items-center justify-center py-10">
              <Spinner className="size-5 text-muted-foreground" />
            </div>
          ) : documentError ? (
            <p className="text-sm text-destructive">{documentError}</p>
          ) : (
            <ScrollArea className="h-[60vh] rounded-lg border">
              <pre className="p-3 text-sm whitespace-pre-wrap">{documentText}</pre>
            </ScrollArea>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => closeDocument(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Detail({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="grid grid-cols-[7rem_1fr] gap-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={`min-w-0 truncate ${mono ? "font-mono text-xs" : ""}`}>{value}</dd>
    </div>
  );
}

function TagGroup({
  label,
  values,
  destructive = false,
}: {
  label: string;
  values: string[];
  destructive?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      {values.length ? (
        <div className="flex flex-wrap gap-1.5">
          {values.map((value) => (
            <Badge key={value} variant={destructive ? "destructive" : "secondary"}>
              {value}
            </Badge>
          ))}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">None</p>
      )}
    </div>
  );
}

function StatBlock({
  label,
  total,
  values,
}: {
  label: string;
  total: number;
  values: Record<string, number>;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-lg font-medium">{formatNumber(total)}</p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {Object.entries(values).length ? (
          Object.entries(values).map(([status, count]) => (
            <Badge key={status} variant="outline">
              {status}: {formatNumber(count)}
            </Badge>
          ))
        ) : (
          <span className="text-xs text-muted-foreground">None yet</span>
        )}
      </div>
    </div>
  );
}
