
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
