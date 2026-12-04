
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
