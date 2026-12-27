import { redirect } from "next/navigation";
import { gatewayFetch } from "@/lib/api";
import { getAuthToken, getCurrentUserProfile } from "@/lib/auth/serverAuth";
import ProfilClientView from "./ProfilClientView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Mon Profil & Sécurité",
};

export interface DossierEnrollmentEntry {
  studentId: string;
  studentName: string;
  enrollment: any;
}

export default async function ProfilPage() {
  const [profile, token] = await Promise.all([
    getCurrentUserProfile(),
    getAuthToken(),
  ]);
  if (!profile) {
    redirect("/login");
  }

  const dossierEntries: DossierEnrollmentEntry[] = [];

  if (!profile.id.startsWith("d0000000")) {
    try {
      if (profile.role === "ETUDIANT") {
        const res = await gatewayFetch<any>(
          `/enrollments/student/${encodeURIComponent(profile.id)}/access`,
          { token, timeoutMs: 3500 }
        );
        const list = Array.isArray(res?.enrollments) ? res.enrollments : [];
        const name = `${profile.firstName || ""} ${profile.lastName || ""}`.trim() || profile.pseudo || "Élève";
        for (const enr of list) {
          dossierEntries.push({ studentId: profile.id, studentName: name, enrollment: enr });
        }
      } else if (profile.role === "PARENT") {
        const children = await gatewayFetch<any[]>(
          `/users/parent/${encodeURIComponent(profile.id)}/children`,
          { token, timeoutMs: 3500 }
        ).catch(() => []);
        if (Array.isArray(children)) {
          const results = await Promise.all(
            children.map(async (c: any) => {
              const cid = c.studentId || c.id || c.student?.id;
              const cname =
                `${c.student?.firstName || c.firstName || ""} ${c.student?.lastName || c.lastName || ""}`.trim() ||
                c.student?.pseudo ||
                c.pseudo ||
                "Enfant";
              if (!cid) return [];
              const res = await gatewayFetch<any>(
                `/enrollments/student/${encodeURIComponent(cid)}/access`,
                { token, timeoutMs: 3500 }
              ).catch(() => null);
              const list = Array.isArray(res?.enrollments) ? res.enrollments : [];
              return list.map((enr: any) => ({ studentId: cid, studentName: cname, enrollment: enr }));
            })
          );
          for (const arr of results) dossierEntries.push(...arr);
        }
      }
    } catch {
      // ignore
    }
  }

  return (
    <ProfilClientView
      profile={profile}
      token={token}
      dossierEntries={dossierEntries}
    />
  );
}
