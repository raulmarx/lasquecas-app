"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import type { UserRole } from "@/types/db";

export function RoleGuard({
  allow,
  children,
}: {
  allow: UserRole[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { loading, user, role } = useAuth();

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    if (!role) return;

    if (!allow.includes(role)) {
      router.replace("/");
    }
  }, [loading, user, role, allow, router]);

  if (loading) return null;
  if (!user) return null;
  if (!role) return null;
  if (!allow.includes(role)) return null;

  return children;
}
