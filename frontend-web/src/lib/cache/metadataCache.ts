import { gatewayFetch } from "@/lib/api";
import {
  MOCK_ALL_SUBJECTS_LIST,
  MOCK_CLASSES_LIST,
  MOCK_TEACHERS_LIST,
} from "@/lib/mock/mockData";

export async function getAllClassesCached() {
  try {
    const raw = await gatewayFetch<any[]>("/scolarite/classes", { timeoutMs: 2500 });
    if (Array.isArray(raw) && raw.length > 0) {
      return raw.map((c) => ({
        id: c.id,
        name: c.name,
        level: c.level?.labelFr || c.levelCode || "",
        cycle: c.level?.cycle || c.trainingType || "",
        levelCode: c.levelCode || null,
        schoolId: null,
      }));
    }
  } catch {
    // Repli local
  }
  return MOCK_CLASSES_LIST.map((c) => ({
    id: c.id,
    name: c.name,
    level: c.level,
    cycle: c.cycle,
    levelCode: null,
    schoolId: null,
  }));
}

export async function getAllSubjectsCached() {
  try {
    const [rawClasses, rawSubjects] = await Promise.all([
      gatewayFetch<any[]>("/scolarite/classes", { timeoutMs: 2500 }),
      gatewayFetch<any[]>("/catalogue/subjects", { timeoutMs: 2500 }),
    ]);
    if (Array.isArray(rawSubjects) && rawSubjects.length > 0) {
      return rawSubjects.map((s) => {
        const matchedClass = (rawClasses || []).find((c) => c.levelCode && c.levelCode === s.levelCode) || rawClasses?.[0];
        return {
          id: s.id,
          name: s.name,
          levelCode: s.levelCode || null,
          classGroupId: matchedClass?.id || s.levelCode || "",
          className: matchedClass?.name || s.level?.labelFr || s.levelCode || "Groupe",
        };
      });
    }
  } catch {
    // Repli local
  }
  return MOCK_ALL_SUBJECTS_LIST.map((s) => ({
    id: s.id,
    name: s.name,
    classGroupId: s.classGroupId,
    className: s.className,
  }));
}

export async function getClassSubjectsCached(classId: string) {
  if (!classId) return [];
  const all = await getAllSubjectsCached();
  const filtered = all.filter((s) => s.classGroupId === classId);
  return (filtered.length > 0 ? filtered : all).map((s) => ({
    id: s.id,
    name: s.name,
  }));
}

export async function getAllTeachersCached() {
  try {
    const raw = await gatewayFetch<any[]>("/users?role=PROF", { timeoutMs: 2500 });
    if (Array.isArray(raw) && raw.length > 0) {
      return raw.map((t) => ({
        id: t.id,
        firstName: t.firstName ?? null,
        lastName: t.lastName ?? null,
        email: t.email || (t.pseudo ? `${t.pseudo}@ecole-ai.dz` : ""),
        role: t.role,
      }));
    }
  } catch {
    // Repli local
  }
  return MOCK_TEACHERS_LIST.map((t) => ({
    id: t.id,
    firstName: t.firstName,
    lastName: t.lastName,
    email: t.email,
    role: t.role,
  }));
}
