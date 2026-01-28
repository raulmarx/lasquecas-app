"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Bike,
  CheckCircle2,
  Clock,
  MapPin,
  MoreHorizontal,
  Package,
  Utensils,
  Wallet,
} from "lucide-react";

import { RoleGuard } from "@/components/auth/RoleGuard";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatBRL, formatDateTimeBR } from "@/lib/format";
import { getSupabaseBrowserClient } from "@/services/supabase";
import {
  ordersService,
  type OrderWithDetails,
  type OrderItemWithProduct,
} from "@/services/orders";
import type { OrderStatus } from "@/types/db";

function statusBadgeVariant(status: OrderStatus): "default" | "secondary" | "destructive" | "outline" {
  switch (status) {
    case "novo":
      return "default";
    case "preparando":
      return "secondary";
    case "pronto":
      return "default"; // Verdes ou destaque
    case "entregue":
      return "outline";
    case "cancelado":
      return "destructive";
    default:
      return "secondary";
  }
}

function getDeliveryIcon(type?: string) {
  switch (type) {
    case "delivery":
      return <Bike className="h-4 w-4" />;
    case "retirada":
      return <Package className="h-4 w-4" />;
    case "mesa":
      return <Utensils className="h-4 w-4" />;
    default:
      return <Clock className="h-4 w-4" />;
  }
}

