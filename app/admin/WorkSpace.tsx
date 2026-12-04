
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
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
  Loader2,
  MessageCircle,
  Paperclip,
  Search,
  Send,
  UserRound,
  Users,
  X,
} from "lucide-react";

import Link from "next/link";

import { supabase } from "@/lib/supabase-client";


/* =========================================================
   TYPES
========================================================= */

type Audience = "customer" | "user";

type DatabaseRow = Record<string, unknown>;

interface Contact {
  id: string;
  userId: string;
  name: string;
  email: string;
  avatar: string | null;
  role: string;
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

function getName(
  row: DatabaseRow | undefined
): string {
  if (!row) return "Unknown user";

  const fullName = readString(
    row,
    "full_name",
    "display_name",
    "name"
  );

  if (fullName) return fullName;

  const firstName = readString(row, "first_name");
  const lastName = readString(row, "last_name");

  const combined = [firstName, lastName]
    .filter(Boolean)
    .join(" ");

  return combined || readString(row, "email") || "Unknown user";
}

function formatRole(role: string): string {
  return role
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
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
      className={`${size} flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-emerald-200/40 bg-gradient-to-br from-emerald-500 to-emerald-900 font-bold text-white shadow-sm`}
    >
      {contact.avatar && !imageError ? (
        <img
          src={contact.avatar}
          alt={`${contact.name} profile`}
          className="h-full w-full object-cover"
          onError={() => setImageError(true)}
        />
      ) : (
        <span>
          {contact.name.charAt(0).toUpperCase()}
        </span>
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

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selectedContact, setSelectedContact] =
    useState<Contact | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [search, setSearch] = useState("");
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


  /* =======================================================
     LOAD PROFILES

     Profiles are fetched separately to avoid assuming
     a PostgREST foreign-key relationship.
  ======================================================= */

  const loadProfiles = useCallback(
    async (userIds: string[]): Promise<Map<string, DatabaseRow>> => {
      const resultMap = new Map<string, DatabaseRow>();

      const uniqueIds = [...new Set(userIds)];

      if (uniqueIds.length === 0) return resultMap;

      const { data, error } = await supabase
        .from("profiles")
        .select("user_id,full_name,email,profile_image")
        .in("user_id", uniqueIds);
      if (error) throw error;

      const profileRows = (data ?? []) as unknown as DatabaseRow[];

      for (const profile of profileRows) {
        const id = readString(profile, "id", "user_id");

        if (id) resultMap.set(id, profile);
      }

      return resultMap;
    },
    []
  );


  /* =======================================================
     LOAD CONTACTS

     Customers:
     public.customers

     Other platform accounts:
     public.roles

     Administrators are excluded from the recipient list.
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

      const [adminRoleResult, contactsResult] = await Promise.all([
        supabase
          .from("roles")
          .select("user_id")
          .eq("user_id", currentAdminId)
          .eq("role", "admin")
          .limit(1)
          .maybeSingle(),
        isCustomerChat
          ? supabase
              .from("customers")
              .select("id,user_id,name,email")
              .not("user_id", "is", null)
          : supabase.from("roles").select("user_id,role"),
      ]);

      if (adminRoleResult.error) throw adminRoleResult.error;
      if (!adminRoleResult.data) {
        throw new Error(
          "Only authorised ServeNext administrators can access this messaging centre."
        );
      }

      if (contactsResult.error) throw contactsResult.error;

      let loadedContacts: Contact[] = [];

      /* -----------------------------------------------
         CUSTOMER CONTACTS
      ----------------------------------------------- */

      if (isCustomerChat) {
        const customerRows = (contactsResult.data ?? []) as unknown as DatabaseRow[];

        const linkedCustomers = customerRows.filter(
          (row) =>
            readString(row, "id") &&
            readString(row, "user_id")
        );

        const profiles = await loadProfiles(
          linkedCustomers.map((row) =>
            readString(row, "user_id")
          )
        );

        loadedContacts = linkedCustomers.map((customer) => {
          const userId = readString(customer, "user_id");

          const profile = profiles.get(userId);

          const avatar = readString(
            profile,
            "profile_image",
          );

          return {
            id: readString(customer, "id"),
            userId,
            name:
              getName(profile) !== "Unknown user"
                ? getName(profile)
                : getName(customer),
            email:
              readString(profile, "email") ||
              readString(customer, "email"),
            avatar: avatar || null,
            role: "customer",
          };
        });
      }

      /* -----------------------------------------------
         PLATFORM USERS

         Include every account role except:
         - admin
         - customer

         If an account has an admin role, exclude it
         even when it has another role as well.
      ----------------------------------------------- */

      else {
        const roleRows = (contactsResult.data ?? []) as unknown as DatabaseRow[];
        const adminIds = new Set(
          roleRows
            .filter(
              (row) =>
                readString(row, "role").toLowerCase() === "admin"
            )
            .map((row) => readString(row, "user_id"))
            .filter(Boolean)
        );

        const roleMap = new Map<string, string[]>();

        for (const row of roleRows) {
          const userId = readString(row, "user_id");
          const role = readString(row, "role").toLowerCase();

          if (!userId || !role) continue;

          if (role === "admin" || role === "customer") {
            continue;
          }

          if (adminIds.has(userId)) continue;

          const previous = roleMap.get(userId) ?? [];

          previous.push(role);

          roleMap.set(userId, previous);
        }

        const userIds = [...roleMap.keys()];

        const profiles = await loadProfiles(userIds);

        loadedContacts = userIds.map((userId) => {
          const profile = profiles.get(userId);

          const userRoles = roleMap.get(userId) ?? [];

          return {
            id: userId,
            userId,
            name: getName(profile),
            email: readString(profile, "email"),
            avatar:
              readString(profile, "profile_image") || null,
            role: userRoles.join(", "),
          };
        });
      }

      loadedContacts.sort((a, b) =>
        a.name.localeCompare(b.name)
      );

      setContacts(loadedContacts);

      // Keep the current conversation selected after refreshing.
      setSelectedContact((previous) => {
        if (!previous) return null;

        return (
          loadedContacts.find((contact) => contact.id === previous.id) ??
          null
        );
      });
    } catch (error: unknown) {
      setContactsError(getErrorMessage(error));
    } finally {
      setLoadingContacts(false);
    }
  }, [authorizedAdminId, isCustomerChat, loadProfiles]);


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

        if (isCustomerChat) {
          const [messagesResult, receiptsResult] = await Promise.all([
            supabase
              .from("customer_messages")
              .select("id,content,sender_id,created_at,pdf_image")
              .eq("customer_id", contact.id)
              .order("created_at", { ascending: true }),
            supabase
              .from("customer_message_reads")
              .select("message_id,is_read,read_at")
              .eq("customer_id", contact.id),
          ]);

          if (messagesResult.error) throw messagesResult.error;
          if (receiptsResult.error) throw receiptsResult.error;

          messageRows = (messagesResult.data ?? []) as unknown as DatabaseRow[];
          receiptRows = (receiptsResult.data ?? []) as unknown as DatabaseRow[];
        } else {
          const [messagesResult, receiptsResult] = await Promise.all([
            supabase
              .from("user_messages")
              .select("id,content,sender_id,created_at,pdf_image")
              .eq("user_id", contact.userId)
              .order("created_at", { ascending: true }),
            supabase
              .from("user_message_reads")
              .select("message_id,is_read,read_at")
              .eq("user_id", contact.userId),
          ]);

          if (messagesResult.error) throw messagesResult.error;
          if (receiptsResult.error) throw receiptsResult.error;

          messageRows = (messagesResult.data ?? []) as unknown as DatabaseRow[];
          receiptRows = (receiptsResult.data ?? []) as unknown as DatabaseRow[];
        }

        const receiptMap = new Map<string, boolean>();

        for (const receipt of receiptRows) {
          receiptMap.set(
            readString(receipt, "message_id"),
            receipt.is_read === true
          );
        }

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
                pdfUrl = signedFile?.signedUrl ?? null;
              }
            }

            const id = readString(row, "id");

            return {
              id,
              content: readString(row, "content"),
              senderId: readString(row, "sender_id"),
              createdAt: readString(row, "created_at"),
              pdfPath: path || null,
              pdfUrl,
              attachmentKind: path ? getAttachmentKind(path) : null,
              isRead: receiptMap.has(id)
                ? receiptMap.get(id) ?? null
                : null,
            };
          })
        );

        setMessages(formattedMessages);
      } catch (error: unknown) {
        setMessagesError(getErrorMessage(error));
      } finally {
        setLoadingMessages(false);
      }
    },
    [isCustomerChat]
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

    const participantColumn = isCustomerChat
      ? "customer_id"
      : "user_id";

    const participantId = isCustomerChat
      ? contact.id
      : contact.userId;

    const channel = supabase
      .channel(
        `admin-chat-${audience}-${participantId}`
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: messageTable,
          filter: `${participantColumn}=eq.${participantId}`,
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
          filter: `${participantColumn}=eq.${participantId}`,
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
     SEARCH CONTACTS
  ======================================================= */

  const filteredContacts = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return contacts;

    return contacts.filter((contact) =>
      [
        contact.name,
        contact.email,
        contact.role,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [contacts, search]);


  /* =======================================================
     SELECT CONTACT
  ======================================================= */

  function openConversation(contact: Contact) {
    setSelectedContact(contact);
    setMobileChatOpen(true);
    setMessagesError("");
    setSuccessMessage("");
  }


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
      if (attachment) {
        const contentType = getAllowedAttachmentType(attachment);
        if (!contentType) {
          throw new Error("Choose a supported image or PDF attachment.");
        }

        const safeName = makeSafeFileName(attachment.name);

        uploadedPath =
          `admin-messages/${audience}/${selectedContact.id}/${Date.now()}-${crypto.randomUUID()}-${safeName}`;

        const { error: uploadError } = await supabase.storage
          .from(attachmentBucket)
          .upload(uploadedPath, attachment, {
            cacheControl: "3600",
            upsert: false,
            contentType,
          });

        if (uploadError) throw uploadError;
      }

      const messagePayload = {
        content: text,
        pdf_image: uploadedPath,
        sender_id: adminId,
      };

      // Save the message under the selected recipient only.
      if (isCustomerChat) {
        const { error } = await supabase
          .from("customer_messages")
          .insert({
            ...messagePayload,
            customer_id: selectedContact.id,
          });

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("user_messages")
          .insert({
            ...messagePayload,
            user_id: selectedContact.userId,
          });

        if (error) throw error;
      }

      setDraft("");
      setAttachment(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setSuccessMessage("Message sent successfully.");

      await loadMessages(selectedContact);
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
    <main className="flex h-[100dvh] w-full min-w-0 overflow-hidden bg-[#F8FAFC] text-slate-900 dark:bg-[#071C17] dark:text-slate-100">

      {/* ================================================
          LEFT CONTACT PANEL
      ================================================ */}

      <aside
        className={`${
          mobileChatOpen ? "hidden" : "flex"
        } h-full w-full shrink-0 flex-col border-r border-emerald-100 bg-white dark:border-[#245447] dark:bg-[#102820] md:flex md:w-[340px] lg:w-[380px]`}
      >

        {/* Contact header */}

        <div className="border-b border-slate-100 p-5 dark:border-[#245447]">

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
                {contacts.length} available conversations
              </p>
            </div>

            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-[#064E3B] dark:text-emerald-300">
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
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-emerald-50 dark:bg-[#071C17] dark:text-slate-300"
              }`}
            >
              Customers
            </Link>

            <Link
              href={`/admin/userMessages?id=${encodeURIComponent(adminId)}`}
              className={`rounded-xl px-3 py-2.5 text-center text-xs font-semibold transition ${
                !isCustomerChat
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-emerald-50 dark:bg-[#071C17] dark:text-slate-300"
              }`}
            >
              Platform users
            </Link>

          </div>

          {/* Search */}

          <div className="mt-4 flex h-11 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 transition focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/10 dark:border-[#245447] dark:bg-[#071C17]">

            <Search
              size={17}
              className="shrink-0 text-slate-400"
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={
                isCustomerChat
                  ? "Search customers..."
                  : "Search platform users..."
              }
              className="h-full w-full bg-transparent text-sm outline-none placeholder:text-slate-400 dark:text-white"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                <X size={16} className="text-slate-400" />
              </button>
            )}

          </div>

        </div>


        {/* Contacts */}

        <div className="min-h-0 flex-1 overflow-y-auto">

          {loadingContacts ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 7 }).map((_, index) => (
                <div
                  key={index}
                  className="flex animate-pulse items-center gap-3"
                >
                  <div className="size-12 rounded-full bg-slate-200 dark:bg-[#245447]" />

                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-32 rounded bg-slate-200 dark:bg-[#245447]" />
                    <div className="h-2.5 w-20 rounded bg-slate-100 dark:bg-[#245447]/60" />
                  </div>
                </div>
              ))}
            </div>
          ) : contactsError ? (
            <div className="p-6 text-center">
              <p className="text-sm font-semibold text-rose-500">
                Unable to load contacts
              </p>

              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                {contactsError}
              </p>

              <button
                type="button"
                onClick={() => void loadContacts()}
                className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Try again
              </button>
            </div>
          ) : filteredContacts.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">

              <div className="flex size-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-[#064E3B] dark:text-emerald-300">
                <Users size={26} />
              </div>

              <h3 className="mt-4 text-sm font-semibold">
                No contacts found
              </h3>

              <p className="mt-1 text-xs text-slate-500 dark:text-emerald-100/60">
                {search
                  ? "Try another search term."
                  : "There are currently no available recipients."}
              </p>

            </div>
          ) : (
            filteredContacts.map((contact) => {
              const active = selectedContact?.id === contact.id;

              return (
                <button
                  type="button"
                  key={contact.id}
                  onClick={() => openConversation(contact)}
                  className={`flex w-full items-center gap-3 border-b border-slate-100 px-4 py-4 text-left transition dark:border-[#245447]/70 ${
                    active
                      ? "bg-emerald-50 dark:bg-[#064E3B]/60"
                      : "hover:bg-slate-50 dark:hover:bg-[#064E3B]/30"
                  }`}
                >

                  <ContactAvatar contact={contact} />

                  <div className="min-w-0 flex-1">

                    <div className="flex items-center justify-between gap-2">

                      <p className="truncate text-sm font-semibold">
                        {contact.name}
                      </p>

                      {active && (
                        <span className="size-2 shrink-0 rounded-full bg-emerald-500" />
                      )}

                    </div>

                    <p className="mt-1 truncate text-xs text-slate-500 dark:text-emerald-100/60">
                      {contact.email || formatRole(contact.role)}
                    </p>

                    <p className="mt-1 truncate text-[10px] font-medium uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      {formatRole(contact.role)}
                    </p>

                  </div>

                </button>
              );
            })
          )}

        </div>

      </aside>


      {/* ================================================
          RIGHT CHAT PANEL
      ================================================ */}

      <section
        className={`${
          mobileChatOpen ? "flex" : "hidden"
        } min-w-0 flex-1 flex-col bg-[#F0F5F1] dark:bg-[#071C17] md:flex`}
      >

        {selectedContact ? (
          <>

            {/* Chat header */}

            <header className="z-10 flex h-[76px] shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-3 shadow-sm dark:border-[#245447] dark:bg-[#102820] sm:px-6">

              <div className="flex min-w-0 items-center gap-3">

                <button
                  type="button"
                  onClick={() => setMobileChatOpen(false)}
                  className="flex size-9 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#245447] md:hidden"
                  aria-label="Back to contacts"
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
                    {isCustomerChat
                      ? "ServeNext customer"
                      : formatRole(selectedContact.role)}
                  </p>

                </div>

              </div>

              <div className="flex shrink-0 items-center gap-2">

                <span className="hidden rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[10px] font-semibold text-emerald-700 dark:border-emerald-500/20 dark:bg-[#064E3B] dark:text-emerald-300 sm:inline-flex">
                  Private conversation
                </span>

                <button
                  type="button"
                  onClick={() => void loadMessages(selectedContact)}
                  aria-label="Refresh conversation"
                  className="flex size-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#245447]"
                >
                  <Loader2
                    size={17}
                    className={loadingMessages ? "animate-spin" : ""}
                  />
                </button>

              </div>

            </header>


            {/* Messages background */}

            <div className="relative min-h-0 flex-1 overflow-y-auto bg-[radial-gradient(#d6e7da_0.7px,transparent_0.7px)] bg-[size:20px_20px] dark:bg-[radial-gradient(#245447_0.7px,transparent_0.7px)]">

              <div className="mx-auto flex min-h-full w-full max-w-5xl flex-col justify-end gap-3 px-3 py-6 sm:px-6">

                {/* Chat introduction */}

                <div className="mx-auto mb-3 max-w-sm rounded-2xl border border-emerald-100 bg-white/90 px-4 py-3 text-center shadow-sm dark:border-[#245447] dark:bg-[#102820]/95">

                  <div className="mx-auto flex size-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-[#064E3B] dark:text-emerald-300">
                    <MessageCircle size={16} />
                  </div>

                  <p className="mt-2 text-xs font-semibold">
                    {selectedContact.name}
                  </p>

                  <p className="mt-1 text-[10px] leading-5 text-slate-500 dark:text-emerald-100/60">
                    This is a private ServeNext conversation.
                    Messages sent here belong only to this conversation.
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

                      <div className="flex size-14 items-center justify-center rounded-full bg-white text-emerald-600 shadow-sm dark:bg-[#102820] dark:text-emerald-300">
                        <MessageCircle size={24} />
                      </div>

                      <h3 className="mt-4 text-sm font-semibold">
                        Start a conversation
                      </h3>

                      <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500 dark:text-emerald-100/60">
                        Send a message or attach a PDF document to communicate with {selectedContact.name}.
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
                            ? "rounded-br-sm bg-[#D9FDD3] text-slate-800 dark:bg-[#075E54] dark:text-white"
                            : "rounded-bl-sm border border-slate-100 bg-white text-slate-800 dark:border-[#245447] dark:bg-[#173D32] dark:text-slate-100"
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

                        </div>

                      </article>

                    </div>
                  );
                })}

                <div ref={messagesEndRef} />

              </div>

            </div>


            {/* Composer */}

            <footer className="shrink-0 border-t border-slate-200 bg-white px-3 py-3 dark:border-[#245447] dark:bg-[#102820] sm:px-6 sm:py-4">

              <div className="mx-auto max-w-5xl">

                {/* Selected image or PDF */}

                {attachment && (
                  <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 dark:border-emerald-500/20 dark:bg-[#064E3B]/40">

                    <div className="flex min-w-0 items-center gap-2">

                      {attachment.type.startsWith("image/") ? (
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
                      className="flex size-8 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-white dark:hover:bg-[#102820]"
                    >
                      <X size={17} />
                    </button>

                  </div>
                )}


                {/* Composer form */}

                <form
                  onSubmit={(event) => void handleSend(event)}
                  className="flex items-end gap-2 sm:gap-3"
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
                    className="flex size-11 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-emerald-50 hover:text-emerald-600 disabled:opacity-50 dark:text-emerald-100/70 dark:hover:bg-[#064E3B] dark:hover:text-white sm:size-12"
                  >
                    <Paperclip size={21} />
                  </button>


                  {/* Text input */}

                  <div className="flex min-h-11 flex-1 items-center rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 transition focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/10 dark:border-[#245447] dark:bg-[#071C17]">

                    <textarea
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      onKeyDown={handleComposerKeyDown}
                      placeholder="Type a message..."
                      rows={1}
                      maxLength={5000}
                      className="max-h-32 min-h-6 w-full resize-y bg-transparent py-1 text-[13px] leading-6 outline-none placeholder:text-slate-400 dark:text-white"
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
                    className="flex size-11 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40 sm:size-12"
                  >
                    {sending ? (
                      <Loader2 size={19} className="animate-spin" />
                    ) : (
                      <Send size={19} />
                    )}
                  </button>

                </form>


                <div className="mt-2 flex items-center justify-between gap-3">

                  <p className="text-[10px] text-slate-400 dark:text-emerald-100/50">
                    Enter to send · Shift + Enter for a new line
                  </p>

                  <p className="text-[10px] text-slate-400 dark:text-emerald-100/50">
                    Images or PDFs up to 12 MB
                  </p>

                </div>

                {successMessage && (
                  <p
                    role="status"
                    className="mt-2 text-center text-xs font-medium text-emerald-600 dark:text-emerald-300"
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

            <div className="flex size-20 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 shadow-sm dark:bg-[#102820] dark:text-emerald-300">
              <MessageCircle size={34} />
            </div>

            <h2 className="mt-6 text-xl font-bold tracking-tight">
              ServeNext Messages
            </h2>

            <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-emerald-100/60">
              Select a {isCustomerChat ? "customer" : "platform user"} from the left to open a private conversation.
            </p>

            <div className="mt-6 flex items-center gap-2 rounded-full border border-emerald-100 bg-white px-4 py-2 text-xs font-medium text-emerald-700 dark:border-[#245447] dark:bg-[#102820] dark:text-emerald-300">
              <CheckCheck size={15} />
              Individual conversations
            </div>

          </div>

        )}

      </section>

    </main>
  );
}
