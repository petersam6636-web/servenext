export function getRoleDestination(role: string | null | undefined) {
  if (role === "admin") return "/admin";
  if (role === "user") return "/user";
  if (role === "customer") return "/home";
  return null;
}
