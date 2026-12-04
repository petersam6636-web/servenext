export function getRoleDestination(role: string | null | undefined) {
  const normalizedRole = role?.trim().toLowerCase();
  if (normalizedRole === "admin") return "/admin";
  if (normalizedRole === "user") {
    return "/user";
  }
  if (!normalizedRole || normalizedRole === "customer") return "/";
  return null;
}
