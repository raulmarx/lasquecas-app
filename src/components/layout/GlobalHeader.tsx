"use client";

import { usePathname } from "next/navigation";
import { ClientHeader } from "@/components/layout/ClientHeader";

function shouldShowClientHeader(pathname: string) {
  if (pathname.startsWith("/admin")) return false;
  if (pathname.startsWith("/seller")) return false;
  if (pathname.startsWith("/login")) return false;
  if (pathname.startsWith("/register")) return false;
  return true;
}

export function GlobalHeader() {
  const pathname = usePathname();

  if (!shouldShowClientHeader(pathname)) return null;

  return <ClientHeader />;
}
