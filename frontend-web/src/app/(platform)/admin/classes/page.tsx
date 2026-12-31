import ClassesClientView from "./ClassesClientView";
import { Profile, ClassItem, SubjectItem, EnrollmentItem } from "@/lib/types";
import { gatewayFetch } from "@/lib/api";
import { getAuthToken } from "@/lib/auth/serverAuth";
import {
  MOCK_ALL_SUBJECTS_LIST,
  MOCK_CLASSES_LIST,
  MOCK_TEACHERS_LIST,
  MOCK_USERS,
} from "@/lib/mock/mockData";

export default async function ClassesPage() {
  const token = await getAuthToken();

  try {
    const [rawClasses, rawSubjects, rawTeachers, rawStudents, rawTs, rawEnrollments] =
      await Promise.all([
        gatewayFetch<any[]>("/scolarite/classes", { token }),
        gatewayFetch<any[]>("/catalogue/subjects", { token }),
        gatewayFetch<Profile[]>("/users?role=PROF", { token }),
        gatewayFetch<Profile[]>("/users?role=ETUDIANT", { token }),
        gatewayFetch<any[]>("/scolarite/teacher-subjects", { token }),
        gatewayFetch<any[]>("/enrollments", { token }),
      ]);

    if (Array.isArray(rawClasses) && rawClasses.length > 0) {
      const teachers = rawTeachers || [];
      const students = rawStudents || [];
      const teachersById = new Map(teachers.map((t) => [t.id, t]));
      const tsBySubject = new Map<string, Profile>();
      for (const ts of rawTs || []) {
        const t = teachersById.get(ts.teacherId) || ts.teacher;
        if (t) tsBySubject.set(ts.subjectId, t);
      }

      const baseClasses: ClassItem[] = rawClasses.map((c) => ({
        ...c,
        level: c.level?.labelFr || c.levelCode || "",
        cycle: c.level?.cycle || c.trainingType || "",
      }));

      const subjects: SubjectItem[] = (rawSubjects || []).map((s) => {
        const matchedClass = rawClasses.find((c) => c.levelCode && c.levelCode === s.levelCode) || rawClasses[0];
        const firstTeacher = tsBySubject.get(s.id) || s.teacherSubjects?.[0]?.teacher || null;
        return {
          ...s,
          classGroupId: s.classGroupId || matchedClass?.id || s.levelCode || "",
          className: matchedClass?.name || s.level?.labelFr || s.levelCode || "Groupe",
          isMandatory: s.isMandatory !== false,
          teacherId: firstTeacher?.id || undefined,
          teacher: firstTeacher,
        };
      });

      const studentsById = new Map(students.map((st) => [st.id, st]));
      const enrollments: EnrollmentItem[] = (rawEnrollments || [])
        .filter((e) => e.classGroupId)
        .map((e) => ({
          id: e.id,
          classGroupId: e.classGroupId,
          studentId: e.studentId,
          createdAt: e.createdAt || new Date().toISOString(),
          student: studentsById.get(e.studentId) || e.student || null,
          accessStatus: e.accessStatus,
          offers: (e.items || []).map((it: any) => ({
            id: it.offer?.id || it.offerId,
            title: it.offer?.title || "Offre",
            accessStatus: it.accessStatus || e.accessStatus,
          })),
        })) as any;

      const classes: ClassItem[] = baseClasses.map((c) => ({
        ...c,
        subjectsCount: subjects.filter((s) => s.classGroupId === c.id).length,
        studentsCount: enrollments.filter((e) => e.classGroupId === c.id).length || c._count?.enrollments || 0,
      }));

      return (
        <ClassesClientView
          initialClasses={classes}
          initialSubjects={subjects}
          initialEnrollments={enrollments}
          availableTeachers={teachers}
          availableStudents={students}
          token={token}
        />
      );
    }
  } catch {
    // Repli local
  }

  const fallbackStudents: Profile[] = [MOCK_USERS.ETUDIANT as Profile];
  const enrollments: EnrollmentItem[] = [
    {
      id: "enr-001",
      classGroupId: MOCK_CLASSES_LIST[0].id,
      studentId: MOCK_USERS.ETUDIANT.id,
      createdAt: "2026-01-01T00:00:00Z",
      student: MOCK_USERS.ETUDIANT as Profile,
    },
  ];

  return (
    <ClassesClientView
      initialClasses={MOCK_CLASSES_LIST}
      initialSubjects={MOCK_ALL_SUBJECTS_LIST}
      initialEnrollments={enrollments}
      availableTeachers={MOCK_TEACHERS_LIST}
      availableStudents={fallbackStudents}
    />
  );
}
