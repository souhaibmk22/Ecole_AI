"use server";

import { gatewayFetch } from "@/lib/api";

export async function registerSelfAccountAction(formData: {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  password: string;
  role: "ETUDIANT" | "PARENT";
}) {
  try {
    const res = await gatewayFetch<any>("/auth/register", {
      method: "POST",
      body: JSON.stringify({
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone?.trim() || undefined,
        password: formData.password,
        role: formData.role,
      }),
    });
    return {
      success: true,
      pseudo: res?.user?.pseudo || res?.pseudo || "",
      email: res?.user?.email || formData.email,
      error: undefined as string | undefined,
    };
  } catch (err: any) {
    return {
      success: false,
      error: (err?.message || "Impossible de créer le compte.") as string | undefined,
    };
  }
}
