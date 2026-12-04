import AdminDirectMessageWorkspace from "../WorkSpace";
import { requireAdminUser } from "@/lib/require-admin";

type CustomerMessagePageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function CustomerMessagePage({
  searchParams,
}: CustomerMessagePageProps) {
  const query = await searchParams;
  const requestedId = typeof query.id === "string" ? query.id : undefined;
  const user = await requireAdminUser(requestedId, "/admin/customerMessage");

  return (
    <AdminDirectMessageWorkspace
      audience="customer"
      adminId={user.id}
    />
  );
}
