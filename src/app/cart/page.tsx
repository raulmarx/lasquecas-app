"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useCart } from "@/contexts/CartContext";
import { formatBRL } from "@/lib/format";

export default function CartPage() {
  const { items, total, updateQuantity, removeItem } = useCart();

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <Card>
          <CardHeader>
            <CardTitle>Carrinho</CardTitle>
            <CardDescription>Seu carrinho está vazio.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link href="/">Ver produtos</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Carrinho</h1>
        <Button asChild>
          <Link href="/checkout">Finalizar</Link>
        </Button>
      </div>

      <div className="grid gap-4">
        {items.map((i) => (
          <Card key={i.product.id}>
            <CardContent className="flex items-center justify-between gap-4 p-4">
              <div className="min-w-0">
                <p className="truncate font-medium">{i.product.name}</p>
                <p className="text-sm text-muted-foreground">
                  {formatBRL(i.product.price)}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Input
                  className="h-9 w-20"
                  type="number"
                  min={1}
                  value={i.quantity}
                  onChange={(e) => {
                    updateQuantity(i.product.id, Number(e.target.value));
                  }}
                />

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => removeItem(i.product.id)}
                >
                  Remover
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}

        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <p className="font-medium">Total</p>
            <p className="text-lg font-semibold">{formatBRL(total)}</p>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 flex justify-end">
        <Button asChild>
          <Link href="/checkout">Ir para checkout</Link>
        </Button>
      </div>
    </div>
  );
}
