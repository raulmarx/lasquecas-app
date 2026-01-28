"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ProductCard } from "@/components/products/ProductCard";
import { Skeleton } from "@/components/ui/skeleton";
import { useCart } from "@/contexts/CartContext";
import { getSupabaseBrowserClient } from "@/services/supabase";
import type { Product } from "@/types/db";

export default function Home() {
  const { addItem } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        setLoading(true);
        const supabase = getSupabaseBrowserClient();

        const { data, error } = await supabase
          .from("products")
          .select("id,name,description,price,image_url,active")
          .eq("active", true)
          .order("name", { ascending: true });

        if (error) throw error;
        if (cancelled) return;
        setProducts((data ?? []) as Product[]);
      } catch (e) {
        const message = e instanceof Error ? e.message : "Falha ao carregar produtos";
        toast.error(message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-xl font-semibold">Produtos</h1>
        <p className="text-sm text-muted-foreground">
          Escolha seus itens e finalize pelo carrinho.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="space-y-3">
              <Skeleton className="h-44 w-full" />
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-lg border p-6">
          <p className="font-medium">Nenhum produto disponível</p>
          <p className="text-sm text-muted-foreground">
            Cadastre produtos no painel admin para aparecer aqui.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onAdd={(product) => {
                addItem(product);
                toast.success("Adicionado ao carrinho");
              }}
            />
          ))}
        </div>
      )}
    </main>
  );
}
