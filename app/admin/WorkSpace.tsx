
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type { FormEvent, KeyboardEvent } from "react";

import {
  ArrowLeft,
  Check,
  CheckCheck,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  Loader2,
  MessageCircle,
  Paperclip,
  Send,
  Users,
  X,
} from "lucide-react";

import Link from "next/link";

import { supabase } from "@/lib/supabase-client";
import { uploadImage } from "@/lib/upload-image";
import type { CustomerMessageInsert, UserMessageInsert } from "@/types";


/* =========================================================
   TYPES
========================================================= */

type Audience = "customer" | "user";

type DatabaseRow = Record<string, unknown>;

interface Contact {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  recipientIds: string[];
}

interface ChatMessage {
  id: string;
  content: string;
  senderId: string;
  createdAt: string;
  pdfPath: string | null;
  pdfUrl: string | null;
  attachmentKind: "image" | "pdf" | "file" | null;
  isRead: boolean | null;
  readCount: number;
  recipientCount: number;
}

interface AdminDirectMessageWorkspaceProps {
  audience: Audience;
  adminId: string;
}


/* =========================================================
   HELPERS
========================================================= */

function readString(
  row: DatabaseRow | undefined,
  ...keys: string[]
): string {
  if (!row) return "";

  for (const key of keys) {
    const value = row[key];

    if (
      typeof value === "string" &&
      value.trim().length > 0
    ) {
      return value.trim();
    }
  }

  return "";
}

