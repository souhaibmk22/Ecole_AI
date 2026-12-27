"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Loader2,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react";
import { API_BASE_URL, gatewayFetch, resolveStorageUrl } from "@/lib/api";

const DOC_TYPES = [
  { value: "certificat_scolarite", label: "Certificat de scolarité" },
  { value: "extrait_naissance", label: "Extrait de naissance" },
  { value: "photo", label: "Photo d'identité" },
  { value: "recu_paiement", label: "Reçu de paiement / Virement" },
];

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  EN_ATTENTE: { label: "En attente", cls: "bg-amber-100 text-amber-800 border-amber-200" },
  VALIDE: { label: "Acceptée", cls: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  REFUSE: { label: "Refusée", cls: "bg-rose-100 text-rose-800 border-rose-200" },
};

export interface EnrollmentDocItem {
  id: string;
  enrollmentId: string;
  docType: string;
  fileKey: string;
  fileName: string;
  verified?: boolean;
  status?: string;
  rejectionReason?: string | null;
  uploadedAt?: string;
}

interface EnrollmentDocumentsPanelProps {
  enrollmentId: string;
  initialDocuments?: EnrollmentDocItem[];
  token?: string | null;
  actorId?: string;
  canUpload?: boolean;
  canReview?: boolean;
  mode?: "all" | "identity" | "payment";
  title?: string;
  onChanged?: () => void;
}

