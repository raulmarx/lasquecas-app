"use client";

import { useEffect, useState } from "react";
import { Plus, Search, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Product } from "@/types/db";
import { productService } from "@/services/products";
import { formatCurrency } from "@/lib/format";
import { useDebounce } from "@/hooks/useDebounce";

interface ProductSelectorProps {
  onAddProduct: (product: Product) => void;
}

export function ProductSelector({ onAddProduct }: ProductSelectorProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  
  const debouncedSearch = useDebounce(searchTerm, 300);

  useEffect(() => {
    async function loadProducts() {
      setLoading(true);
      try {
        const data = debouncedSearch 
          ? await productService.search(debouncedSearch)
          : await productService.getAll();
        setProducts(data);
      } catch (error) {
        console.error("Erro ao carregar produtos:", error);
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, [debouncedSearch]);

  return (
    <div className="flex flex-col h-full">
      <div className="relative mb-4">
        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar produtos..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-8"
        />
      </div>

      <ScrollArea className="flex-1 -mx-2 px-2">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            Nenhum produto encontrado
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 pb-4">
            {products.map((product) => (
              <button
                key={product.id}
                onClick={() => onAddProduct(product)}
                className="flex flex-col items-start p-3 rounded-lg border bg-card hover:bg-accent/50 hover:border-primary/50 transition-all text-left group"
              >
                <div className="font-medium line-clamp-2 group-hover:text-primary transition-colors">
                  {product.name}
                </div>
                {product.description && (
                  <div className="text-xs text-muted-foreground line-clamp-1 mt-1">
                    {product.description}
                  </div>
                )}
                <div className="mt-auto pt-2 w-full flex items-center justify-between">
                  <span className="font-bold text-sm">
                    {formatCurrency(product.price)}
                  </span>
                  <div className="h-6 w-6 rounded-full bg-primary/10 text-primary flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Plus className="h-4 w-4" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