function formatTime(value: string): string {
  return new Intl.DateTimeFormat("en-GH", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function getErrorMessage(error: unknown): string {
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

function makeSafeFileName(name: string): string {
  return name.replace(/[^\w.-]/g, "_");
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

function getAllowedAttachmentType(file: File): string | null {
  const extension = file.name.split(".").pop()?.toLowerCase();
  const allowedTypes: Record<string, string> = {
    pdf: "application/pdf",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    gif: "image/gif",
    avif: "image/avif",
  };
  const expectedType = extension ? allowedTypes[extension] : undefined;

  if (!expectedType) return null;
  if (file.type && file.type !== expectedType) return null;
  return expectedType;
}

async function getBroadcastRecipientIds(audience: Audience): Promise<string[]> {
  const { data, error } = await supabase.from("roles").select("user_id,role");
  if (error) throw error;

  const roleRows = (data ?? []) as unknown as DatabaseRow[];
  const adminIds = new Set(
    roleRows
      .filter((row) => readString(row, "role").toLowerCase() === "admin")
      .map((row) => readString(row, "user_id"))
      .filter(Boolean)
  );
  const audienceRole = audience === "customer" ? "customer" : "user";
  const roleUserIds = [
    ...new Set(
      roleRows
        .filter((row) => readString(row, "role").toLowerCase() === audienceRole)
        .map((row) => readString(row, "user_id"))
        .filter((userId) => userId && !adminIds.has(userId))
    ),
  ];

  if (audience === "user") return roleUserIds;
  if (roleUserIds.length === 0) return [];

  const { data: customers, error: customersError } = await supabase
    .from("customers")
    .select("id,user_id")
    .in("user_id", roleUserIds)
    .order("id", { ascending: true });
  if (customersError) throw customersError;

  const recipientByUserId = new Map<string, string>();
  for (const customer of customers ?? []) {
    if (
      typeof customer.user_id === "string" &&
      typeof customer.id === "string" &&
      !recipientByUserId.has(customer.user_id)
    ) {
      recipientByUserId.set(customer.user_id, customer.id);
    }
  }
  return [...recipientByUserId.values()];
}


/* =========================================================
   AVATAR
========================================================= */

function ContactAvatar({
  contact,
  size = "size-12",
}: {
  contact: Contact;
  size?: string;
}) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [contact.avatar]);

  return (
    <div
      className={`${size} flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#DDE5E0] bg-[#E6ECE8] font-bold text-[#42584B] shadow-sm dark:border-[#35423C] dark:bg-[#293630] dark:text-[#C7D3CC]`}
    >
      {contact.avatar && !imageError ? (
        <img
          src={contact.avatar}
          alt={`${contact.name} profile`}
          className="h-full w-full object-cover"
          onError={() => setImageError(true)}
        />
      ) : (
        contact.id.startsWith("all-") ? (
          <Users aria-hidden="true" size={size === "size-11" ? 20 : 22} />
        ) : (
          <span>{contact.name.charAt(0).toUpperCase()}</span>
        )
      )}
    </div>
  );
}


/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function AdminDirectMessageWorkspace({
  audience,
  adminId: authorizedAdminId,
}: AdminDirectMessageWorkspaceProps) {
  const isCustomerChat = audience === "customer";

  const adminId = authorizedAdminId;

  const [selectedContact, setSelectedContact] =
    useState<Contact | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [draft, setDraft] = useState("");

  const [attachment, setAttachment] = useState<File | null>(null);

  const [loadingContacts, setLoadingContacts] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);

  const [mobileChatOpen, setMobileChatOpen] = useState(false);

  const [contactsError, setContactsError] = useState("");
  const [messagesError, setMessagesError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const draftInputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const textarea = draftInputRef.current;
    if (!textarea) return;

    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 160)}px`;
  }, [draft]);


  /* =======================================================
     LOAD GROUP AUDIENCE
  ======================================================= */

  const loadContacts = useCallback(async () => {
    setLoadingContacts(true);
    setContactsError("");

    try {
      const {
        data: authData,
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!authData.user) {
        throw new Error("Please sign in again.");
      }

      const currentAdminId = authData.user.id;

      if (currentAdminId !== authorizedAdminId) {
        throw new Error("Your session changed. Reload the page and try again.");
      }

      const [adminRoleResult, recipientIds] = await Promise.all([
        supabase
          .from("roles")
          .select("user_id")
          .eq("user_id", currentAdminId)
          .eq("role", "admin")
          .limit(1)
          .maybeSingle(),
        getBroadcastRecipientIds(audience),
      ]);

      if (adminRoleResult.error) throw adminRoleResult.error;
      if (!adminRoleResult.data) {
        throw new Error(
          "Only authorised ServeNext administrators can access this messaging centre."
        );
      }

      const groupName = isCustomerChat ? "All customers" : "All users";
      setSelectedContact({
        id: `all-${audience}`,
        name: groupName,
        email: `${recipientIds.length} recipients`,
        avatar: null,
        recipientIds,
      });
      setMobileChatOpen(true);
    } catch (error: unknown) {
      setContactsError(getErrorMessage(error));
    } finally {
      setLoadingContacts(false);
    }
  }, [audience, authorizedAdminId, isCustomerChat]);


  /* =======================================================
     LOAD MESSAGE HISTORY
  ======================================================= */

  const loadMessages = useCallback(
    async (contact: Contact) => {
      setLoadingMessages(true);
      setMessagesError("");

      try {
        let messageRows: DatabaseRow[] = [];
        let receiptRows: DatabaseRow[] = [];

        const messageTable = isCustomerChat
          ? "customer_messages"
          : "user_messages";
        const messageResult = await supabase
          .from(messageTable)
          .select("id,content,created_at,pdf_image")
          .order("created_at", { ascending: true });
        if (messageResult.error) throw messageResult.error;
        messageRows = (messageResult.data ?? []) as unknown as DatabaseRow[];

        if (contact.recipientIds.length > 0) {
          const receiptTable = isCustomerChat
            ? "customer_message_reads"
            : "user_message_reads";
          const recipientColumn = isCustomerChat ? "customer_id" : "user_id";
          const receiptResult = await supabase
            .from(receiptTable)
            .select(`message_id,${recipientColumn},is_read`)
            .in(recipientColumn, contact.recipientIds);
          if (receiptResult.error) throw receiptResult.error;
          receiptRows = (receiptResult.data ?? []) as unknown as DatabaseRow[];
        }

        const receiptMap = new Map<string, Set<string>>();

        for (const receipt of receiptRows) {
          if (receipt.is_read !== true) continue;
          const messageId = readString(receipt, "message_id");
          const recipientId = readString(
            receipt,
            isCustomerChat ? "customer_id" : "user_id"
          );
          if (!messageId || !recipientId) continue;
          const readRecipients = receiptMap.get(messageId) ?? new Set<string>();
          readRecipients.add(recipientId);
          receiptMap.set(messageId, readRecipients);
        }

        const signedUrls = new Map<string, Promise<string | null>>();
        const formattedMessages: ChatMessage[] = await Promise.all(
          messageRows.map(async (row) => {
            const path = readString(row, "pdf_image");
            const attachmentBucket = isCustomerChat
              ? "customer_images"
              : "user_images";

            let pdfUrl: string | null = null;

            if (path) {
              if (path.startsWith("https://") || path.startsWith("http://")) {
                pdfUrl = path;
              } else {
                let signedUrl = signedUrls.get(path);
                if (!signedUrl) {
                  signedUrl = (async () => {
                    let { data: signedFile, error: signError } =
                      await supabase.storage
                        .from(attachmentBucket)
                        .createSignedUrl(path, 60 * 60);

                    if (signError && path.startsWith("admin-messages/")) {
                      const legacyResult = await supabase.storage
                        .from("docu")
                        .createSignedUrl(path, 60 * 60);
                      signedFile = legacyResult.data;
                      signError = legacyResult.error;
                    }

                    if (signError) throw signError;
                    return signedFile?.signedUrl ?? null;
                  })();
                  signedUrls.set(path, signedUrl);
                }
                pdfUrl = await signedUrl;
              }
            }

            const id = readString(row, "id");
            const readCount = receiptMap.get(id)?.size ?? 0;
            const recipientCount = contact.recipientIds.length;

            return {
              id,
              content: readString(row, "content"),
              senderId: adminId,
              createdAt: readString(row, "created_at"),
              pdfPath: path || null,
              pdfUrl,
              attachmentKind: path ? getAttachmentKind(path) : null,
              isRead: recipientCount > 0 && readCount >= recipientCount,
              readCount,
              recipientCount,
            };
          })
        );

        const groupedMessages = new Map<string, ChatMessage>();
        for (const message of formattedMessages) {
          const groupKey =
            message.senderId === adminId
              ? JSON.stringify([
                  message.senderId,
                  message.createdAt,
                  message.content,
                  message.pdfPath,
                ])
              : message.id;
          const existing = groupedMessages.get(groupKey);

          if (existing) {
            existing.readCount += message.readCount;
            existing.recipientCount = contact.recipientIds.length;
            existing.isRead =
              existing.recipientCount > 0 &&
              existing.readCount >= existing.recipientCount;
          } else {
            groupedMessages.set(groupKey, { ...message });
          }
        }

        setMessages([...groupedMessages.values()]);
      } catch (error: unknown) {
        setMessagesError(getErrorMessage(error));
      } finally {
        setLoadingMessages(false);
      }
    },
    [adminId, isCustomerChat]
  );


  /* =======================================================
     INITIAL CONTACT LOADING
  ======================================================= */

  useEffect(() => {
    void loadContacts();
  }, [loadContacts]);


  /* =======================================================
     LOAD SELECTED CONVERSATION + REALTIME
  ======================================================= */

  useEffect(() => {
    if (!selectedContact) {
      setMessages([]);
      return;
    }

    const contact = selectedContact;

    void loadMessages(contact);

    const messageTable = isCustomerChat
      ? "customer_messages"
      : "user_messages";

    const receiptTable = isCustomerChat
      ? "customer_message_reads"
      : "user_message_reads";

    const channel = supabase
      .channel(
        `admin-chat-${audience}-broadcast`
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: messageTable,
        },
        () => {
          void loadMessages(contact);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: receiptTable,
        },
        () => {
          void loadMessages(contact);
        }
      )
      .subscribe((status, error) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setMessagesError(
            error?.message ?? `Live updates unavailable (${status}).`
          );
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [
    selectedContact,
    audience,
    isCustomerChat,
    loadMessages,
  ]);


  /* =======================================================
     AUTO SCROLL TO THE LATEST MESSAGE
  ======================================================= */

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);


  /* =======================================================
     SELECT ATTACHMENT
  ======================================================= */

  function handleFileSelection(file: File | undefined) {
    if (!file) return;

    const contentType = getAllowedAttachmentType(file);
    if (!contentType) {
      setAttachment(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setMessagesError("Choose a JPG, PNG, WebP, GIF, AVIF or PDF file.");
      return;
    }

    if (file.size === 0 || file.size > 12 * 1024 * 1024) {
      setAttachment(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setMessagesError("Attachments must be larger than 0 bytes and no more than 12 MB.");
      return;
    }

    setAttachment(file);
    setMessagesError("");
    setSuccessMessage("");
  }


  /* =======================================================
     SEND MESSAGE
  ======================================================= */

  async function handleSend(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();

    if (!selectedContact || !adminId || sending) return;

    const text = draft.trim();

    if (!text && !attachment) {
      setMessagesError("Write a message or attach an image or PDF.");
      return;
    }

    setSending(true);
    setMessagesError("");
    setSuccessMessage("");

    let uploadedPath: string | null = null;
    const attachmentBucket = isCustomerChat
      ? "customer_images"
      : "user_images";

    try {
      const recipientIds = await getBroadcastRecipientIds(audience);

      const groupContact: Contact = {
        ...selectedContact,
        recipientIds,
        email: `${recipientIds.length} recipients`,
      };
      setSelectedContact(groupContact);

      if (attachment) {
        const contentType = getAllowedAttachmentType(attachment);
        if (!contentType) {
          throw new Error("Choose a supported image or PDF attachment.");
        }

        if (contentType.startsWith("image/")) {
          const uploadedImage = await uploadImage(attachment, attachmentBucket);
          uploadedPath = uploadedImage.path;
        } else {
          const safeName = makeSafeFileName(attachment.name);
          uploadedPath =
            `${adminId}/${Date.now()}-${crypto.randomUUID()}-${safeName}`;

          const { error: uploadError } = await supabase.storage
            .from(attachmentBucket)
            .upload(uploadedPath, attachment, {
              cacheControl: "3600",
              upsert: false,
              contentType,
            });

          if (uploadError) throw uploadError;
        }
      }

      const messagePayload = {
        content: text,
        pdf_image: uploadedPath,
        created_at: new Date().toISOString(),
      };

      if (isCustomerChat) {
        const broadcast: CustomerMessageInsert = messagePayload;
        const { error } = await supabase
          .from("customer_messages")
          .insert(broadcast);

        if (error) throw error;
      } else {
        const broadcast: UserMessageInsert = messagePayload;
        const { error } = await supabase
          .from("user_messages")
          .insert(broadcast);

        if (error) throw error;
      }

      setDraft("");
      setAttachment(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setSuccessMessage(
        recipientIds.length > 0
          ? `Broadcast sent to ${recipientIds.length} ${
              isCustomerChat ? "customers" : "platform users"
            }.`
          : `Broadcast saved for the ${
              isCustomerChat ? "customer" : "user"
            } group. New members will see it when they sign in.`
      );

      await loadMessages(groupContact);
    } catch (error: unknown) {
      let cleanupErrorMessage = "";
      if (uploadedPath) {
        try {
          const { error: cleanupError } = await supabase.storage
            .from(attachmentBucket)
            .remove([uploadedPath]);
          if (cleanupError) throw cleanupError;
        } catch (cleanupError) {
          console.error("ServeNext message attachment cleanup failed.", cleanupError);
          cleanupErrorMessage = ` Attachment cleanup failed: ${getErrorMessage(cleanupError)}`;
        }
      }

      setMessagesError(`${getErrorMessage(error)}${cleanupErrorMessage}`);
    } finally {
      setSending(false);
    }
  }


  /* =======================================================
     ENTER TO SEND
  ======================================================= */

  function handleComposerKeyDown(
    event: KeyboardEvent<HTMLTextAreaElement>
  ) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      void handleSend();
    }
  }


  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <main className="flex h-[100dvh] w-full min-w-0 overflow-hidden bg-[#F4F6F5] text-slate-900 dark:bg-[#111815] dark:text-slate-100">

      {/* ================================================
          LEFT CONTACT PANEL
      ================================================ */}

      <aside
        className={`${
          mobileChatOpen ? "hidden" : "flex"
        } h-full w-full shrink-0 flex-col border-r border-[#E1E7E3] bg-white dark:border-[#2B3732] dark:bg-[#171F1B] md:flex md:w-[340px] lg:w-[380px]`}
      >

        {/* Contact header */}

        <div className="border-b border-[#E1E7E3] p-5 dark:border-[#2B3732]">

          <div className="flex items-center justify-between gap-3">

            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
                SERVENEXT ADMIN
              </p>

              <h1 className="mt-1 text-xl font-bold tracking-tight">
                {isCustomerChat
                  ? "Customer messages"
                  : "User messages"}
              </h1>

              <p className="mt-1 text-xs text-slate-500 dark:text-emerald-100/60">
                Broadcast group · {selectedContact?.recipientIds.length ?? 0} recipients
              </p>
            </div>

            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#EAF0ED] text-[#35604D] dark:bg-[#25312C] dark:text-[#A7F3D0]">
              {isCustomerChat ? (
                <Users size={21} />
              ) : (
                <MessageCircle size={21} />
              )}
            </div>

          </div>

          {/* Switch messaging sections */}

          <div className="mt-5 grid grid-cols-2 gap-2">

            <Link
            href={`/admin/customerMessage?id=${encodeURIComponent(adminId)}`}
              className={`rounded-xl px-3 py-2.5 text-center text-xs font-semibold transition ${
                isCustomerChat
                  ? "bg-[#26332D] text-white shadow-sm dark:bg-[#35423C]"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-[#202924] dark:text-slate-300 dark:hover:bg-[#2B3732]"
              }`}
            >
              Customers
            </Link>

            <Link
              href={`/admin/userMessages?id=${encodeURIComponent(adminId)}`}
              className={`rounded-xl px-3 py-2.5 text-center text-xs font-semibold transition ${
                !isCustomerChat
                  ? "bg-[#26332D] text-white shadow-sm dark:bg-[#35423C]"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-[#202924] dark:text-slate-300 dark:hover:bg-[#2B3732]"
              }`}
            >
              Platform users
            </Link>

          </div>

        </div>


        <div className="flex flex-1 items-start p-5">
          <div className="w-full rounded-2xl border border-[#E1E7E3] bg-[#F7F9F8] p-4 dark:border-[#2B3732] dark:bg-[#1D2722]">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#E6EEEA] text-[#35604D] dark:bg-[#293630] dark:text-[#A7F3D0]">
                {isCustomerChat ? <Users size={19} /> : <MessageCircle size={19} />}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">
                  {selectedContact?.name ?? (isCustomerChat ? "All customers" : "All users")}
                </p>
                <p className="text-xs text-slate-500 dark:text-emerald-100/60">
                  {loadingContacts
                    ? "Loading group..."
                    : `${selectedContact?.recipientIds.length ?? 0} recipients`}
                </p>
              </div>
            </div>
            <p className="mt-4 text-xs leading-5 text-slate-600 dark:text-emerald-100/70">
              One broadcast is delivered to everyone with the selected role. Recipients can read it but cannot reply.
            </p>
            {contactsError && (
              <div className="mt-4">
                <p className="text-xs text-rose-600 dark:text-rose-300" role="alert">
                  {contactsError}
                </p>
                <button
                  type="button"
                  onClick={() => void loadContacts()}
                  className="mt-3 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white"
                >
                  Try again
                </button>
              </div>
            )}
          </div>
        </div>

      </aside>


      {/* ================================================
          RIGHT CHAT PANEL
      ================================================ */}

      <section
        className={`${
          mobileChatOpen ? "flex" : "hidden"
        } min-w-0 flex-1 flex-col bg-[#F4F6F5] dark:bg-[#111815] md:flex`}
      >

        {selectedContact ? (
          <>

            {/* Chat header */}

            <header className="z-10 flex h-[76px] shrink-0 items-center justify-between gap-3 border-b border-[#E1E7E3] bg-white px-3 shadow-sm dark:border-[#2B3732] dark:bg-[#171F1B] sm:px-6">

              <div className="flex min-w-0 items-center gap-3">

                <button
                  type="button"
                  onClick={() => setMobileChatOpen(false)}
                  className="flex size-9 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#293630] md:hidden"
                  aria-label="Back to broadcast groups"
                >
                  <ArrowLeft size={20} />
                </button>

                <ContactAvatar
                  contact={selectedContact}
                  size="size-11"
                />

                <div className="min-w-0">

                  <h2 className="truncate text-sm font-bold sm:text-base">
                    {selectedContact.name}
                  </h2>

                  <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-emerald-100/60">
                    {selectedContact.email}
                  </p>

                </div>

              </div>

              <div className="flex shrink-0 items-center gap-2">

                <Link
                  aria-label="Back to admin page"
                  className="inline-flex h-9 items-center gap-2 rounded-full border border-[#DDE5E0] px-3 text-xs font-medium text-slate-600 transition hover:bg-[#F3F6F4] dark:border-[#35423C] dark:text-slate-300 dark:hover:bg-[#202924]"
                  href={`/admin?id=${encodeURIComponent(adminId)}`}
                >
                  <LayoutDashboard aria-hidden="true" size={16} />
                  <span className="hidden sm:inline">Admin page</span>
                </Link>

                <span className="hidden rounded-full border border-[#DDE5E0] bg-[#F3F6F4] px-3 py-1.5 text-[10px] font-semibold text-[#496455] dark:border-[#35423C] dark:bg-[#202924] dark:text-[#C1D0C8] sm:inline-flex">
                  Group broadcast
                </span>

                <button
                  type="button"
                  onClick={() => void loadContacts()}
                  aria-label="Refresh group recipients and messages"
                  className="flex size-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#293630]"
                >
                  <Loader2
                    size={17}
                    className={loadingMessages ? "animate-spin" : ""}
                  />
                </button>

              </div>

            </header>


            {/* Messages background */}

            <div className="relative min-h-0 flex-1 overflow-y-auto bg-[radial-gradient(#DCE3DF_0.7px,transparent_0.7px)] bg-[size:20px_20px] dark:bg-[radial-gradient(#293630_0.7px,transparent_0.7px)]">

              <div className="mx-auto flex min-h-full w-full max-w-5xl flex-col justify-end gap-3 px-3 py-6 sm:px-6">

                {/* Chat introduction */}

                <div className="mx-auto mb-3 max-w-sm rounded-2xl border border-[#E1E7E3] bg-white/95 px-4 py-3 text-center shadow-sm dark:border-[#2B3732] dark:bg-[#1B2520]/95">

                  <div className="mx-auto flex size-8 items-center justify-center rounded-full bg-[#E6EEEA] text-[#35604D] dark:bg-[#293630] dark:text-[#A7F3D0]">
                    <MessageCircle size={16} />
                  </div>

                  <p className="mt-2 text-xs font-semibold">
                    {selectedContact.name}
                  </p>

                  <p className="mt-1 text-[10px] leading-5 text-slate-500 dark:text-emerald-100/60">
                    Read-only broadcast · Delivered to all eligible group members.
                  </p>

                </div>


                {/* Message loading */}

                {loadingMessages && messages.length === 0 && (
                  <div className="flex flex-1 items-center justify-center py-16">
                    <Loader2
                      size={25}
                      className="animate-spin text-emerald-600"
                    />
                  </div>
                )}


                {/* Message error */}

                {messagesError && (
                  <div
                    role="alert"
                    className="mx-auto max-w-md rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-center text-xs text-rose-600 dark:border-rose-500/20 dark:bg-rose-950/30 dark:text-rose-300"
                  >
                    {messagesError}
                  </div>
                )}


                {/* Empty conversation */}

                {!loadingMessages &&
                  !messagesError &&
                  messages.length === 0 && (
                    <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">

                      <div className="flex size-14 items-center justify-center rounded-full bg-white text-[#547463] shadow-sm dark:bg-[#1B2520] dark:text-[#B7C7BE]">
                        <MessageCircle size={24} />
                      </div>

                      <h3 className="mt-4 text-sm font-semibold">
                        No broadcast messages yet
                      </h3>

                      <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500 dark:text-emerald-100/60">
                        Send a message or attach a file to reach {selectedContact.recipientIds.length} recipients.
                      </p>

                    </div>
                  )}


                {/* Actual messages */}

                {messages.map((message) => {
                  const outgoing = message.senderId === adminId;

                  return (
                    <div
                      key={message.id}
                      className={`flex w-full ${
                        outgoing ? "justify-end" : "justify-start"
                      }`}
                    >

                      <article
                        className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 shadow-sm sm:max-w-[75%] ${
                          outgoing
                            ? "rounded-br-sm bg-[#E6ECE8] text-slate-800 dark:bg-[#293630] dark:text-slate-100"
                            : "rounded-bl-sm border border-[#E1E7E3] bg-white text-slate-800 dark:border-[#2B3732] dark:bg-[#1B2520] dark:text-slate-100"
                        }`}
                      >

                        {/* Message text */}

                        {message.content && (
                          <p className="whitespace-pre-wrap break-words text-[13px] leading-6">
                            {message.content}
                          </p>
                        )}


                        {/* Image and PDF attachments */}

                        {message.pdfPath && (
                          message.attachmentKind === "image" ? (
                            message.pdfUrl ? (
                              <a
                                className="mt-2 block max-w-sm overflow-hidden rounded-xl border border-black/5 dark:border-white/10"
                                href={message.pdfUrl}
                                rel="noopener noreferrer"
                                target="_blank"
                              >
                                <img
                                  alt="Image attachment"
                                  className="max-h-80 w-auto max-w-full object-contain"
                                  loading="lazy"
                                  src={message.pdfUrl}
                                />
                              </a>
                            ) : (
                              <p className="mt-2 text-xs opacity-70">
                                Image attachment unavailable.
                              </p>
                            )
                          ) : (
                            <div className="mt-2 flex min-w-[190px] items-center gap-3 rounded-xl border border-black/5 bg-black/[0.04] p-3 dark:border-white/10 dark:bg-black/10">
                              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300">
                                <FileText size={20} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-semibold">
                                  {message.pdfPath.split(/[?#]/, 1)[0].split("/").pop()}
                                </p>
                                <p className="mt-1 text-[10px] opacity-60">
                                  {message.attachmentKind === "pdf" ? "PDF document" : "File attachment"}
                                </p>
                              </div>
                              {message.pdfUrl ? (
                                <a
                                  href={message.pdfUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="shrink-0 rounded-lg bg-emerald-600 px-3 py-2 text-[10px] font-semibold text-white transition hover:bg-emerald-700"
                                >
                                  Open
                                </a>
                              ) : (
                                <span className="text-[10px] opacity-60">
                                  Unavailable
                                </span>
                              )}
                            </div>
                          )
                        )}


                        {/* Timestamp + delivery status */}

                        <div className="mt-1.5 flex items-center justify-end gap-1.5">

                          <span className="text-[9px] opacity-60">
                            {formatTime(message.createdAt)}
                          </span>

                          {outgoing && (
                            message.isRead ? (
                              <CheckCheck
                                size={14}
                                className="text-emerald-700 dark:text-emerald-200"
                              />
                            ) : (
                              <Check
                                size={14}
                                className="opacity-60"
                              />
                            )
                          )}
                          {outgoing && message.recipientCount > 1 && (
                            <span
                              className="text-[9px] opacity-70"
                              title="Recipients who have read this group message"
                            >
                              {message.readCount}/{message.recipientCount} read
                            </span>
                          )}

                        </div>

                      </article>

                    </div>
                  );
                })}

                <div ref={messagesEndRef} />

              </div>

            </div>


            {/* Composer */}

            <footer className="shrink-0 bg-transparent px-4 py-4 sm:px-6 sm:py-5">

              <div className="mx-auto max-w-4xl rounded-3xl border border-[#E1E7E3] bg-white p-3 shadow-sm transition focus-within:border-[#AEBBB3] focus-within:ring-2 focus-within:ring-[#8FA597]/20 dark:border-[#2B3732] dark:bg-[#1B2520] dark:focus-within:border-[#53645A] sm:p-4">

                {/* Selected image or PDF */}

                {attachment && (
                  <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-[#E1E7E3] bg-[#F6F8F7] px-3 py-2 dark:border-[#2B3732] dark:bg-[#202924]">

                    <div className="flex min-w-0 items-center gap-2">

                      {getAttachmentKind(attachment.name) === "image" ? (
                        <ImageIcon
                          size={18}
                          className="shrink-0 text-emerald-600 dark:text-emerald-300"
                        />
                      ) : (
                        <FileText
                          size={18}
                          className="shrink-0 text-emerald-600 dark:text-emerald-300"
                        />
                      )}

                      <div className="min-w-0">

                        <p className="truncate text-xs font-semibold">
                          {attachment.name}
                        </p>

                        <p className="text-[10px] text-slate-500 dark:text-emerald-100/60">
                          {(attachment.size / 1024 / 1024).toFixed(2)} MB
                        </p>

                      </div>

                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setAttachment(null);

                        if (fileInputRef.current) {
                          fileInputRef.current.value = "";
                        }
                      }}
                      aria-label="Remove attachment"
                      className="flex size-8 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-white dark:hover:bg-[#293630]"
                    >
                      <X size={17} />
                    </button>

                  </div>
                )}


                {/* Composer form */}

                <form
                  onSubmit={(event) => void handleSend(event)}
                  className="flex items-end gap-2"
                >

                  {/* Image and PDF attachment picker */}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf,image/jpeg,image/png,image/webp,image/gif,image/avif,.jpg,.jpeg,.png,.webp,.gif,.avif"
                    className="hidden"
                    onChange={(event) =>
                      handleFileSelection(event.target.files?.[0])
                    }
                  />

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={sending}
                    aria-label="Attach image or PDF"
                    className="flex size-10 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-[#F0F3F1] hover:text-slate-800 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-[#293630] dark:hover:text-white sm:size-11"
                  >
                    <Paperclip size={21} />
                  </button>


                  {/* Text input */}

                  <div className="flex min-h-11 flex-1 items-end rounded-2xl px-2 py-1">

                    <textarea
                      aria-label="Broadcast message"
                      ref={draftInputRef}
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      onKeyDown={handleComposerKeyDown}
                      placeholder={`Broadcast to all ${isCustomerChat ? "customers" : "users"}...`}
                      rows={1}
                      maxLength={5000}
                      className="max-h-40 min-h-7 w-full resize-none overflow-y-auto bg-transparent py-1 text-[14px] leading-6 outline-none placeholder:text-slate-400 dark:text-slate-100"
                    />

                  </div>


                  {/* Send button */}

                  <button
                    type="submit"
                    disabled={
                      sending ||
                      (!draft.trim() && !attachment)
                    }
                    aria-label="Send message"
                    className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#176B4D] text-white transition hover:bg-[#125B41] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[#25815F] dark:hover:bg-[#2C926C] sm:size-11"
                  >
                    {sending ? (
                      <Loader2 size={19} className="animate-spin" />
                    ) : (
                      <Send size={19} />
                    )}
                  </button>

                </form>


                {successMessage && (
                  <p
                    role="status"
                    className="mt-3 text-center text-xs font-medium text-emerald-700 dark:text-emerald-300"
                  >
                    {successMessage}
                  </p>
                )}

              </div>

            </footer>

          </>
        ) : (

          /* No active conversation on desktop */

          <div className="hidden h-full flex-1 flex-col items-center justify-center px-6 text-center md:flex">

            <div className="flex size-20 items-center justify-center rounded-full bg-[#E6ECE8] text-[#547463] shadow-sm dark:bg-[#1B2520] dark:text-[#B7C7BE]">
              <MessageCircle size={34} />
            </div>

            <h2 className="mt-6 text-xl font-bold tracking-tight">
              ServeNext Messages
            </h2>

            <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-emerald-100/60">
              {loadingContacts
                ? "Opening the broadcast group..."
                : contactsError || "Opening the broadcast group..."}
            </p>

            <div className="mt-6 flex items-center gap-2 rounded-full border border-[#E1E7E3] bg-white px-4 py-2 text-xs font-medium text-[#496455] dark:border-[#2B3732] dark:bg-[#1B2520] dark:text-[#C1D0C8]">
              <CheckCheck size={15} />
              Role-based broadcast · recipients cannot reply
            </div>

          </div>

        )}

      </section>

    </main>
  );
}
