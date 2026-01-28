import Link from "next/link";
import { Button } from "@/components/ui/button";

const links = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/products", label: "Produtos" },
  { href: "/seller/orders", label: "Pedidos (Cozinha)" },
  { href: "/admin/settings", label: "Configurações" },
];

export function AdminSidebar() {
  return (
    <aside className="hidden w-64 border-r bg-background md:block">
      <div className="p-4">
        <p className="text-sm font-semibold">Admin</p>
      </div>
      <nav className="grid gap-1 p-2">
        {links.map((l) => (
          <Button
            key={l.href}
            asChild
            variant="ghost"
            className="justify-start"
          >
            <Link href={l.href}>{l.label}</Link>
          </Button>
        ))}
      </nav>
    </aside>
  );
}
