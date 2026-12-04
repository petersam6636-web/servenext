
export type UserRole = "customer" | "user" | "admin";

export interface Role {
  id: string;
  user_id: string;
  role: UserRole;
}

export interface Profile {
  id: string;
  user_id: string;
  full_name: string | null;
  email: string | null;
  profile_image: string | null;
}


// ============================================
// SERVENEXT DATABASE TYPES
// ============================================

export type PricingType = "fixed" | "variable" | "quotation";

// ============================================
// PROJECT
// ============================================

export interface Project {
  id: string;
  user_id: string;

  name: string;
  description: string | null;

  country: string;
  region: string | null;
  location: string | null;

  logo_url: string | null;
  phone: string | null;
  email: string | null;

  is_active: boolean;
  is_verified: boolean;

  created_at: string;
  updated_at: string;
}

// ============================================
// SERVICE
// ============================================

export interface Service {
  id: string;
  project_id: string;

  name: string;
  description: string | null;

  pricing_type: PricingType;
  base_price: number | null;
  currency_code: string;

  is_active: boolean;

  created_at: string;
  updated_at: string;
}

// ============================================
// SERVICE OPTION
// ============================================

export interface ServiceOption {
  id: string;
  service_id: string;

  name: string;
  description: string | null;

  price: number | null;

  is_active: boolean;

  created_at: string;
  updated_at: string;
}

// ============================================
// RELATIONSHIPS
// ============================================

// One Project has many Services.
export interface ProjectWithRelations extends Project {
  services: ServiceWithOptions[];
}

// One Service has many Service Options.
export interface ServiceWithOptions extends Service {
  service_options: ServiceOption[];
}

// Service with its parent project.
export interface ServiceWithProject extends Service {
  project: Project;
}

// Service Option with its parent service.
export interface ServiceOptionWithService extends ServiceOption {
  service: Service;
}

// ============================================
// INSERT TYPES
// ============================================

export type ProjectInsert = Omit<
  Project,
  "id" | "created_at" | "updated_at"
>;

export type ServiceInsert = Omit<
  Service,
  "id" | "created_at" | "updated_at"
>;

export type ServiceOptionInsert = Omit<
  ServiceOption,
  "id" | "created_at" | "updated_at"
>;

// ============================================
// UPDATE TYPES
// ============================================

export type ProjectUpdate = Partial<ProjectInsert>;

export type ServiceUpdate = Partial<ServiceInsert>;

export type ServiceOptionUpdate = Partial<ServiceOptionInsert>;


// ============================================
// SERVENEXT: CUSTOMER
// ============================================

export interface Customer {
  id: string;
  project_id: string;
  user_id: string | null;
  service_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  is_served: boolean;
  created_at: string;
  updated_at: string;
}

// ============================================
// CUSTOMER WITH RELATIONS
// ============================================

export interface CustomerWithRelations extends Customer {
  project: Project;
  service: Service;
}

// ============================================
// CUSTOMER INSERT
// ============================================

export interface CustomerInsert {
  project_id: string;
  user_id?: string | null;
  service_id: string;

  name: string;
  email?: string | null;
  phone?: string | null;
}

// ============================================
// CUSTOMER UPDATE
// ============================================

export type CustomerUpdate = Partial<CustomerInsert>;

// ============================================
// PROJECT WITH CUSTOMERS
// ============================================

export interface ProjectWithCustomers extends Project {
  customers: Customer[];
}

// ============================================
// SERVICE WITH CUSTOMERS
// ============================================

export interface ServiceWithCustomers extends Service {
  customers: Customer[];
}


// ============================================
// SERVENEXT: CONVERSATION
// ============================================

export interface Conversation {
  id: string;
  project_id: string;
  customer_id: string;
  created_at: string;
  updated_at: string;
}

// ============================================
// CONVERSATION MEMBER
// ============================================

export type ConversationMemberRole =
  | "customer"
  | "business_owner"
  | "staff"
  | "admin";

export interface ConversationMember {
  id: string;
  conversation_id: string;
  user_id: string;
  membership_role: ConversationMemberRole;
  joined_at: string;
}

// ============================================
// MESSAGE
// ============================================

export type MessageType = "text" | "image" | "file";

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;

  service_id: string | null;
  service_option_id: string | null;

  content: string | null;
  message_type: MessageType;
  attachment_path: string | null;

  created_at: string;
}

// ============================================
// MESSAGE READ
// ============================================

