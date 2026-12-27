"use client";

import {
  FileText,
  Image as ImageIcon,
  Play,
  File,
  Download,
  Eye,
  ExternalLink,
} from "lucide-react";
import { detectFileType } from "./UniversalDocumentViewerModal";

interface AttachmentActionCardProps {
  url: string;
  fileName?: string;
  label?: string; // e.g. "Sujet & Énoncé officiel", "Ma copie déposée", "Corrigé Officiel", "Document de cours"
  onView: (url: string, fileName?: string, title?: string) => void;
  compact?: boolean;
  allowDownload?: boolean;
}

export function isRawFileName(fileName?: string): boolean {
  if (!fileName) return true;
  const name = fileName.toLowerCase().trim();
  return (
    name.startsWith("photo_") ||
    name.startsWith("photo") ||
    name.startsWith("capture_") ||
    name.startsWith("camera_") ||
    name.startsWith("gemini_") ||
    name.startsWith("gemini") ||
    name.startsWith("img_") ||
    name.startsWith("image_") ||
    name.startsWith("screenshot_") ||
    name.startsWith("scan_") ||
    name.startsWith("upload_") ||
    name.includes("generated_image") ||
    name.includes("generated") ||
    name.includes("blob") ||
    name === "document" ||
    name === "sujet_du_devoir" ||
    name === "ma_copie" ||
    name === "corrige_officiel" ||
    name === "fichier" ||
    /^\d{8,}/.test(fileName) ||
    /^[a-zA-Z0-9_-]{16,}/.test(fileName) ||
    /[a-f0-9]{8}-[a-f0-9]{4}/.test(fileName)
  );
}

export function formatCleanFileName(fileName?: string, label?: string): string {
  if (isRawFileName(fileName)) {
    return label || "Document";
  }
  return (fileName || "Document").replace(/_/g, " ");
}

export default function AttachmentActionCard({
  url,
  fileName = "Document",
  label,
  onView,
  compact = false,
  allowDownload = true,
}: AttachmentActionCardProps) {
  if (!url) return null;

  const fileType = detectFileType(url, fileName);
  const isRaw = isRawFileName(fileName);
  const displayTitle = isRaw ? (label || "Document") : fileName.replace(/_/g, " ");

  const getIcon = () => {
    switch (fileType) {
      case "image":
        return <ImageIcon className="w-4 h-4 text-orange" />;
      case "pdf":
        return <FileText className="w-4 h-4 text-rose-500" />;
      case "video":
        return <Play className="w-4 h-4 text-purple-600 fill-purple-600" />;
      case "doc":
        return <File className="w-4 h-4 text-blue-600" />;
      default:
        return <FileText className="w-4 h-4 text-turquoise" />;
    }
  };

  const getTypeBadge = () => {
    switch (fileType) {
      case "image":
        return "IMAGE";
      case "pdf":
        return "PDF";
      case "video":
        return "VIDÉO";
      case "doc":
        return "DOC";
      default:
        return "FICHIER";
    }
  };

  if (compact) {
    return (
      <div className="bg-blue-vlight/50 border border-navy/10 rounded-2xl p-2.5 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-xl bg-white border border-navy/10 flex items-center justify-center shrink-0 shadow-2xs">
            {getIcon()}
          </div>
          <div className="min-w-0">
            {label && !isRaw && (
              <span className="text-[10px] font-bold text-navy/60 block truncate">{label}</span>
            )}
            <span className="font-bold text-navy truncate block">{displayTitle}</span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onView(url, fileName, displayTitle)}
            className="p-1.5 px-2.5 bg-turquoise/15 hover:bg-turquoise text-teal-dark hover:text-white rounded-xl font-bold text-[11px] transition-all flex items-center gap-1 cursor-pointer"
            title="Consulter directement sur le site"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Voir</span>
          </button>
          {allowDownload && (
            <a
              href={url}
              download={displayTitle}
              target="_blank"
              rel="noreferrer"
              className="p-1.5 bg-navy/5 hover:bg-navy/10 text-navy rounded-xl transition-colors flex items-center justify-center cursor-pointer"
              title="Télécharger"
            >
              <Download className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-r from-blue-vlight/40 via-white to-blue-vlight/30 border border-navy/10 rounded-2xl p-3 sm:p-3.5 space-y-2.5 transition-all hover:border-turquoise/40 shadow-2xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-white border border-navy/10 flex items-center justify-center shrink-0 shadow-xs">
            {getIcon()}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-navy/5 text-navy/70">
                {getTypeBadge()}
              </span>
              {label && !isRaw && (
                <span className="text-[10px] font-bold text-teal-dark truncate">
                  {label}
                </span>
              )}
            </div>
            <h5 className="font-bold text-navy text-xs truncate max-w-[210px] sm:max-w-xs mt-0.5">
              {displayTitle}
            </h5>
          </div>
        </div>
      </div>

      <div className={`${allowDownload ? "grid grid-cols-2" : "grid grid-cols-1"} gap-2 pt-1 border-t border-navy/10`}>
        <button
          type="button"
          onClick={() => onView(url, fileName, displayTitle)}
          className="w-full py-2 px-3 rounded-xl bg-turquoise/15 hover:bg-turquoise text-teal-dark hover:text-white font-bold text-xs transition-all flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>{allowDownload ? "Voir en direct" : "Consulter en lecture seule"}</span>
        </button>

        {allowDownload && (
          <a
            href={url}
            download={displayTitle}
            target="_blank"
            rel="noreferrer"
            className="w-full py-2 px-3 rounded-xl bg-navy/5 hover:bg-navy/10 text-navy font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-navy/70" />
            <span>Télécharger</span>
          </a>
        )}
      </div>
    </div>
  );
}
