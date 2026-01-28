"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";

export function StaffHeader({ title }: { title: string }) {
  const router = useRouter();
  const { logout } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <p className="font-semibold">{title}</p>

        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            void logout().finally(() => {
              router.replace("/login");
            });
          }}
        >
          Sair
        </Button>
      </div>
    </header>
  );
}
