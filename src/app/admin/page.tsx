
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Package, ShoppingCart, TrendingUp, Users } from "lucide-react";
import { toast } from "sonner";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBRL } from "@/lib/format";
import { getSupabaseBrowserClient } from "@/services/supabase";

export default function AdminDashboardPage() {
  const [metrics, setMetrics] = useState({
    todayOrders: 0,
    todaySales: 0,
    activeProducts: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadMetrics() {
      try {
        const supabase = getSupabaseBrowserClient();
        const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD

        // 1. Pedidos de hoje
        const { data: orders, error: ordersError } = await supabase
          .from("orders")
          .select("total")
          .gte("created_at", `${today}T00:00:00`)
          .neq("status", "cancelado");

        if (ordersError) throw ordersError;

        const totalOrders = orders.length;
        const totalSales = orders.reduce((acc, o) => acc + (Number(o.total) || 0), 0);

        // 2. Produtos Ativos
        const { count, error: productsError } = await supabase
          .from("products")
          .select("*", { count: "exact", head: true })
          .eq("active", true);

        if (productsError) throw productsError;

        setMetrics({
          todayOrders: totalOrders,
          todaySales: totalSales,
          activeProducts: count || 0,
        });
      } catch (e) {
        console.error(e);
        toast.error("Erro ao carregar métricas");
      } finally {
        setLoading(false);
      }
    }

    void loadMetrics();
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Visão geral das vendas de hoje.
        </p>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Vendas Hoje
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatBRL(metrics.todaySales)}
              </div>
              <p className="text-xs text-muted-foreground">
                Total acumulado hoje
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Pedidos Hoje
              </CardTitle>
              <ShoppingCart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics.todayOrders}</div>
              <p className="text-xs text-muted-foreground">
                Pedidos realizados
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Produtos Ativos
              </CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics.activeProducts}</div>
              <p className="text-xs text-muted-foreground">
                Disponíveis no cardápio
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
         <Card className="col-span-4">
            <CardHeader>
               <CardTitle>Acesso Rápido</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-4">
               <Button asChild variant="secondary" className="h-24 w-full sm:w-32 flex flex-col gap-2">
                  <Link href="/seller/orders">
                     <ShoppingCart className="h-6 w-6" />
                     <span>Pedidos</span>
                  </Link>
               </Button>
               <Button asChild variant="secondary" className="h-24 w-full sm:w-32 flex flex-col gap-2">
                  <Link href="/admin/products">
                     <Package className="h-6 w-6" />
                     <span>Produtos</span>
                  </Link>
               </Button>
               <Button asChild variant="secondary" className="h-24 w-full sm:w-32 flex flex-col gap-2">
                  <Link href="/seller/orders/new">
                     <Users className="h-6 w-6" />
                     <span>PDV</span>
                  </Link>
               </Button>
            </CardContent>
         </Card>
      </div>
    </div>
  );
}
