"use client";

import {
  ArrowUpIcon,
  BriefcaseIcon,
  FileTextIcon,
  LogOutIcon,
  MessageSquareIcon,
  MoreHorizontalIcon,
  PaperclipIcon,
  PinIcon,
  PinOffIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
  UserIcon,
  XIcon,
} from "lucide-react";
import Image from "next/image";
import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { UserButton } from "@/components/auth/user/user-button";
import { ConnectDialog } from "@/components/chat/connect-dialog";
import { RichText } from "@/components/chat/rich-text";
import { ProfileScreen } from "@/components/profile-screen";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from "@/components/ui/attachment";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { InputGroup, InputGroupAddon, InputGroupTextarea } from "@/components/ui/input-group";
import { Message, MessageContent } from "@/components/ui/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerViewport,
  MessageScrollerProvider,
} from "@/components/ui/message-scroller";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Spinner } from "@/components/ui/spinner";
import {
  setChatStorageUser,
  useChatSessions,
  type ChatSession,
} from "@/hooks/use-chat-sessions";
import type { ProfileData } from "@/lib/api/profile";

type SessionState = {
  connected: boolean;
  email?: string;
  orgName?: string;
};

type HealthState = {
  ok: boolean;
  cloud: boolean;
  model?: string;
};

type PendingAttachment = {
  filename: string;
  chars: number;
  preview: string;
  text: string;
};

type ActionDialog = {
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm?: () => void;
  onCancel?: () => void;
  children?: ReactNode;
};

const suggestions = [
  "Find recently funded AI startups",
  "Remote backend roles at seed-stage companies",
  "Draft an intro to a founder",
];

