import { RoleGuard } from "@/components/auth/RoleGuard";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { StaffHeader } from "@/components/layout/StaffHeader";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allow={["admin"]}>
      <div>
        <StaffHeader title="Admin" />
        <div className="min-h-[calc(100vh-3.5rem)] md:flex">
          <AdminSidebar />
          <main className="flex-1">{children}</main>
        </div>
      </div>
    </RoleGuard>
  );
}
