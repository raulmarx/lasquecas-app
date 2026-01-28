
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Package,
  ShoppingBag,
  Utensils,
  MapPin
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { formatBRL, formatDateTimeBR } from "@/lib/format";
import { getSupabaseBrowserClient } from "@/services/supabase";
import { ordersService, type OrderWithDetails, type OrderItemWithProduct } from "@/services/orders";
import type { OrderStatus } from "@/types/db";

function StatusSteps({ status }: { status: OrderStatus }) {
  const steps = [
    { id: "novo", label: "Recebido", icon: Clock },
    { id: "preparando", label: "Preparando", icon: Utensils },
    { id: "pronto", label: "Pronto", icon: Package },
    { id: "entregue", label: "Entregue", icon: CheckCircle2 },
  ];

  const currentIndex = steps.findIndex((s) => s.id === status);
  // Se cancelado, não mostramos steps normais, tratamos fora
  if (status === "cancelado") return null;

  return (
    <div className="relative flex w-full justify-between">
      {/* Linha de progresso background */}
      <div className="absolute left-0 top-1/2 h-1 w-full -translate-y-1/2 bg-muted" />
      
      {/* Linha de progresso preenchida */}
      <div 
        className="absolute left-0 top-1/2 h-1 -translate-y-1/2 bg-primary transition-all duration-500"
        style={{ width: `${(currentIndex / (steps.length - 1)) * 100}%` }}
      />

      {steps.map((step, idx) => {
        const isCompleted = idx <= currentIndex;
        const Icon = step.icon;
        
        return (
          <div key={step.id} className="relative z-10 flex flex-col items-center gap-2 bg-card px-2">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition-colors ${
                isCompleted
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-muted bg-muted text-muted-foreground"
              }`}
            >
              <Icon className="h-4 w-4" />
            </div>
            <span
              className={`text-xs font-medium ${
                isCompleted ? "text-primary" : "text-muted-foreground"
              }`}
            >
              {step.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function OrderDetailsPage() {
  const params = useParams();
  const orderId = params.id as string;

  const [order, setOrder] = useState<OrderWithDetails | null>(null);
  const [items, setItems] = useState<OrderItemWithProduct[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadOrder() {
    try {
      const [orderData, itemsData] = await Promise.all([
        ordersService.getById(orderId),
        ordersService.getItems(orderId),
      ]);
      setOrder(orderData);
      setItems(itemsData);
    } catch (e) {
      console.error(e);
      toast.error("Erro ao carregar pedido");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadOrder();
    
    // Realtime subscription
    const supabase = getSupabaseBrowserClient();
    const channel = supabase
      .channel(`order-${orderId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "orders",
          filter: `id=eq.${orderId}`,
        },
        (payload) => {
          setOrder((prev) => prev ? { ...prev, ...payload.new } : null);
          toast.info(`Status do pedido atualizado: ${payload.new.status}`);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  if (loading) {
    return (
      <div className="mx-auto max-w-xl px-4 py-10 space-y-4">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-4 text-center">
        <Package className="h-12 w-12 text-muted-foreground" />
        <h1 className="text-xl font-semibold">Pedido não encontrado</h1>
        <Button asChild>
          <Link href="/">Voltar ao Cardápio</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-8 space-y-6">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <h1 className="text-xl font-bold">Acompanhar Pedido</h1>
      </div>

      {/* Status Card */}
      <Card className="overflow-hidden border-2 border-primary/10">
        <div className="bg-primary/5 p-4 text-center">
          <p className="text-sm text-muted-foreground mb-1">Status Atual</p>
          {order.status === "cancelado" ? (
             <Badge variant="destructive" className="text-lg py-1 px-4">
                CANCELADO
             </Badge>
          ) : (
             <h2 className="text-2xl font-bold text-primary capitalize">
                {order.status}
             </h2>
          )}
          <p className="text-xs text-muted-foreground mt-2">
            Pedido #{order.id.slice(0, 8)} • {formatDateTimeBR(order.created_at)}
          </p>
        </div>
        <CardContent className="pt-8 pb-8">
           <StatusSteps status={order.status} />
        </CardContent>
      </Card>

      {/* Delivery Info */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            Entrega
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-1">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Tipo:</span>
            <span className="font-medium capitalize">{order.delivery_type?.label || "Retirada"}</span>
          </div>
          {order.delivery_address && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Endereço:</span>
              <span className="font-medium text-right max-w-[60%]">{order.delivery_address}</span>
            </div>
          )}
           {order.table_number && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Mesa:</span>
              <span className="font-medium">#{order.table_number}</span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Items */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <ShoppingBag className="h-4 w-4" />
            Itens
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            {items.map((item) => (
              <div key={item.id} className="flex justify-between text-sm">
                <div className="flex gap-2">
                  <span className="font-bold text-primary">{item.quantity}x</span>
                  <span>{item.product?.name}</span>
                </div>
                <span className="text-muted-foreground">{formatBRL(item.price * item.quantity)}</span>
              </div>
            ))}
          </div>
          
          <Separator />
          
          <div className="space-y-1 pt-1">
             <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Pagamento</span>
              <span>{order.payment_method?.name}</span>
            </div>
            <div className="flex justify-between text-lg font-bold">
              <span>Total</span>
              <span>{formatBRL(order.total)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="text-center">
         <Button variant="outline" asChild>
            <Link href="/">Fazer novo pedido</Link>
         </Button>
      </div>
    </div>
  );
}
