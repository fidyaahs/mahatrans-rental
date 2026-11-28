import { getAdminSession } from "@/lib/auth";
import AdminDashboard from "@/components/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();
  const initialAdmin = session
    ? {
        id: session.adminId,
        username: session.username,
        name: session.name,
      }
    : null;

  return <AdminDashboard initialAdmin={initialAdmin} />;
}
