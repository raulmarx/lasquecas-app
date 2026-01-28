"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useCart } from "@/contexts/CartContext";

export default function SuccessPage() {
  const params = useSearchParams();
  const orderId = params.get("orderId");
  const { clearCart } = useCart();

  useEffect(() => {
    clearCart();
  }, [clearCart]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Card>
        <CardHeader>
          <CardTitle>Pedido confirmado</CardTitle>
          <CardDescription>
            Seu pedido foi enviado e já entrou na fila de preparo.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {orderId ? (
            <p className="text-sm text-muted-foreground">Pedido: {orderId}</p>
          ) : null}

          <div className="flex gap-2">
            <Button asChild>
              <Link href="/">Voltar para produtos</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/seller/orders">Acompanhar (vendedor)</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
