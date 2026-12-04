export function getRoleDestination(role: string | null | undefined) {
  const normalizedRole = role?.trim().toLowerCase();
  if (normalizedRole === "admin") return "/admin";
  if (normalizedRole === "user" || normalizedRole === "customer") {
    return "/user";
  }
  return null;
}
