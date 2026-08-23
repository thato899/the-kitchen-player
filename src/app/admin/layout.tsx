import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/config";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (isSupabaseConfigured()) {
    const admin = await requireAdmin();

    if (!admin) {
      redirect("/login?next=/admin");
    }
  }

  return children;
}
