import Link from "next/link";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function SellerPage() {
  return (
    <RoleGuard allow={["vendedor", "admin"]}>
      <div className="mx-auto max-w-5xl px-4 py-10">
        <Card>
          <CardHeader>
            <CardTitle>Vendedor</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Acompanhe e atualize pedidos em tempo real.
            </p>
            <Button asChild>
              <Link href="/seller/orders">Ver pedidos</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </RoleGuard>
  );
}
