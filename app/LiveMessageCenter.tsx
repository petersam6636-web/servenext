"use client";

import {
  ArrowRight,
  Bell,
  Check,
  FileText,
  Loader2,
  MessageCircle,
  Paperclip,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase-client";
import type {
  CustomerMessageReadInsert,
  UserMessageReadInsert,
} from "@/types";

type Audience = "customer" | "user";

type MessageRow = {
  id: string;
  content: string | null;
  created_at: string;
  pdf_image: string | null;
  attachmentUrl: string | null;
  attachmentKind: "image" | "pdf" | "file" | null;
};

type ReadMessage = MessageRow & {
  isRead: boolean;
  recipientId: string;
};

type DatabaseRow = Record<string, unknown>;

function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return String(error);
}

function formatMessageTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GH", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getAttachmentKind(path: string): "image" | "pdf" | "file" {
  const fileName = path.split(/[?#]/, 1)[0].split("/").pop() ?? "";
  const extension = fileName.split(".").pop()?.toLowerCase();

  if (["jpg", "jpeg", "png", "webp", "gif", "avif"].includes(extension ?? "")) {
    return "image";
  }
  if (extension === "pdf") return "pdf";
  return "file";
}

export default function LiveMessageCenter({
  audience,
  userId,
  display = "popover",
}: {
  audience: Audience;
  userId: string;
  display?: "popover" | "inbox";
}) {
  const isInbox = display === "inbox";
  const inboxHref =
    audience === "user"
      ? `/user/inbox?id=${encodeURIComponent(userId)}`
      : "/inbox";
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [messages, setMessages] = useState<ReadMessage[]>([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [savingMessageId, setSavingMessageId] = useState("");
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    let refreshVersion = 0;
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const channels: ReturnType<typeof supabase.channel>[] = [];
    let recipientIds: string[] = [];

    async function refresh() {
      const version = ++refreshVersion;

      try {
        const messageQuery =
          audience === "user"
            ? supabase
                .from("user_messages")
                .select("id,content,created_at,pdf_image", {
                  count: "exact",
                })
                .order("created_at", { ascending: false })
                .limit(isInbox ? 50 : 20)
            : supabase
                .from("customer_messages")
                .select("id,content,created_at,pdf_image", { count: "exact" })
                .order("created_at", { ascending: false })
                .limit(isInbox ? 50 : 20);

        const readCountQuery =
          audience === "user"
            ? supabase
                .from("user_message_reads")
                .select("id", { count: "exact", head: true })
                .eq("user_id", userId)
                .eq("is_read", true)
            : recipientIds.length > 0
              ? supabase
                  .from("customer_message_reads")
                  .select("id", { count: "exact", head: true })
                  .in("customer_id", recipientIds)
                  .eq("is_read", true)
              : Promise.resolve({ count: 0, error: null });

        const [messageResult, readCountResult] = await Promise.all([
          messageQuery,
          readCountQuery,
        ]);
        if (messageResult.error) throw messageResult.error;
        if (readCountResult.error) throw readCountResult.error;

        const rows = (messageResult.data ?? []) as unknown as MessageRow[];
        const messageIds = rows.map((row) => row.id);
        let receiptRows: DatabaseRow[] = [];

        if (messageIds.length > 0 && (audience === "user" || recipientIds.length > 0)) {
          const receiptResult =
            audience === "user"
              ? await supabase
                  .from("user_message_reads")
                  .select("message_id,is_read")
                  .eq("user_id", userId)
                  .in("message_id", messageIds)
              : await supabase
                  .from("customer_message_reads")
                  .select("message_id,is_read")
                  .in("customer_id", recipientIds)
                  .in("message_id", messageIds);

          if (receiptResult.error) throw receiptResult.error;
          receiptRows = (receiptResult.data ?? []) as unknown as DatabaseRow[];
        }

        const readByMessageId = new Map(
          receiptRows.map((receipt) => [
            String(receipt.message_id),
            receipt.is_read === true,
          ])
        );
        const recipientIdByMessageId = new Map(
          rows.map((row) => [
            row.id,
            audience === "user" ? userId : recipientIds[0] ?? "",
          ])
        );
        const attachmentBucket =
          audience === "user" ? "user_images" : "customer_images";
        const displayRows = await Promise.all(
          rows.map(async (row) => {
            const path = row.pdf_image;
            if (!path) {
              return {
                ...row,
                attachmentUrl: null,
                attachmentKind: null,
              };
            }

            const attachmentKind = getAttachmentKind(path);
            if (path.startsWith("https://") || path.startsWith("http://")) {
              return {
                ...row,
                attachmentUrl: path,
                attachmentKind,
              };
            }

            const { data, error } = await supabase.storage
              .from(attachmentBucket)
              .createSignedUrl(path, 60 * 60);
            if (error) {
              console.error("ServeNext broadcast attachment could not be opened.", {
                path,
                message: error.message,
              });
              return {
                ...row,
                attachmentUrl: null,
                attachmentKind,
              };
            }

            return {
              ...row,
              attachmentUrl: data?.signedUrl ?? null,
              attachmentKind,
            };
          })
        );

        if (!active || version !== refreshVersion) return;

        setMessages(
          displayRows.map((row) => ({
            ...row,
            isRead: readByMessageId.get(row.id) === true,
            recipientId: recipientIdByMessageId.get(row.id) ?? "",
          }))
        );
        setUnreadCount(
          Math.max(
            0,
            (messageResult.count ?? rows.length) -
              (readCountResult.count ?? 0)
          )
        );
        setErrorMessage("");
      } catch (error) {
        console.error("ServeNext live message refresh failed.", error);
        if (active && version === refreshVersion) {
          setErrorMessage(getErrorMessage(error));
        }
      } finally {
        if (active && version === refreshVersion) setLoading(false);
      }
    }

    function scheduleRefresh() {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => void refresh(), 180);
    }

    async function start() {
      const { data: roleRow, error: roleError } = await supabase
        .from("roles")
        .select("role")
        .eq("user_id", userId)
        .maybeSingle();

      if (roleError) throw roleError;
      if (roleRow?.role?.trim().toLowerCase() !== audience) {
        throw new Error("This message group is not available for your account role.");
      }

      if (audience === "customer") {
        const { data, error } = await supabase
          .from("customers")
          .select("id")
          .eq("user_id", userId)
          .order("id", { ascending: true })
          .limit(1);

        if (error) throw error;
        recipientIds = (data ?? [])
          .map((row) => row.id)
          .filter((id): id is string => typeof id === "string" && id.length > 0);
      } else {
        recipientIds = [userId];
      }

      if (!active) return;

      const messageTable =
        audience === "user" ? "user_messages" : "customer_messages";
      const readTable =
        audience === "user" ? "user_message_reads" : "customer_message_reads";
      const participantColumn = audience === "user" ? "user_id" : "customer_id";

      function handleSubscriptionStatus(
        status: string,
        error: { message: string } | null
      ) {
        if (
          active &&
          (status === "CHANNEL_ERROR" || status === "TIMED_OUT")
        ) {
          setErrorMessage(
            error?.message ?? `Live updates unavailable (${status}).`
          );
        }
      }

      const messageChannel = supabase
        .channel(`live-broadcasts-${audience}-${userId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: messageTable,
          },
          scheduleRefresh
        )
        .subscribe(handleSubscriptionStatus);
      channels.push(messageChannel);

      for (const recipientId of recipientIds) {
        const readChannel = supabase
          .channel(`live-broadcast-reads-${audience}-${userId}-${recipientId}`)
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: readTable,
              filter: `${participantColumn}=eq.${recipientId}`,
            },
            scheduleRefresh
          )
          .subscribe(handleSubscriptionStatus);
        channels.push(readChannel);
      }

      await refresh();
    }

    void start().catch((error: unknown) => {
      console.error("ServeNext live messages failed to start.", error);
      if (active) {
        setErrorMessage(getErrorMessage(error));
        setLoading(false);
      }
    });

    return () => {
      active = false;
      if (refreshTimer) clearTimeout(refreshTimer);
      channels.forEach((channel) => {
        void supabase.removeChannel(channel);
      });
    };
  }, [audience, userId, isInbox]);

  useEffect(() => {
    if (!open) return;

    function closeOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !panelRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  async function markAsRead(message: ReadMessage) {
    if (message.isRead || !message.recipientId || savingMessageId) return;

    setSavingMessageId(message.id);
    setErrorMessage("");

    try {
      const isUserMessage = audience === "user";
      const readTable = isUserMessage
        ? "user_message_reads"
        : "customer_message_reads";
      const participantColumn = isUserMessage ? "user_id" : "customer_id";
      const participantId = isUserMessage ? userId : message.recipientId;

      const { data: existingReceipt, error: lookupError } = await supabase
        .from(readTable)
        .select("id")
        .eq("message_id", message.id)
        .eq(participantColumn, participantId)
        .maybeSingle();
      if (lookupError) throw lookupError;

      const readAt = new Date().toISOString();
      if (existingReceipt) {
        const { error } = await supabase
          .from(readTable)
          .update({ is_read: true, read_at: readAt })
          .eq("id", existingReceipt.id);
        if (error) throw error;
      } else {
        const receipt: UserMessageReadInsert | CustomerMessageReadInsert =
          audience === "user"
            ? {
                message_id: message.id,
                user_id: userId,
                is_read: true,
                read_at: readAt,
              }
            : {
                message_id: message.id,
                customer_id: message.recipientId,
                is_read: true,
                read_at: readAt,
              };

        const { error } = await supabase.from(readTable).insert(receipt);
        if (error) throw error;
      }

      setMessages((current) =>
        current.map((item) =>
          item.id === message.id ? { ...item, isRead: true } : item
        )
      );
      setUnreadCount((current) => Math.max(0, current - 1));
    } catch (error) {
      console.error("ServeNext message read update failed.", error);
      setErrorMessage(getErrorMessage(error));
    } finally {
      setSavingMessageId("");
    }
  }

  if (isInbox) {
    return (
      <section
        aria-labelledby="broadcast-inbox-title"
        className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-sm"
      >
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-4 sm:px-7">
          <div>
            <h1
              className="text-xl font-bold tracking-tight text-[var(--foreground)]"
              id="broadcast-inbox-title"
            >
              Broadcast inbox
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Messages for your {audience} account
            </p>
          </div>
          <span className="rounded-full bg-[var(--brand-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--brand-deep)] dark:bg-[var(--brand-deep)] dark:text-[var(--brand-accent)]">
            {unreadCount} unread
          </span>
        </header>

        {errorMessage && (
          <p
            aria-live="polite"
            className="border-b border-rose-200 bg-rose-50 px-5 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200"
            role="alert"
          >
            {errorMessage}
          </p>
        )}

        <div className="max-h-[75vh] overflow-y-auto p-4 sm:p-6">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-[var(--muted)]">
              <Loader2 aria-hidden="true" className="animate-spin" size={18} />
              Loading broadcasts...
            </div>
          ) : messages.length === 0 ? (
            <div className="py-12 text-center">
              <MessageCircle
                aria-hidden="true"
                className="mx-auto text-[var(--muted)]"
                size={28}
              />
              <p className="mt-3 font-semibold text-[var(--foreground)]">
                No broadcasts yet
              </p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Admin announcements for your role will appear here.
              </p>
            </div>
          ) : (
            <ul className="mx-auto grid max-w-3xl gap-4">
              {messages.map((message) => (
                <li key={message.id}>
                  <article className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4 sm:p-5">
                    <header className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[var(--foreground)]">
                        ServeNext announcement
                      </p>
                      <div className="flex items-center gap-3">
                        <time className="text-xs text-[var(--muted)]">
                          {formatMessageTime(message.created_at)}
                        </time>
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            message.isRead
                              ? "bg-[var(--surface)] text-[var(--muted)]"
                              : "bg-[var(--brand-soft)] text-[var(--brand-deep)] dark:bg-[var(--brand-deep)] dark:text-[var(--brand-accent)]"
                          }`}
                        >
                          {message.isRead ? "Read" : "Unread"}
                        </span>
                      </div>
                    </header>

                    {message.content && (
                      <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-[var(--foreground)]">
                        {message.content}
                      </p>
                    )}

                    {message.attachmentUrl &&
                      message.attachmentKind === "image" && (
                        <a
                          className="mt-4 block w-fit max-w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]"
                          href={message.attachmentUrl}
                          rel="noopener noreferrer"
                          target="_blank"
                        >
                          <img
                            alt="Broadcast image attachment"
                            className="max-h-[28rem] max-w-full object-contain"
                            loading="lazy"
                            src={message.attachmentUrl}
                          />
                        </a>
                      )}

                    {message.attachmentUrl &&
                      message.attachmentKind === "pdf" && (
                        <div className="mt-4 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                          <iframe
                            className="h-[65vh] max-h-[48rem] min-h-80 w-full"
                            loading="lazy"
                            src={message.attachmentUrl}
                            title="Broadcast PDF attachment"
                          />
                          <div className="border-t border-[var(--border)] px-3 py-2">
                            <a
                              className="text-sm font-medium text-[var(--brand-primary)] hover:underline"
                              href={message.attachmentUrl}
                              rel="noopener noreferrer"
                              target="_blank"
                            >
                              Open PDF in a new tab
                            </a>
                          </div>
                        </div>
                      )}

                    {message.attachmentUrl &&
                      message.attachmentKind === "file" && (
                        <a
                          className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-medium text-[var(--foreground)] hover:border-[var(--brand-primary)]"
                          href={message.attachmentUrl}
                          rel="noopener noreferrer"
                          target="_blank"
                        >
                          <FileText aria-hidden="true" size={17} />
                          Open attachment
                        </a>
                      )}

                    {message.pdf_image && !message.attachmentUrl && (
                      <p className="mt-3 text-sm text-[var(--muted)]">
                        Attachment preview is unavailable.
                      </p>
                    )}

                    <footer className="mt-4 flex justify-end border-t border-[var(--border)] pt-3">
                      <button
                        aria-label={
                          !message.recipientId
                            ? "Read tracking unavailable for this account"
                            : message.isRead
                              ? "Message already read"
                              : "Mark message as read"
                        }
                        className="rounded-full px-3 py-1.5 text-xs font-semibold text-[var(--brand-primary)] transition hover:bg-[var(--brand-soft)] disabled:cursor-default disabled:text-[var(--muted)] disabled:hover:bg-transparent"
                        disabled={
                          message.isRead ||
                          !message.recipientId ||
                          savingMessageId === message.id
                        }
                        onClick={() => void markAsRead(message)}
                        type="button"
                      >
                        {savingMessageId === message.id
                          ? "Saving..."
                          : message.isRead
                            ? "Read"
                            : message.recipientId
                              ? "Mark as read"
                              : "Read status unavailable"}
                      </button>
                    </footer>
                  </article>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    );
  }

  return (
    <div className="relative">
      <button
        aria-label={`Broadcast messages, ${unreadCount} unread`}
        aria-expanded={open}
        className="relative grid size-10 place-items-center rounded-xl text-[var(--muted)] transition hover:bg-[var(--background)] hover:text-[var(--brand-primary)]"
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        <MessageCircle aria-hidden="true" size={20} />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-rose-600 px-1 text-center text-[10px] font-bold leading-5 text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <section
          aria-label="Recent broadcast messages"
          className="fixed left-4 right-4 top-20 z-[60] w-auto overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xl sm:left-auto sm:right-6 sm:w-[min(22rem,calc(100vw-3rem))]"
          ref={panelRef}
        >
          <header className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
            <div className="flex items-center gap-2">
              <Bell aria-hidden="true" className="text-[var(--brand-primary)]" size={17} />
              <h2 className="text-sm font-semibold text-[var(--foreground)]">
                Broadcast alerts
              </h2>
            </div>
            <span className="rounded-full bg-[var(--brand-soft)] px-2 py-1 text-[11px] font-semibold text-[var(--brand-deep)] dark:bg-[var(--brand-deep)] dark:text-[var(--brand-accent)]">
              {unreadCount} unread
            </span>
          </header>

          {errorMessage && (
            <p
              aria-live="polite"
              className="border-b border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200"
              role="alert"
            >
              {errorMessage}
            </p>
          )}

          <div className="max-h-[min(60vh,28rem)] overflow-y-auto p-2">
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-8 text-sm text-[var(--muted)]">
                <Loader2 aria-hidden="true" className="animate-spin" size={17} />
                Loading messages...
              </div>
            ) : messages.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <MessageCircle
                  aria-hidden="true"
                  className="mx-auto text-[var(--muted)]"
                  size={22}
                />
                <p className="mt-2 text-sm font-medium text-[var(--foreground)]">
                  You&apos;re all caught up
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  New messages will appear here.
                </p>
              </div>
            ) : (
              <ul className="grid gap-1">
                {messages.map((message) => (
                  <li key={message.id}>
                    <button
                      aria-label={
                        !message.recipientId
                          ? "Read tracking unavailable for this account"
                          : message.isRead
                          ? "Message already read"
                          : "Mark message as read"
                      }
                      className="flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-[var(--background)] disabled:cursor-default"
                      disabled={
                        message.isRead ||
                        !message.recipientId ||
                        savingMessageId === message.id
                      }
                      onClick={() => void markAsRead(message)}
                      type="button"
                    >
                      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-[var(--brand-soft)] text-[var(--brand-deep)] dark:bg-[var(--brand-deep)] dark:text-[var(--brand-accent)]">
                        {savingMessageId === message.id ? (
                          <Loader2 aria-hidden="true" className="animate-spin" size={15} />
                        ) : message.isRead ? (
                          <Check aria-hidden="true" size={15} />
                        ) : (
                          <MessageCircle aria-hidden="true" size={15} />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[var(--foreground)]">
                            ServeNext message
                          </span>
                          <time className="shrink-0 text-[10px] text-[var(--muted)]">
                            {formatMessageTime(message.created_at)}
                          </time>
                        </span>
                        <span className="mt-1 line-clamp-2 block text-xs leading-5 text-[var(--muted)]">
                          {message.content || (
                            <span className="inline-flex items-center gap-1">
                              <Paperclip aria-hidden="true" size={12} />
                              Attachment
                            </span>
                          )}
                        </span>
                        {message.attachmentUrl &&
                          message.attachmentKind === "image" && (
                            <img
                              alt="Broadcast image attachment"
                              className="mt-2 max-h-32 max-w-full rounded-lg object-contain"
                              loading="lazy"
                              src={message.attachmentUrl}
                            />
                          )}
                        {message.attachmentKind === "pdf" && (
                          <span className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--brand-primary)]">
                            <FileText aria-hidden="true" size={13} />
                            PDF · Open inbox to view
                          </span>
                        )}
                        {!message.isRead && message.recipientId && (
                          <span className="mt-1 block text-[10px] font-medium text-[var(--brand-primary)]">
                            Tap to mark as read
                          </span>
                        )}
                        {!message.recipientId && (
                          <span className="mt-1 block text-[10px] text-[var(--muted)]">
                            Read tracking is unavailable for this account.
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <footer className="border-t border-[var(--border)] px-4 py-3">
            <Link
              className="flex items-center justify-between text-sm font-semibold text-[var(--brand-primary)] hover:underline"
              href={inboxHref}
              onClick={() => setOpen(false)}
            >
              Open inbox
              <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </footer>
        </section>
      )}
    </div>
  );
}
