import AdminDirectMessageWorkspace from "../WorkSpace";
import { requireAdminUser } from "@/lib/require-admin";

type UserMessagesPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function UserMessagesPage({
  searchParams,
}: UserMessagesPageProps) {
  const query = await searchParams;
  const requestedId = typeof query.id === "string" ? query.id : undefined;
  const user = await requireAdminUser(requestedId, "/admin/userMessages");

  return (
    <AdminDirectMessageWorkspace
      audience="user"
      adminId={user.id}
    />
  );
}
