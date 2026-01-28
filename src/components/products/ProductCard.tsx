"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Product } from "@/types/db";
import { formatBRL } from "@/lib/format";

export function ProductCard({
  product,
  onAdd,
}: {
  product: Product;
  onAdd: (product: Product) => void;
}) {
  return (
    <Card className="overflow-hidden">
      {product.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={product.image_url}
          alt={product.name}
          className="h-44 w-full object-cover"
          loading="lazy"
        />
      ) : (
        <div className="h-44 w-full bg-muted" />
      )}

      <CardHeader className="space-y-1">
        <CardTitle className="text-base leading-6">{product.name}</CardTitle>
        {product.description ? (
          <CardDescription className="line-clamp-2">
            {product.description}
          </CardDescription>
        ) : null}
      </CardHeader>

      <CardContent>
        <p className="text-sm font-semibold">{formatBRL(product.price)}</p>
      </CardContent>

      <CardFooter>
        <Button className="w-full" onClick={() => onAdd(product)}>
          Adicionar ao carrinho
        </Button>
      </CardFooter>
    </Card>
  );
}
