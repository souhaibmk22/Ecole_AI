import { NextRequest, NextResponse } from "next/server";
import { getAuthToken, getAuthenticatedUser } from "@/lib/auth/serverAuth";
import { uploadToGatewayMinio } from "@/lib/api";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Non authentifié" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const folder = (formData.get("folder") as string) || "submissions";
    const assignmentId = (formData.get("assignmentId") as string) || "general";

    if (!file) {
      return NextResponse.json({ success: false, error: "Aucun fichier fourni" }, { status: 400 });
    }

    const token = await getAuthToken();
    const bucket =
      folder === "chat"
        ? "ecole-documents"
        : folder === "materials" || folder === "courses" || folder === "course_materials"
        ? "ecole-courses"
        : "ecole-assignments";

    try {
      const minioRes = await uploadToGatewayMinio(file, file.name, bucket, token);
      return NextResponse.json({
        success: true,
        fileUrl: minioRes.url,
        fileKey: minioRes.fileKey,
        fileName: minioRes.fileName || file.name,
        fileSize: minioRes.fileSize || file.size,
        filePath: minioRes.fileKey,
      });
    } catch {
      const cleanFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const filePath = `${folder}/${assignmentId}/${Date.now()}_${cleanFileName}`;
      return NextResponse.json({
        success: true,
        fileUrl: `/mock-storage/assignments/${filePath}`,
        fileKey: filePath,
        fileName: file.name,
        fileSize: file.size,
        filePath,
      });
    }
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || "Erreur lors du téléversement." },
      { status: 500 }
    );
  }
}
