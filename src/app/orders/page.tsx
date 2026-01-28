
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Clock, Package, ShoppingBag, ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { formatBRL, formatDateTimeBR } from "@/lib/format";
import { getSupabaseBrowserClient } from "@/services/supabase";
import { ordersService, type OrderWithDetails } from "@/services/orders";
import { useAuth } from "@/contexts/AuthContext";
import type { OrderStatus } from "@/types/db";

function statusBadgeVariant(status: OrderStatus): "default" | "secondary" | "destructive" | "outline" {
  switch (status) {
    case "novo": return "default";
    case "preparando": return "secondary";
    case "pronto": return "default";
    case "entregue": return "outline";
    case "cancelado": return "destructive";
    default: return "secondary";
  }
}

export default function MyOrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<OrderWithDetails[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadOrders() {
      if (!user) return;
      
      try {
        setLoading(true);
        const supabase = getSupabaseBrowserClient();
        
        // Usamos query direta aqui pois o service getAll é focado no vendedor (sem filtro de user)
        // Poderíamos adaptar o service, mas por enquanto faremos aqui
        const { data, error } = await supabase
          .from("orders")
          .select(`
            *,
            delivery_type:delivery_types(id, name, label),
            payment_method:payment_methods(id, name)
          `)
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

        if (error) throw error;
        
        setOrders(data as OrderWithDetails[]);
      } catch (e) {
        console.error(e);
        toast.error("Erro ao carregar histórico");
      } finally {
        setLoading(false);
      }
    }

    loadOrders();
  }, [user]);

  if (!user && !loading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold mb-4">Acesse sua conta</h1>
        <p className="text-muted-foreground mb-6">
          Para ver seus pedidos, você precisa estar logado.
        </p>
        <Button asChild>
          <Link href="/login?redirect=/orders">Fazer Login</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <ShoppingBag className="h-6 w-6" />
          Meus Pedidos
        </h1>
        <Button asChild variant="outline" size="sm">
          <Link href="/">Novo Pedido</Link>
        </Button>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : orders.length === 0 ? (
        <Card className="border-dashed">
          <CardHeader className="text-center py-12">
            <div className="mx-auto bg-muted rounded-full p-4 w-fit mb-4">
              <Package className="h-8 w-8 text-muted-foreground" />
            </div>
            <CardTitle>Nenhum pedido encontrado</CardTitle>
            <CardDescription>
              Você ainda não fez nenhum pedido conosco.
            </CardDescription>
            <div className="mt-4">
               <Button asChild>
                  <Link href="/">Ver Cardápio</Link>
               </Button>
            </div>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-4">
          {orders.map((order) => (
            <Link key={order.id} href={`/orders/${order.id}`}>
              <Card className="hover:bg-muted/40 transition-colors cursor-pointer group">
                <CardContent className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-lg">
                        #{order.id.slice(0, 6)}
                      </span>
                      <Badge variant={statusBadgeVariant(order.status)}>
                        {order.status.toUpperCase()}
                      </Badge>
                    </div>
                    <div className="text-sm text-muted-foreground flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDateTimeBR(order.created_at)}
                      </span>
                      <span className="hidden sm:inline">•</span>
                      <span>
                        {order.delivery_type?.label || "Retirada"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 min-w-[120px]">
                    <span className="font-bold text-lg">
                      {formatBRL(order.total)}
                    </span>
                    <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