export default function SellerOrdersPage() {
  const [status, setStatus] = useState<OrderStatus | "todos">("novo");
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [orders, setOrders] = useState<OrderWithDetails[]>([]);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailOrder, setDetailOrder] = useState<OrderWithDetails | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailItems, setDetailItems] = useState<OrderItemWithProduct[]>([]);

  const emptyTitle = useMemo(() => {
    if (status === "todos") return "Nenhum pedido encontrado";
    return `Nenhum pedido com status: ${status}`;
  }, [status]);

  async function refresh() {
    try {
      const data = await ordersService.getAll(status);
      setOrders(data);
    } catch (error) {
      console.error(error);
    }
  }

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        setLoading(true);
        const data = await ordersService.getAll(status);
        if (!cancelled) setOrders(data);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Falha ao carregar pedidos");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [status]);

  // Realtime subscription
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();

    const channel = supabase
      .channel("seller-orders")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => {
          void refresh();
          // Opcional: Tocar um som ou mostrar notificação
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  async function openDetails(order: OrderWithDetails) {
    try {
      setDetailOpen(true);
      setDetailOrder(order);
      setDetailItems([]);
      setDetailLoading(true);

      const items = await ordersService.getItems(order.id);
      setDetailItems(items);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha ao carregar itens");
    } finally {
      setDetailLoading(false);
    }
  }

  async function updateStatus(order: OrderWithDetails, to: OrderStatus) {
    try {
      setUpdating(order.id);
      await ordersService.updateStatus(order.id, to);
      toast.success(`Pedido ${to}`);
      await refresh();
      if (detailOpen && detailOrder?.id === order.id) {
        setDetailOrder({ ...detailOrder, status: to });
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha ao atualizar status");
    } finally {
      setUpdating(null);
    }
  }

  return (
    <RoleGuard allow={["vendedor", "admin"]}>
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Pedidos</h1>
            <p className="text-muted-foreground">
              Gerencie os pedidos recebidos em tempo real.
            </p>
          </div>
          <Button asChild>
            <Link href="/seller/orders/new">Novo Pedido (PDV)</Link>
          </Button>
        </div>

        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Filtrar por Status:</span>
            <Select value={status} onValueChange={(v) => setStatus(v as typeof status)}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                <SelectItem value="novo">Novos</SelectItem>
                <SelectItem value="preparando">Preparando</SelectItem>
                <SelectItem value="pronto">Prontos</SelectItem>
                <SelectItem value="entregue">Entregues</SelectItem>
                <SelectItem value="cancelado">Cancelados</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => void refresh()}
            className="text-muted-foreground"
          >
            Atualizar lista
          </Button>
        </div>

        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <Card className="border-dashed">
            <CardHeader className="text-center py-12">
              <div className="mx-auto bg-muted rounded-full p-3 w-fit mb-4">
                <Package className="h-6 w-6 text-muted-foreground" />
              </div>
              <CardTitle>Sem pedidos</CardTitle>
              <CardDescription>{emptyTitle}</CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <div className="rounded-md border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[100px]">ID</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Horário</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((o) => {
                  const next = ordersService.getNextStatus(o.status);
                  const canAdvance = next !== o.status && o.status !== 'cancelado';
                  
                  return (
                    <TableRow key={o.id} className="group">
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        #{o.id.slice(0, 6)}
                      </TableCell>
                      <TableCell className="font-medium">
                        {o.customer_name || "Cliente não identificado"}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          {getDeliveryIcon(o.delivery_type?.name)}
                          <span>{o.delivery_type?.label || o.delivery_type?.name || "Retirada"}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusBadgeVariant(o.status)}>
                          {o.status.toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell>{formatBRL(o.total)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDateTimeBR(o.created_at)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void openDetails(o)}
                          >
                            Detalhes
                          </Button>
                          {canAdvance && (
                            <Button
                              size="sm"
                              disabled={updating === o.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                void updateStatus(o, next);
                              }}
                            >
                              {next === "entregue" ? "Finalizar" : "Avançar"}
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

        <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0">
            <DialogHeader className="p-6 pb-2">
              <div className="flex items-center justify-between">
                <DialogTitle>Pedido #{detailOrder?.id.slice(0, 8)}</DialogTitle>
                {detailOrder && (
                  <Badge variant={statusBadgeVariant(detailOrder.status)}>
                    {detailOrder.status.toUpperCase()}
                  </Badge>
                )}
              </div>
              <DialogDescription>
                {formatDateTimeBR(detailOrder?.created_at || "")}
              </DialogDescription>
            </DialogHeader>
            
            <ScrollArea className="flex-1 px-6">
              <div className="space-y-6 py-4">
                {/* Informações do Cliente e Entrega */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <h4 className="text-sm font-medium text-muted-foreground">Cliente</h4>
                    <p className="font-medium">{detailOrder?.customer_name || "Anônimo"}</p>
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-medium text-muted-foreground">Tipo de Entrega</h4>
                    <div className="flex items-center gap-2">
                      {getDeliveryIcon(detailOrder?.delivery_type?.name)}
                      <span>{detailOrder?.delivery_type?.label}</span>
                    </div>
                  </div>
                  
                  {detailOrder?.delivery_type?.name === "delivery" && (
                    <div className="col-span-2 space-y-1 rounded-md bg-muted p-3">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <MapPin className="h-4 w-4" />
                        Endereço de Entrega
                      </div>
                      <p className="text-sm">{detailOrder.delivery_address}</p>
                    </div>
                  )}

                  {detailOrder?.delivery_type?.name === "mesa" && (
                     <div className="space-y-1">
                      <h4 className="text-sm font-medium text-muted-foreground">Mesa</h4>
                      <p className="text-lg font-bold">#{detailOrder.table_number}</p>
                    </div>
                  )}
                </div>

                <Separator />

                {/* Itens do Pedido */}
                <div className="space-y-3">
                  <h4 className="text-sm font-medium">Itens do Pedido</h4>
                  {detailLoading ? (
                    <div className="space-y-2">
                      <Skeleton className="h-12 w-full" />
                      <Skeleton className="h-12 w-full" />
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {detailItems.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between rounded-lg border p-3"
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                              {item.quantity}x
                            </div>
                            <div>
                              <p className="font-medium">{item.product?.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {formatBRL(item.price)} un.
                              </p>
                            </div>
                          </div>
                          <p className="font-medium">
                            {formatBRL(item.price * item.quantity)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                
                <Separator />
                
                {/* Totais e Pagamento */}
                <div className="flex flex-col gap-2">
                   <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Forma de Pagamento</span>
                      <span>{detailOrder?.payment_method?.name || "Não informado"}</span>
                   </div>
                   <div className="flex justify-between text-lg font-bold">
                      <span>Total</span>
                      <span>{detailOrder ? formatBRL(detailOrder.total) : "..."}</span>
                   </div>
                </div>
              </div>
            </ScrollArea>

            <DialogFooter className="p-6 pt-2 border-t bg-muted/20 gap-2 sm:justify-between">
               {detailOrder && detailOrder.status !== 'cancelado' && detailOrder.status !== 'entregue' && (
                  <Button 
                    variant="destructive"
                    onClick={() => {
                        if (confirm("Tem certeza que deseja cancelar este pedido?")) {
                            void updateStatus(detailOrder, 'cancelado');
                            setDetailOpen(false);
                        }
                    }}
                  >
                    Cancelar Pedido
                  </Button>
               )}
               
               {detailOrder && (
                  <div className="flex gap-2 w-full sm:w-auto justify-end">
                      <Button variant="outline" onClick={() => setDetailOpen(false)}>
                        Fechar
                      </Button>
                      {ordersService.getNextStatus(detailOrder.status) !== detailOrder.status && detailOrder.status !== 'cancelado' && (
                        <Button 
                            onClick={() => {
                                void updateStatus(detailOrder, ordersService.getNextStatus(detailOrder.status));
                            }}
                        >
                            Avançar para {ordersService.getNextStatus(detailOrder.status).toUpperCase()}
                        </Button>
                      )}
                  </div>
               )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </RoleGuard>
  );
}
