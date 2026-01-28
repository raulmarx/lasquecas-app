"use client";

import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBRL } from "@/lib/format";
import { getSupabaseBrowserClient } from "@/services/supabase";
import type { Product } from "@/types/db";

const BUCKET = "product-images";

const schema = z
  .object({
    name: z.string().min(2, "Informe o nome"),
    description: z.string().optional(),
    price: z.string(),
  })
  .superRefine((data, ctx) => {
    const n = Number(data.price);
    if (!Number.isFinite(n) || n < 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["price"],
        message: "Preço inválido",
      });
    }
  });

type FormValues = z.infer<typeof schema>;

async function fetchProducts(): Promise<Product[]> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("products")
    .select("id,name,description,price,image_url,active")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as Product[];
}

export default function AdminProductsPage() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [file, setFile] = useState<File | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      description: "",
      price: "0",
    },
  });

  const canSubmit = useMemo(
    () => !saving && form.formState.isValid,
    [saving, form.formState.isValid],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const data = await fetchProducts();
        if (!cancelled) setProducts(data);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Falha ao carregar produtos");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function refresh() {
    const data = await fetchProducts();
    setProducts(data);
  }

  async function onCreate(values: FormValues) {
    try {
      setSaving(true);
      const supabase = getSupabaseBrowserClient();

      const price = Number(values.price);

      console.log("[admin/products] create: form values", values);
      console.log("[admin/products] create: parsed price", price);
      console.log(
        "[admin/products] create: file",
        file
          ? {
              name: file.name,
              type: file.type,
              size: file.size,
              lastModified: file.lastModified,
            }
          : null,
      );

      let imageUrl: string | null = null;
      if (file) {
        const extRaw = file.name.split(".").pop() || "jpg";
        const ext = extRaw.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
        const path = `${crypto.randomUUID()}.${ext}`;

        console.log("[admin/products] upload: bucket", BUCKET);
        console.log("[admin/products] upload: path", path);

        const uploadOptions: {
          cacheControl: string;
          upsert: boolean;
          contentType?: string;
        } = {
          cacheControl: "3600",
          upsert: false,
        };

        if (file.type) {
          uploadOptions.contentType = file.type;
        }

        console.log("[admin/products] upload: options", uploadOptions);

        const { data: uploadData, error: uploadError } = await supabase.storage
          .from(BUCKET)
          .upload(path, file, uploadOptions);

        console.log("[admin/products] upload: result", { uploadData, uploadError });

        if (uploadError) {
          throw new Error(
            typeof uploadError === "object"
              ? JSON.stringify(uploadError)
              : String(uploadError),
          );
        }

        const { data: publicData } = supabase.storage
          .from(BUCKET)
          .getPublicUrl(path);

        console.log("[admin/products] upload: publicUrl", publicData);

        imageUrl = publicData.publicUrl;
      }

      console.log("[admin/products] create: imageUrl", imageUrl);

      const insertPayload = {
        name: values.name,
        description: values.description ?? null,
        price,
        image_url: imageUrl,
        active: true,
      };

      console.log("[admin/products] create: insert payload", insertPayload);

      const { error } = await supabase.from("products").insert(insertPayload);

      if (error) throw error;

      toast.success("Produto cadastrado");
      setOpen(false);
      form.reset({ name: "", description: "", price: "0" });
      setFile(null);
      await refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha ao cadastrar produto");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(product: Product) {
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase
        .from("products")
        .update({ active: !product.active })
        .eq("id", product.id);

      if (error) throw error;
      await refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha ao atualizar");
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Produtos</h1>
          <p className="text-sm text-muted-foreground">
            Cadastre e gerencie os produtos disponíveis.
          </p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>Novo produto</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Cadastrar produto</DialogTitle>
              <DialogDescription>
                Preencha os dados e faça upload opcional da imagem.
              </DialogDescription>
            </DialogHeader>

            <form
              onSubmit={form.handleSubmit(onCreate)}
              className="space-y-4"
            >
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="name">
                  Nome
                </label>
                <Input id="name" {...form.register("name")} />
                {form.formState.errors.name?.message ? (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.name.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="description">
                  Descrição
                </label>
                <Input id="description" {...form.register("description")} />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="price">
                  Preço
                </label>
                <Input
                  id="price"
                  type="number"
                  min={0}
                  step="0.01"
                  {...form.register("price")}
                />
                {form.formState.errors.price?.message ? (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.price.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="image">
                  Imagem (opcional)
                </label>
                <Input
                  id="image"
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    setFile(f);
                  }}
                />
              </div>

              <DialogFooter>
                <Button type="submit" disabled={!canSubmit}>
                  {saving ? "Salvando..." : "Cadastrar"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produto</TableHead>
                <TableHead>Preço</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      {p.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.image_url}
                          alt={p.name}
                          className="h-10 w-10 rounded object-cover"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded bg-muted" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-medium">{p.name}</p>
                        {p.description ? (
                          <p className="truncate text-xs text-muted-foreground">
                            {p.description}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{formatBRL(p.price)}</TableCell>
                  <TableCell>
                    {p.active ? (
                      <Badge>Ativo</Badge>
                    ) : (
                      <Badge variant="secondary">Inativo</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        void toggleActive(p);
                      }}
                    >
                      {p.active ? "Desativar" : "Ativar"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}

              {products.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="py-8 text-center">
                    <p className="text-sm text-muted-foreground">
                      Nenhum produto cadastrado.
                    </p>
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