function uploadFileWithProgress(
  file: File,
  bucket: string,
  token: string | null | undefined,
  onProgress: (pct: number) => void
): Promise<{ fileKey: string; fileName: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE_URL}/storage/upload`);
    if (token) {
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    }

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        onProgress(Math.min(99, Math.round((ev.loaded / ev.total) * 100)));
      }
    };

    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText || "{}");
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress(100);
          resolve({
            fileKey: data.fileKey || `${data.bucket}/${data.objectKey}`,
            fileName: data.fileName || file.name,
          });
        } else {
          reject(new Error(data?.message || data?.error || `Erreur upload (${xhr.status})`));
        }
      } catch {
        reject(new Error(`Erreur upload (${xhr.status})`));
      }
    };

    xhr.onerror = () => reject(new Error("Erreur réseau lors du téléversement."));
    xhr.ontimeout = () => reject(new Error("Délai d'upload dépassé."));
    xhr.timeout = 30000;

    const formData = new FormData();
    formData.append("file", file, file.name);
    formData.append("bucket", bucket);
    xhr.send(formData);
  });
}

export default function EnrollmentDocumentsPanel({
  enrollmentId,
  initialDocuments = [],
  token,
  actorId,
  canUpload = false,
  canReview = false,
  mode = "all",
  title,
  onChanged,
}: EnrollmentDocumentsPanelProps) {
  const allowedDocTypes = DOC_TYPES.filter((d) => {
    if (mode === "identity") return d.value !== "recu_paiement";
    if (mode === "payment") return d.value === "recu_paiement";
    return true;
  });
  const panelTitle =
    title ||
    (mode === "identity"
      ? "Dossier administratif (une seule fois)"
      : mode === "payment"
      ? "Justificatif de paiement / Reçu"
      : "Dossier administratif (F02.4)");

  const [docs, setDocs] = useState<EnrollmentDocItem[]>(initialDocuments);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [docType, setDocType] = useState(allowedDocTypes[0]?.value || "certificat_scolarite");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadingFileName, setUploadingFileName] = useState<string>("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploadResult, setUploadResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const reload = useCallback(async () => {
    setLoadingDocs(true);
    try {
      const list = await gatewayFetch<EnrollmentDocItem[]>(
        `/enrollments/${encodeURIComponent(enrollmentId)}/documents`,
        { token, timeoutMs: 4000 }
      );
      if (Array.isArray(list)) {
        setDocs(list);
      }
    } catch {
      // ignore
    } finally {
      setLoadingDocs(false);
    }
  }, [enrollmentId, token]);

  useEffect(() => {
    reload();
  }, [reload]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploadResult(null);
    setUploading(true);
    setUploadProgress(5);
    setUploadingFileName(file.name);
    try {
      const uploaded = await uploadFileWithProgress(file, "ecole-documents", token, (pct) => {
        setUploadProgress(pct);
      });
      await gatewayFetch(`/enrollments/${encodeURIComponent(enrollmentId)}/documents`, {
        method: "POST",
        token,
        body: JSON.stringify({
          docType,
          fileKey: uploaded.fileKey,
          fileName: file.name,
          actorId,
        }),
      });
      await reload();
      onChanged?.();
      setUploadResult({
        ok: true,
        message: `Accepté : "${file.name}" envoyé dans MinIO (ecole-documents) — en attente de validation admin.`,
      });
    } catch (err: any) {
      setUploadResult({
        ok: false,
        message: `Refusé : ${err?.message || "échec du téléversement."}`,
      });
      setError(err?.message || "Erreur lors du téléversement.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleReview = async (docId: string, status: "VALIDE" | "REFUSE") => {
    setError(null);
    let rejectionReason: string | undefined;
    if (status === "REFUSE") {
      const input = window.prompt("Motif du refus (obligatoire) :");
      if (!input || !input.trim()) return;
      rejectionReason = input.trim();
    }
    setBusyId(docId);
    try {
      await gatewayFetch(
        `/enrollments/${encodeURIComponent(enrollmentId)}/documents/${encodeURIComponent(docId)}/review`,
        {
          method: "PATCH",
          token,
          body: JSON.stringify({ status, rejectionReason, actorId }),
        }
      );
      await reload();
      onChanged?.();
    } catch (err: any) {
      setError(err?.message || "Impossible de mettre à jour la pièce.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (docId: string) => {
    if (!window.confirm("Supprimer cette pièce justificative ?")) return;
    setBusyId(docId);
    setError(null);
    try {
      const qs = actorId ? `?actorId=${encodeURIComponent(actorId)}` : "";
      await gatewayFetch(
        `/enrollments/${encodeURIComponent(enrollmentId)}/documents/${encodeURIComponent(docId)}${qs}`,
        { method: "DELETE", token }
      );
      await reload();
      onChanged?.();
    } catch (err: any) {
      setError(err?.message || "Impossible de supprimer la pièce.");
    } finally {
      setBusyId(null);
    }
  };

  const getTypeLabel = (t: string) => DOC_TYPES.find((d) => d.value === t)?.label || t;
  const visibleDocs = docs.filter((d) => {
    if (mode === "identity") return d.docType !== "recu_paiement";
    if (mode === "payment") return d.docType === "recu_paiement";
    return true;
  });

  return (
    <div className="rounded-2xl border border-navy/10 bg-slate-50/70 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-turquoise" />
          <span className="text-xs font-black text-navy uppercase tracking-wide">
            {panelTitle}
          </span>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-navy/10 text-navy/70">
            {visibleDocs.length} pièce{visibleDocs.length > 1 ? "s" : ""}
          </span>
          {loadingDocs && <Loader2 className="w-3.5 h-3.5 animate-spin text-turquoise" />}
        </div>
      </div>

      {/* Barre de progression en direct */}
      {uploading && (
        <div className="bg-white border border-turquoise/30 rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-bold text-navy">
            <span className="truncate">Téléversement : {uploadingFileName}</span>
            <span className="text-teal-dark shrink-0">{uploadProgress}%</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-turquoise transition-all duration-150"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Badge / toggle résultat immédiat (Accepté / Refusé) */}
      {uploadResult && !uploading && (
        <div
          className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[11px] font-bold ${
            uploadResult.ok
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            {uploadResult.ok ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span className="truncate">{uploadResult.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setUploadResult(null)}
            className="text-[10px] underline shrink-0 cursor-pointer opacity-70 hover:opacity-100"
          >
            Fermer
          </button>
        </div>
      )}

      {error && !uploadResult && (
        <div className="text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
          {error}
        </div>
      )}

      {canUpload && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-white border border-navy/10 rounded-xl p-2.5">
          <select
            value={docType}
            onChange={(e) => setDocType(e.target.value)}
            className="px-3 py-2 rounded-lg bg-blue-vlight/60 border border-navy/10 text-xs font-bold text-navy outline-none cursor-pointer"
          >
            {allowedDocTypes.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>
          <label className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-turquoise hover:bg-teal-dark text-white text-xs font-black cursor-pointer transition-all">
            {uploading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Envoi en cours ({uploadProgress}%)...</span>
              </>
            ) : (
              <>
                <Upload className="w-3.5 h-3.5" />
                <span>Déposer une pièce (PDF / Image)</span>
              </>
            )}
            <input
              type="file"
              accept=".pdf,image/*"
              className="hidden"
              disabled={uploading}
              onChange={handleFileUpload}
            />
          </label>
        </div>
      )}

      {visibleDocs.length === 0 ? (
        <p className="text-[11px] text-navy/50 italic py-1">
          {mode === "payment"
            ? "Aucun reçu de paiement déposé pour cette inscription."
            : "Aucune pièce justificative déposée pour ce dossier."}
        </p>
      ) : (
        <div className="space-y-2">
          {visibleDocs.map((doc) => {
            const effectiveStatus = doc.status || (doc.verified ? "VALIDE" : "EN_ATTENTE");
            const badge = STATUS_BADGE[effectiveStatus] || STATUS_BADGE.EN_ATTENTE;
            const fileUrl = resolveStorageUrl(doc.fileKey);
            return (
              <div
                key={doc.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white border border-navy/10 rounded-xl px-3 py-2.5"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-black text-navy truncate">
                      {getTypeLabel(doc.docType)}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${badge.cls}`}
                    >
                      {effectiveStatus === "VALIDE" ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : effectiveStatus === "REFUSE" ? (
                        <XCircle className="w-3 h-3" />
                      ) : (
                        <Clock className="w-3 h-3" />
                      )}
                      {badge.label}
                    </span>
                  </div>
                  <div className="text-[10px] text-navy/55 truncate">{doc.fileName}</div>
                  {doc.rejectionReason && (
                    <div className="text-[10px] font-bold text-rose-700">
                      Motif : {doc.rejectionReason}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {fileUrl && (
                    <a
                      href={fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-vlight hover:bg-blue-100 text-navy text-[10px] font-bold"
                    >
                      <ExternalLink className="w-3 h-3" />
                      Voir
                    </a>
                  )}
                  {canReview && effectiveStatus !== "VALIDE" && (
                    <button
                      type="button"
                      disabled={busyId === doc.id}
                      onClick={() => handleReview(doc.id, "VALIDE")}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black cursor-pointer disabled:opacity-50"
                    >
                      Valider
                    </button>
                  )}
                  {canReview && effectiveStatus !== "REFUSE" && (
                    <button
                      type="button"
                      disabled={busyId === doc.id}
                      onClick={() => handleReview(doc.id, "REFUSE")}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-black cursor-pointer disabled:opacity-50"
                    >
                      Refuser
                    </button>
                  )}
                  {canUpload && effectiveStatus !== "VALIDE" && (
                    <button
                      type="button"
                      disabled={busyId === doc.id}
                      onClick={() => handleDelete(doc.id)}
                      className="p-1.5 rounded-lg text-navy/40 hover:text-rose-600 hover:bg-rose-50 cursor-pointer disabled:opacity-50"
                      title="Supprimer cette pièce"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
