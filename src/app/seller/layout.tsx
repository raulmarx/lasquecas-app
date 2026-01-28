import { RoleGuard } from "@/components/auth/RoleGuard";
import { StaffHeader } from "@/components/layout/StaffHeader";

export default function SellerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allow={["vendedor", "admin"]}>
      <div>
        <StaffHeader title="Vendedor" />
        <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
      </div>
    </RoleGuard>
  );
}
