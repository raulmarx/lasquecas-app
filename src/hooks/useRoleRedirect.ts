"use client";

import { useCallback } from "react";
import type { UserRole } from "@/types/db";

export function useRoleRedirect() {
  return useCallback((role: UserRole | null) => {
    if (!role) return "/";

    switch (role) {
      case "admin":
        return "/admin";
      case "vendedor":
        return "/seller";
      case "cliente":
      default:
        return "/";
    }
  }, []);
}
