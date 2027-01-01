import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAuthToken, getAuthenticatedUser } from "@/lib/auth/serverAuth";
import { gatewayFetch, resolveStorageUrl, uploadToGatewayMinio } from "@/lib/api";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File;
    const sessionId = formData.get("sessionId") as string;

    if (!file || !sessionId) {
      return NextResponse.json(
        { error: "Fichier vidéo ou identifiant de séance manquant." },
        { status: 400 }
      );
    }

    const token = await getAuthToken();
    const fileExt = file.name.split(".").pop() || "webm";
    const cleanFileName = `replay_${sessionId}_${Date.now()}.${fileExt}`;

    const minioRes = await uploadToGatewayMinio(file, cleanFileName, "ecole-courses", token);
    const storedPath = minioRes?.url;
    if (!storedPath) {
      return NextResponse.json(
        { error: "Échec de l'enregistrement du fichier vidéo sur le serveur." },
        { status: 500 }
      );
    }

    const updated = await gatewayFetch<any>(
      `/scolarite/sessions/${encodeURIComponent(sessionId)}`,
      {
        method: "PATCH",
        token,
        body: JSON.stringify({
          replayUrl: storedPath,
          status: "ENDED",
          actorId: user.id,
        }),
      }
    );

    if (!updated?.replayUrl) {
      return NextResponse.json(
        { error: "Le fichier a été envoyé mais le lien du replay n'a pas été enregistré en base." },
        { status: 500 }
      );
    }

    const replayUrl = resolveStorageUrl(updated.replayUrl) || updated.replayUrl;

    revalidatePath("/prof/planning");
    revalidatePath("/etudiant/planning");
    revalidatePath("/parent/planning");
    revalidatePath("/admin/planning");
    revalidatePath("/admin/presences");

    return NextResponse.json({ success: true, replayUrl });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Une erreur est survenue lors de l'envoi." },
      { status: 500 }
    );
  }
}
