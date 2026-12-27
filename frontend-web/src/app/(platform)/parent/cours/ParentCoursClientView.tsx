"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileText,
  Link2,
  Loader2,
  Lock,
  Play,
  ShieldAlert,
  Unlock,
  Video,
} from "lucide-react";
import { formatDa, gatewayFetch, resolveStorageUrl } from "@/lib/api";
import { ParentChildInfo } from "@/lib/types";
import ParentChildSelector from "@/components/platform/ParentChildSelector";
import AttachmentActionCard from "@/components/platform/AttachmentActionCard";
import UniversalDocumentViewerModal, { DocumentViewerItem } from "@/components/platform/UniversalDocumentViewerModal";

interface ParentCoursClientViewProps {
  childrenList: ParentChildInfo[];
  parentId: string;
  token?: string | null;
}

export default function ParentCoursClientView({
  childrenList,
  parentId,
  token,
}: ParentCoursClientViewProps) {
  const [selectedChildId, setSelectedChildId] = useState<string>(childrenList[0]?.id || "");
  const [materials, setMaterials] = useState<any[]>([]);
  const [accessGranted, setAccessGranted] = useState(true);
  const [accessReason, setAccessReason] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [unlockingId, setUnlockingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [activeDoc, setActiveDoc] = useState<DocumentViewerItem | null>(null);

  const selectedChild = childrenList.find((c) => c.id === selectedChildId) || childrenList[0];

  const loadChildMaterials = useCallback(
    async (childId: string) => {
      if (!childId || childId.startsWith("d0000000")) {
        setMaterials([]);
        return;
      }
      setLoading(true);
      setFeedback(null);
      try {
        const res = await gatewayFetch<any>(
          `/pedagogie/materials?studentId=${encodeURIComponent(childId)}&page=1&limit=50`,
          { token, timeoutMs: 4000 }
        );
        setAccessGranted(res?.accessGranted !== false);
        setAccessReason(res?.reason);
        const items = (res?.items || []).map((m: any) => ({
          ...m,
          fileUrl: resolveStorageUrl(m.fileKey || m.fileUrl),
          className: m.classGroup?.name || m.subject?.level?.labelFr || m.subject?.levelCode || "",
        }));
        setMaterials(items);
      } catch (err: any) {
        setFeedback({ ok: false, msg: err?.message || "Impossible de charger les cours de l'enfant." });
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    if (selectedChildId) {
      loadChildMaterials(selectedChildId);
    }
  }, [selectedChildId, loadChildMaterials]);

  const handleUnlock = async (mat: any) => {
    if (!selectedChildId) return;
    const childName = selectedChild?.firstName || "votre enfant";
    const confirmed = window.confirm(
      `Débloquer la ressource « ${mat.title} » pour ${childName} (${formatDa(mat.extraPriceDa)}) ?`
    );
    if (!confirmed) return;

    setUnlockingId(mat.id);
    setFeedback(null);
    try {
      await gatewayFetch(`/pedagogie/materials/${encodeURIComponent(mat.id)}/unlock`, {
        method: "POST",
        token,
        body: JSON.stringify({
          studentId: selectedChildId,
          actorId: parentId || selectedChildId,
        }),
      });
      setFeedback({
        ok: true,
        msg: `Ressource « ${mat.title} » débloquée pour ${childName} !`,
      });
      await loadChildMaterials(selectedChildId);
    } catch (err: any) {
      setFeedback({
        ok: false,
        msg: err?.message || "Impossible de débloquer cette ressource.",
      });
    } finally {
      setUnlockingId(null);
    }
  };

  const openViewer = (url: string, fileName?: string, title?: string) => {
    if (!url) return;
    setActiveDoc({
      url,
      fileName: fileName || "Support de cours",
      title: title || fileName || "Support de cours",
      subtitle: `${selectedChild?.firstName || "Enfant"} • Lecture seule Parent`,
    });
  };

  return (
    <div className="space-y-6 max-w-6xl">
      {/* En-tête */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 text-teal-dark text-xs font-black uppercase tracking-wider mb-2 border border-teal-200/60">
            <BookOpen className="w-3.5 h-3.5 text-turquoise" />
            Espace Parent • Lecture Seule
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-navy tracking-tight">
            Cours &amp; Supports de {selectedChild?.firstName || "mon enfant"}
          </h1>
          <p className="text-sm text-navy/60 mt-1">
            Consultez les supports de cours (sans téléchargement) et débloquez les options payantes pour votre enfant.
          </p>
        </div>

        {childrenList.length > 0 && (
          <ParentChildSelector
            childrenList={childrenList}
            selectedChildId={selectedChildId}
            onSelectChild={setSelectedChildId}
          />
        )}
      </div>

      {/* Feedback */}
      {feedback && (
        <div
          className={`rounded-2xl border px-4 py-3 text-xs font-bold flex items-center gap-2 ${
            feedback.ok
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <ShieldAlert className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.msg}</span>
        </div>
      )}

      {/* Alerte F02.6 si abonnement non payé */}
      {!accessGranted && !loading && (
        <div className="rounded-3xl bg-rose-50 border border-rose-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-black text-rose-900">
                Accès aux cours suspendu (abonnement en attente — F02.6)
              </h2>
              <p className="text-xs text-rose-700 mt-0.5">
                {accessReason ||
                  "Régularisez l'inscription ou les échéances de votre enfant pour débloquer l'ensemble des supports de cours."}
              </p>
            </div>
          </div>
          <Link
            href="/parent/paiements"
            className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black whitespace-nowrap text-center"
          >
            Régulariser dans Paiements (DA)
          </Link>
        </div>
      )}

      {/* Liste des supports */}
      {loading ? (
        <div className="bg-white rounded-3xl p-12 border border-navy/10 text-center space-y-2">
          <Loader2 className="w-7 h-7 animate-spin text-turquoise mx-auto" />
          <p className="text-xs font-bold text-navy/60">Chargement des supports de cours...</p>
        </div>
      ) : materials.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-navy/10 text-center space-y-2">
          <BookOpen className="w-8 h-8 text-navy/25 mx-auto" />
          <p className="text-sm font-bold text-navy/70">Aucun support de cours disponible pour le moment</p>
          <p className="text-xs text-navy/50">
            Les documents déposés par les professeurs de {selectedChild?.firstName || "votre enfant"} apparaîtront ici.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {materials.map((mat) => {
            const isPaidLocked = Boolean(mat.isLocked || (!mat.unlocked && mat.extraPriceDa > 0));
            return (
              <div
                key={mat.id}
                className="bg-white rounded-3xl p-5 border border-navy/10 shadow-sm flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-dark border border-teal-200/60">
                      {mat.subject?.name || "Matière"}
                    </span>
                    <span className="text-[10px] font-bold text-navy/50">
                      {mat.createdAt ? new Date(mat.createdAt).toLocaleDateString("fr-FR") : ""}
                    </span>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-xl bg-blue-vlight text-navy shrink-0">
                      {mat.materialType === "video" ? (
                        <Video className="w-4 h-4 text-purple-600" />
                      ) : mat.materialType === "link" ? (
                        <Link2 className="w-4 h-4 text-turquoise" />
                      ) : (
                        <FileText className="w-4 h-4 text-orange" />
                      )}
                    </div>
                    <h3 className="text-sm font-black text-navy leading-snug">{mat.title}</h3>
                  </div>

                  {mat.description && (
                    <p className="text-xs text-navy/60 line-clamp-3">{mat.description}</p>
                  )}

                  {mat.author && (
                    <p className="text-[11px] text-navy/45 font-semibold">
                      Partagé par {mat.author.firstName} {mat.author.lastName}
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-navy/5">
                  {isPaidLocked ? (
                    <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs font-black text-amber-900">
                        <span className="inline-flex items-center gap-1">
                          <Lock className="w-3.5 h-3.5" />
                          Option payante
                        </span>
                        <span>{formatDa(mat.extraPriceDa)}</span>
                      </div>
                      <button
                        type="button"
                        disabled={unlockingId === mat.id || !accessGranted}
                        onClick={() => handleUnlock(mat)}
                        className="w-full py-2 px-3 rounded-xl bg-orange hover:bg-orange/90 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {unlockingId === mat.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Unlock className="w-3.5 h-3.5" />
                        )}
                        <span>
                          Débloquer pour {selectedChild?.firstName || "mon enfant"} ({formatDa(mat.extraPriceDa)})
                        </span>
                      </button>
                    </div>
                  ) : mat.materialType === "document" && mat.fileUrl ? (
                    <AttachmentActionCard
                      url={mat.fileUrl}
                      fileName={mat.title}
                      label={mat.subject?.name || "Support de cours"}
                      onView={openViewer}
                      allowDownload={false}
                    />
                  ) : mat.materialType === "video" && (mat.externalUrl || mat.fileUrl) ? (
                    <button
                      type="button"
                      onClick={() => openViewer(mat.externalUrl || mat.fileUrl, mat.title, mat.subject?.name)}
                      className="w-full py-2.5 px-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-white" />
                      <span>Visionner la vidéo</span>
                    </button>
                  ) : mat.materialType === "link" && mat.externalUrl ? (
                    <a
                      href={mat.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 px-3 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-dark text-xs font-black flex items-center justify-center gap-1.5 border border-turquoise/20"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>Ouvrir le lien</span>
                    </a>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Visionneuse lecture seule stricte */}
      <UniversalDocumentViewerModal
        document={activeDoc}
        onClose={() => setActiveDoc(null)}
        allowDownload={false}
      />
    </div>
  );
}
