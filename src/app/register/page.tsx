"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useRoleRedirect } from "@/hooks/useRoleRedirect";

const schema = z.object({
  name: z.string().min(2, "Informe seu nome"),
  email: z.string().email("Informe um email válido"),
  password: z.string().min(6, "Mínimo de 6 caracteres"),
});

type FormValues = z.infer<typeof schema>;

export default function RegisterPage() {
  const router = useRouter();
  const roleRedirect = useRoleRedirect();
  const { register: signUp, user, role, loading } = useAuth();

  const [submitting, setSubmitting] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  const redirectPath = useMemo(() => roleRedirect(role), [role, roleRedirect]);

  useEffect(() => {
    if (loading) return;
    if (!user) return;
    if (!role) return;
    router.replace(redirectPath);
  }, [loading, user, role, router, redirectPath]);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;

    const timer = window.setInterval(() => {
      setCooldownSeconds((s) => Math.max(0, s - 1));
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [cooldownSeconds]);

  function startCooldown(seconds: number) {
    setCooldownSeconds((prev) => (prev > 0 ? Math.max(prev, seconds) : seconds));
  }

  async function onSubmit(values: FormValues) {
    try {
      if (cooldownSeconds > 0) {
        toast.info(`Aguarde ${cooldownSeconds}s para tentar novamente.`);
        return;
      }

      setSubmitting(true);
      await signUp(values.email, values.password, values.name);
      toast.success("Cadastro realizado");
    } catch (e) {
      const err = e as { code?: string; message?: string };

      if (err?.code === "over_email_send_rate_limit") {
        startCooldown(60);
        toast.error(
          "Limite de envio de email atingido. Aguarde um minuto e tente novamente.",
        );
        return;
      }

      const message = e instanceof Error ? e.message : "Falha ao cadastrar";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-3.5rem)] max-w-md items-center px-4 py-10">
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Criar conta</CardTitle>
          <CardDescription>
            Seu usuário será criado como <span className="font-medium">cliente</span>.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="name">
                Nome
              </label>
              <Input id="name" autoComplete="name" {...form.register("name")} />
              {form.formState.errors.name?.message ? (
                <p className="text-sm text-destructive">
                  {form.formState.errors.name.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="email">
                Email
              </label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                {...form.register("email")}
              />
              {form.formState.errors.email?.message ? (
                <p className="text-sm text-destructive">
                  {form.formState.errors.email.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="password">
                Senha
              </label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                {...form.register("password")}
              />
              {form.formState.errors.password?.message ? (
                <p className="text-sm text-destructive">
                  {form.formState.errors.password.message}
                </p>
              ) : null}
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={submitting || cooldownSeconds > 0}
            >
              {submitting
                ? "Criando..."
                : cooldownSeconds > 0
                  ? `Tente novamente em ${cooldownSeconds}s`
                  : "Criar conta"}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="flex flex-col items-start gap-2">
          <p className="text-sm text-muted-foreground">
            Já tem conta?{" "}
            <Link href="/login" className="underline underline-offset-4">
              Entrar
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
