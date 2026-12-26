"use server";

import { cookies } from "next/headers";
import { gatewayFetch } from "@/lib/api";
import { detectMockUserByEmail, getMockUserByRole } from "@/lib/mock/mockData";
import { Profile, Role } from "@/lib/types";

export async function loginWithGatewayAction(formData: {
  identifier: string;
  password: string;
  fallbackRole?: Role;
}) {
  const cookieStore = await cookies();

  try {
    const res = await gatewayFetch<{ user: Profile; accessToken: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        identifier: formData.identifier.trim(),
        password: formData.password,
      }),
    });

    if (res.accessToken) {
      cookieStore.set("ecole_jwt", res.accessToken, {
        httpOnly: true,
        path: "/",
        maxAge: 7 * 86400,
        sameSite: "lax",
      });
    }

    cookieStore.set("demo_user", encodeURIComponent(JSON.stringify(res.user)), {
      path: "/",
      maxAge: 7 * 86400,
      sameSite: "lax",
    });

    return {
      success: true,
      user: res.user,
      mode: "gateway" as const,
      error: undefined as string | undefined,
    };
  } catch (err: any) {
    const msg = err?.message || "";
    const isNetworkDown =
      msg.includes("fetch failed") ||
      msg.includes("ECONNREFUSED") ||
      msg.includes("aborted") ||
      msg.includes("AbortError");

    if (isNetworkDown) {
      const mockUser = formData.fallbackRole
        ? getMockUserByRole(formData.fallbackRole)
        : detectMockUserByEmail(formData.identifier);

      cookieStore.set("demo_user", encodeURIComponent(JSON.stringify(mockUser)), {
        path: "/",
        maxAge: 86400,
        sameSite: "lax",
      });

      return {
        success: true,
        user: mockUser as any,
        mode: "fallback" as const,
        error: undefined as string | undefined,
      };
    }

    return {
      success: false,
      user: null,
      mode: "gateway" as const,
      error: msg || "Identifiants invalides.",
    };
  }
}

export async function logoutGatewayAction() {
  const cookieStore = await cookies();
  cookieStore.delete("ecole_jwt");
  cookieStore.delete("demo_user");
  return { success: true };
}