export interface MessageRead {
  id: string;
  message_id: string;
  user_id: string;
  read_at: string;
}

// ============================================
// RELATIONSHIPS
// ============================================

// Conversation with its members and messages.
export interface ConversationWithRelations extends Conversation {
  conversation_members: ConversationMember[];
  messages: Message[];
  customer?: Customer;
  project?: Project;
}

// Message with its sender and service.
export interface MessageWithRelations extends Message {
  service?: Service | null;
  service_option?: ServiceOption | null;
  message_reads?: MessageRead[];
}

// Conversation member with user relationship.
export interface ConversationMemberWithUser extends ConversationMember {
  user?: {
    id: string;
    email: string;
  };
}

// ============================================
// INSERT TYPES
// ============================================

export type ConversationInsert = Omit<
  Conversation,
  "id" | "created_at" | "updated_at"
>;

export type ConversationMemberInsert = Omit<
  ConversationMember,
  "id" | "joined_at"
>;

export type MessageInsert = Omit<
  Message,
  "id" | "created_at"
>;

export type MessageReadInsert = Omit<
  MessageRead,
  "id" | "read_at"
>;

// ============================================
// UPDATE TYPES
// ============================================

export type ConversationUpdate = Partial<
  Pick<Conversation, "updated_at">
>;


/* ==========================================
   CUSTOMER ANNOUNCEMENTS
========================================== */

export interface CustomerMessage {
  id: string;
  customer_id: string;
  sender_id: string;
  content: string;
  pdf_image: string | null;
  created_at: string;
}

export interface CustomerMessageInsert {
  id?: string;
  customer_id: string;
  sender_id: string;
  content: string;
  pdf_image?: string | null;
  created_at?: string;
}

export type CustomerMessageUpdate = Partial<
  CustomerMessageInsert
>;


/* ==========================================
   CUSTOMER MESSAGE READ RECEIPTS
========================================== */

export interface CustomerMessageRead {
  id: string;
  message_id: string;
  customer_id: string;
  is_read: boolean;
  read_at: string | null;
}

export interface CustomerMessageReadInsert {
  id?: string;
  message_id: string;
  customer_id: string;
  is_read?: boolean;
  read_at?: string | null;
}

export type CustomerMessageReadUpdate = Partial<
  Pick<CustomerMessageRead, "is_read" | "read_at">
>;


/* ==========================================
   CUSTOMER RELATIONSHIP
========================================== */

// Minimal customer information for announcement joins.
// Assumes customers has id and user_id columns.

export interface CustomerRecipient {
  id: string;
  user_id: string;
}

export interface CustomerMessageReadWithCustomer
  extends CustomerMessageRead {
  customer: CustomerRecipient | null;
}

export interface CustomerMessageWithReads
  extends CustomerMessage {
  customer_message_reads: CustomerMessageReadWithCustomer[];
}


/* ==========================================
   PLATFORM USER ANNOUNCEMENTS
========================================== */

export interface UserMessage {
  id: string;
  user_id: string;
  sender_id: string;
  content: string;
  pdf_image: string | null;
  created_at: string;
}

export interface UserMessageInsert {
  id?: string;
  user_id: string;
  sender_id: string;
  content: string;
  pdf_image?: string | null;
  created_at?: string;
}

export type UserMessageUpdate = Partial<
  UserMessageInsert
>;


/* ==========================================
   PLATFORM USER MESSAGE READ RECEIPTS
========================================== */

export interface UserMessageRead {
  id: string;
  message_id: string;
  user_id: string;
  is_read: boolean;
  read_at: string | null;
}

export interface UserMessageReadInsert {
  id?: string;
  message_id: string;
  user_id: string;
  is_read?: boolean;
  read_at?: string | null;
}

export type UserMessageReadUpdate = Partial<
  Pick<UserMessageRead, "is_read" | "read_at">
>;


/* ==========================================
   PLATFORM USER RELATIONSHIPS
========================================== */

export interface UserMessageWithReads
  extends UserMessage {
  user_message_reads: UserMessageRead[];
}


/* ==========================================
   USEFUL ANNOUNCEMENT TYPES
========================================== */

// Announcement with the current user's read status

export type CustomerAnnouncementWithStatus =
  CustomerMessage & {
    customer_message_reads: CustomerMessageRead[];
  };

export type UserAnnouncementWithStatus =
  UserMessage & {
    user_message_reads: UserMessageRead[];
  };