export function Chat({
  initialSession,
  initialHealth,
  initialUserKey,
}: {
  initialSession: SessionState;
  initialHealth: HealthState;
  initialUserKey: string;
}) {
  setChatStorageUser(initialUserKey);

  const {
    store,
    active,
    createSession,
    selectSession,
    deleteSession,
    togglePin,
    appendMessage,
    updateMessage,
    clearSessionMessages,
    messageId,
  } = useChatSessions();

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [session, setSession] = useState<SessionState>(initialSession);
  const [connectOpen, setConnectOpen] = useState(false);
  const [view, setView] = useState<"chat" | "profile">("chat");
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [action, setAction] = useState<ActionDialog | null>(null);
  const [pendingAttachment, setPendingAttachment] = useState<PendingAttachment | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const messages = active.messages;
  const canChat = initialHealth.ok;
  const connectionLabel = session.connected
    ? "OpenCode"
    : initialHealth.cloud
      ? "Cloud AI"
      : initialHealth.ok
        ? "Not connected"
        : "Offline";
  const online = initialHealth.ok;
  const pinnedCount = store.sessions.filter((chat) => chat.pinned).length;

  const onConnected = useCallback((connected: { email?: string; orgName?: string }) => {
    setSession({ connected: true, email: connected.email, orgName: connected.orgName });
    setConnectOpen(false);
  }, []);

  const loadProfile = useCallback(async () => {
    setProfileLoading(true);
    setProfileError(null);
    try {
      const response = await fetch("/api/profile", { cache: "no-store" });
      const body = (await response.json()) as ProfileData & { error?: string };
      if (!response.ok) throw new Error(body.error ?? "Could not load your profile.");
      setProfile(body);
    } catch (caught) {
      setProfileError(caught instanceof Error ? caught.message : "Could not load your profile.");
    } finally {
      setProfileLoading(false);
    }
  }, []);

  const openProfile = useCallback(() => {
    setView("profile");
    void loadProfile();
  }, [loadProfile]);

  const disconnect = useCallback(async () => {
    await fetch("/api/auth/opencode/logout", { method: "POST" });
    setSession({ connected: false });
  }, []);

  const send = useCallback(
    async (value: string, attachment?: PendingAttachment) => {
      const text = value.trim() || (attachment ? `Use the attached document.` : "");
      if (!text || sending || !canChat) return;

      const sessionId = active.id;

      if (text === "/clear" && !attachment) {
        setInput("");
        clearSessionMessages(sessionId);
        void fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: "/clear", sessionId, history: [] }),
        }).catch(() => undefined);
        return;
      }

      const history = active.messages
        .filter((message) => !message.pending && !message.error)
        .map((message) => ({ role: message.role, content: message.text }))
        .slice(-20);

      const pendingId = messageId();
      const visibleText = attachment
        ? `Attached ${attachment.filename}${value.trim() ? `\n${value.trim()}` : ""}`
        : text;

      appendMessage(sessionId, {
        id: messageId(),
        role: "user",
        text: visibleText,
        attachment: attachment?.filename,
      });
      appendMessage(sessionId, {
        id: pendingId,
        role: "assistant",
        text: "",
        pending: true,
      });

      setInput("");
      setPendingAttachment(null);
      setSending(true);

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: text,
            sessionId,
            history,
            attachment: attachment
              ? { filename: attachment.filename, text: attachment.text }
              : undefined,
          }),
        });
        const data = (await response.json()) as { reply?: string; message?: string };

        if (!response.ok) {
          if (response.status === 401) {
            setSession({ connected: false });
            setConnectOpen(true);
          }
          updateMessage(sessionId, pendingId, {
            pending: false,
            error: true,
            text:
              data.message ??
              (response.status === 401
                ? "OpenCode session expired. Connect again."
                : "The agent is unavailable. Try again."),
          });
          return;
        }

        updateMessage(sessionId, pendingId, {
          pending: false,
          text: data.reply || "No response.",
        });
      } catch {
        updateMessage(sessionId, pendingId, {
          pending: false,
          error: true,
          text: "Couldn't reach the agent. Start the web app and try again.",
        });
      } finally {
        setSending(false);
      }
    },
    [
      active,
      appendMessage,
      canChat,
      clearSessionMessages,
      messageId,
      sending,
      updateMessage,
    ]
  );

  const requestNewChat = useCallback(() => {
    setAction({
      title: "Start a new chat?",
      description: "Your current chat stays in the sidebar.",
      confirmLabel: "New chat",
      onConfirm: () => {
        createSession();
        setView("chat");
        setInput("");
      },
    });
  }, [createSession]);

  const requestPin = useCallback(
    (chat: ChatSession) => {
      if (!chat.pinned && pinnedCount >= 3) {
        setAction({
          title: "Pin limit reached",
          description: "You can pin up to 3 chats. Unpin another chat first.",
        });
        return;
      }
      setAction({
        title: chat.pinned ? "Unpin this chat?" : "Pin this chat?",
        description: chat.pinned
          ? "It will return to its normal position."
          : "Pinned chats always stay at the top.",
        confirmLabel: chat.pinned ? "Unpin" : "Pin",
        onConfirm: () => {
          togglePin(chat.id);
        },
      });
    },
    [pinnedCount, togglePin]
  );

  const requestDelete = useCallback(
    (chat: ChatSession) => {
      setAction({
        title: "Delete this chat?",
        description: `"${chat.title}" will be removed from this browser.`,
        confirmLabel: "Delete",
        destructive: true,
        onConfirm: () => {
          deleteSession(chat.id);
        },
      });
    },
    [deleteSession]
  );

  const requestDisconnect = useCallback(() => {
    setAction({
      title: "Disconnect OpenCode?",
      description: "Your chats and memory stay. You can reconnect anytime.",
      confirmLabel: "Disconnect",
      onConfirm: () => {
        void disconnect();
      },
    });
  }, [disconnect]);

  const requestCommand = useCallback(
    (command: string, title: string, description: string) => {
      setAction({
        title,
        description,
        confirmLabel: "Continue",
        onConfirm: () => {
          void send(command);
        },
      });
    },
    [send]
  );

  const pickFile = useCallback((accept: string) => {
    if (!fileInputRef.current) return;
    fileInputRef.current.accept = accept;
    fileInputRef.current.click();
  }, []);

  const handleFile = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;

      if (file.size > 15 * 1024 * 1024) {
        setAction({
          title: "File is too large",
          description: "Upload a PDF, DOCX, or Markdown file under 15 MB.",
        });
        return;
      }

      setUploading(file.name);
      try {
        const form = new FormData();
        form.append("file", file);
        const response = await fetch("/api/attachments", { method: "POST", body: form });
        const data = (await response.json().catch(() => ({}))) as {
          filename?: string;
          chars?: number;
          preview?: string;
          text?: string;
          error?: string;
        };

        setUploading(null);

        if (!response.ok || !data.text || !data.filename) {
          setAction({
            title: "Could not read that file",
            description:
              data.error ??
              `The upload failed (HTTP ${response.status}). Try a PDF, DOCX, or Markdown file.`,
          });
          return;
        }

        const attachment: PendingAttachment = {
          filename: data.filename,
          chars: data.chars ?? data.text.length,
          preview: data.preview ?? data.text.slice(0, 700),
          text: data.text,
        };
        setPendingAttachment(attachment);
        setAction({
          title: "Add this document to memory?",
          description: `${attachment.filename} · ${attachment.chars} characters. The agent will extract your profile and remember it.`,
          confirmLabel: "Add to memory",
          onConfirm: () => {
            setPendingAttachment(null);
            void send("", attachment);
          },
          onCancel: () => {
            setPendingAttachment(null);
          },
          children: (
            <pre className="max-h-40 overflow-auto rounded-md bg-muted p-2 text-xs whitespace-pre-wrap">
              {attachment.preview}
            </pre>
          ),
        });
      } catch {
        setUploading(null);
        setAction({
          title: "Could not read that file",
          description: "The upload did not reach the server. Check your connection and try again.",
        });
      }
    },
    [send]
  );

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    void send(input);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send(input);
    }
  };

  const initials = useMemo(
    () => (session.email ? session.email.slice(0, 1).toUpperCase() : "OC"),
    [session.email]
  );

  return (
    <>
      <a
        href="#chat"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:text-sm focus:shadow"
      >
        Skip to chat
      </a>

      <SidebarProvider className="h-svh min-h-0 overflow-hidden">
        <Sidebar variant="inset" collapsible="icon">
          <SidebarHeader>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton size="lg" render={<div />}>
                  <Avatar className="rounded-lg">
                    <AvatarImage src="/logo.png" alt="Job Agent" width={32} height={32} />
                    <AvatarFallback>JA</AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left leading-tight">
                    <span className="truncate font-medium">Job Agent</span>
                    <span className="truncate text-xs text-muted-foreground">Personal search</span>
                  </div>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>

          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Chats</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {store.sessions.map((chat) => (
                    <SidebarMenuItem key={chat.id}>
                      <SidebarMenuButton
                        isActive={chat.id === store.activeId}
                        tooltip={chat.title}
                        onClick={() => {
                          selectSession(chat.id);
                          setView("chat");
                        }}
                      >
                        {chat.pinned ? (
                          <PinIcon className="fill-current" />
                        ) : (
                          <MessageSquareIcon />
                        )}
                        <span>{chat.title}</span>
                      </SidebarMenuButton>
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={<SidebarMenuAction showOnHover aria-label="Chat actions" />}
                        >
                          <MoreHorizontalIcon />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent side="right" align="start" className="w-44">
                          <DropdownMenuItem onClick={() => requestPin(chat)}>
                            {chat.pinned ? <PinOffIcon /> : <PinIcon />}
                            {chat.pinned ? "Unpin" : "Pin"}
                          </DropdownMenuItem>
                          <DropdownMenuItem variant="destructive" onClick={() => requestDelete(chat)}>
                            <Trash2Icon />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            <SidebarGroup>
              <SidebarGroupLabel>Actions</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton tooltip="New chat" onClick={requestNewChat} disabled={sending}>
                      <PlusIcon />
                      <span>New chat</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      tooltip="Discover startups"
                      onClick={() =>
                        requestCommand(
                          "/discover",
                          "Run discovery now?",
                          "Search YC, Hacker News, funding news, job boards, and career pages. It can take a minute."
                        )
                      }
                      disabled={!canChat || sending}
                    >
                      <SearchIcon />
                      <span>Discover</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      tooltip="Saved jobs"
                      onClick={() =>
                        requestCommand("/jobs", "Open saved jobs?", "Show the opportunities saved in your profile.")
                      }
                      disabled={!canChat || sending}
                    >
                      <BriefcaseIcon />
                      <span>Jobs</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      tooltip="Profile"
                      onClick={openProfile}
                      isActive={view === "profile"}
                    >
                      <UserIcon />
                      <span>Profile</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>

        <SidebarInset id="chat" className="min-h-0 overflow-hidden">
          <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
            <SidebarTrigger className="-ml-1" />
            <h1 className="truncate text-sm font-medium">
              {view === "profile" ? "Profile" : "Job search"}
            </h1>
            <div className="ml-auto flex min-w-0 items-center gap-2">
              <Badge variant="secondary" className="hidden gap-1.5 rounded-md sm:inline-flex">
                {session.connected ? (
                  <Image
                    src="/opencode-logo.png"
                    alt=""
                    width={14}
                    height={14}
                    className="rounded-sm"
                  />
                ) : null}
                {connectionLabel}
              </Badge>
              <ThemeToggle />
              {session.connected ? (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label="Account menu"
                  >
                    <Avatar size="sm">
                      <AvatarFallback>{initials}</AvatarFallback>
                    </Avatar>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuGroup>
                      <DropdownMenuLabel>
                        <div className="flex min-w-0 items-center gap-2">
                          <Image
                            src="/opencode-logo.png"
                            alt=""
                            width={16}
                            height={16}
                            className="rounded-sm"
                          />
                          <div className="min-w-0">
                            <span className="block truncate">{session.email ?? "OpenCode"}</span>
                            <span className="block truncate font-normal">
                              {session.orgName ?? "Personal workspace"}
                            </span>
                          </div>
                        </div>
                      </DropdownMenuLabel>
                      <DropdownMenuItem onClick={requestDisconnect}>
                        <LogOutIcon />
                        Disconnect
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setConnectOpen(true)}
                  disabled={!online}
                >
                  <Image
                    src="/opencode-logo.png"
                    alt=""
                    width={16}
                    height={16}
                    className="rounded-sm"
                  />
                  Connect
                </Button>
              )}
              <UserButton size="icon" hideSettings />
            </div>
          </header>

          {!online ? (
            <div className="border-b bg-muted px-4 py-2 text-center text-xs text-muted-foreground">
              Agent offline. Start the web app and refresh.
            </div>
          ) : null}

          {view === "profile" ? (
            <ProfileScreen
              data={profile}
              loading={profileLoading}
              error={profileError}
              onRefresh={loadProfile}
              onBack={() => setView("chat")}
            />
          ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            <MessageScrollerProvider autoScroll defaultScrollPosition="end">
              <MessageScroller className="h-auto min-h-0 flex-1">
                <MessageScrollerViewport aria-label="Conversation" tabIndex={0}>
                  <MessageScrollerContent
                    role="log"
                    aria-live="polite"
                    aria-relevant="additions"
                    className="mx-auto w-full max-w-3xl gap-3 px-4 py-6 sm:px-6"
                  >
                    {messages.map((message, index) => (
                      <MessageScrollerItem
                        key={message.id}
                        messageId={message.id}
                        scrollAnchor={index === messages.length - 1}
                      >
                        <Message align={message.role === "user" ? "end" : "start"}>
                          <MessageContent>
                            <Bubble
                              variant={
                                message.error
                                  ? "destructive"
                                  : message.role === "user"
                                    ? "default"
                                    : "secondary"
                              }
                              align={message.role === "user" ? "end" : "start"}
                            >
                              <BubbleContent className="rounded-lg px-3.5 py-2">
                                {message.pending ? (
                                  <span className="flex items-center gap-2 text-muted-foreground">
                                    <Spinner className="size-3.5" />
                                    Researching…
                                  </span>
                                ) : (
                                  <RichText text={message.text} />
                                )}
                              </BubbleContent>
                            </Bubble>
                          </MessageContent>
                        </Message>
                      </MessageScrollerItem>
                    ))}

                    {messages.length === 1 ? (
                      <MessageScrollerItem>
                        <div className="flex flex-wrap gap-2 px-1 pt-1">
                          {suggestions.map((suggestion) => (
                            <Button
                              key={suggestion}
                              variant="outline"
                              size="sm"
                              className="h-auto rounded-md px-3 py-1.5 text-left text-xs font-normal"
                              onClick={() => void send(suggestion)}
                              disabled={!canChat}
                            >
                              {suggestion}
                            </Button>
                          ))}
                        </div>
                      </MessageScrollerItem>
                    ) : null}

                    <MessageScrollerItem scrollAnchor />
                  </MessageScrollerContent>
                </MessageScrollerViewport>
                <MessageScrollerButton />
              </MessageScroller>
            </MessageScrollerProvider>

            <form onSubmit={submit} className="shrink-0 border-t bg-background px-4 py-3 sm:px-6">
              <div className="mx-auto w-full max-w-3xl">
                {uploading || pendingAttachment ? (
                  <Attachment
                    state={uploading ? "processing" : "done"}
                    className="mb-2 w-full"
                  >
                    <AttachmentMedia>
                      {uploading ? <Spinner className="size-4" /> : <FileTextIcon className="size-4" />}
                    </AttachmentMedia>
                    <AttachmentContent>
                      <AttachmentTitle>
                        {uploading ?? pendingAttachment?.filename}
                      </AttachmentTitle>
                      <AttachmentDescription>
                        {uploading
                          ? "Extracting…"
                          : `${pendingAttachment?.chars ?? 0} characters`}
                      </AttachmentDescription>
                    </AttachmentContent>
                    {!uploading && pendingAttachment ? (
                      <AttachmentActions>
                        <AttachmentAction
                          aria-label="Remove attachment"
                          onClick={() => setPendingAttachment(null)}
                        >
                          <XIcon />
                        </AttachmentAction>
                      </AttachmentActions>
                    ) : null}
                  </Attachment>
                ) : null}

                <InputGroup className="h-auto rounded-xl border-border bg-background shadow-sm">
                  <InputGroupAddon align="inline-start">
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Add attachment"
                          />
                        }
                      >
                        <PaperclipIcon />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start" className="w-40">
                        <DropdownMenuItem onClick={() => pickFile(".pdf")}>
                          PDF
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => pickFile(".docx")}>
                          DOCX
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => pickFile(".md,.markdown,.txt,.csv")}>
                          Markdown
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <input
                      ref={fileInputRef}
                      type="file"
                      className="hidden"
                      onChange={(event) => void handleFile(event)}
                    />
                  </InputGroupAddon>
                  <InputGroupTextarea
                    name="message"
                    aria-label="Message"
                    placeholder="Message Job Agent…"
                    autoComplete="off"
                    spellCheck
                    rows={1}
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    onKeyDown={onKeyDown}
                    className="max-h-32 min-h-9 py-2"
                    disabled={!canChat}
                  />
                  <InputGroupAddon align="inline-end">
                    <Button
                      type="submit"
                      size="icon-sm"
                      className="rounded-md"
                      aria-label="Send message"
                      aria-disabled={!input.trim() || sending || !canChat}
                    >
                      {sending ? <Spinner className="size-4" /> : <ArrowUpIcon />}
                    </Button>
                  </InputGroupAddon>
                </InputGroup>
              </div>
            </form>
          </div>
          )}
        </SidebarInset>
      </SidebarProvider>

      <ConnectDialog open={connectOpen} onOpenChange={setConnectOpen} onConnected={onConnected} />

      {action ? (
        <ConfirmDialog
          open={action !== null}
          onOpenChange={(open) => {
            if (!open) setAction(null);
          }}
          title={action.title}
          description={action.description}
          confirmLabel={action.confirmLabel}
          destructive={action.destructive}
          onConfirm={action.onConfirm}
          onCancel={action.onCancel}
        >
          {action.children}
        </ConfirmDialog>
      ) : null}
    </>
  );
}
