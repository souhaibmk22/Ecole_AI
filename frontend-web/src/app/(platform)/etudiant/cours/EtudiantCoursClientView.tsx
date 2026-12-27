"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import {
  BookOpen,
  FileText,
  Video,
  Link2,
  Download,
  ExternalLink,
  Search,
  Sparkles,
  Calendar,
  AlertCircle,
  Play,
  FileDown,
  X,
  Lock,
  Loader2,
  ShieldAlert,
} from "lucide-react";
import { CourseMaterial, MaterialType, Profile } from "@/lib/types";
import { formatDa } from "@/lib/api";
import { fetchStudentMaterialsAction, unlockPaidMaterialAction, recordMaterialViewAction } from "./actions";
import UniversalDocumentViewerModal, { DocumentViewerItem } from "@/components/platform/UniversalDocumentViewerModal";
import AttachmentActionCard from "@/components/platform/AttachmentActionCard";

interface EtudiantCoursClientViewProps {
  student: Profile;
  initialMaterials: CourseMaterial[];
  hasClass: boolean;
  accessStatus?: string;
  accessReason?: string;
  classSubjects?: { id: string; name: string }[];
  initialSubjectFilter?: string;
}

export default function EtudiantCoursClientView({
  student,
  initialMaterials,
  hasClass,
  accessStatus,
  accessReason,
  classSubjects = [],
  initialSubjectFilter = "all",
}: EtudiantCoursClientViewProps) {
  const searchParams = useSearchParams();
  const urlSubject = searchParams.get("subject");

  const [materials, setMaterials] = useState<CourseMaterial[]>(initialMaterials);
  const [subjectsList, setSubjectsList] = useState<{ id: string; name: string }[]>(classSubjects);
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>(urlSubject || initialSubjectFilter);
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<"all" | MaterialType>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeDocumentViewer, setActiveDocumentViewer] = useState<DocumentViewerItem | null>(null);
  const [unlockingId, setUnlockingId] = useState<string | null>(null);
  const [unlockFeedback, setUnlockFeedback] = useState<string | null>(null);

  const isF026Blocked =
    !hasClass ||
    accessStatus === "NON_VALIDE_NON_AUTORISE" ||
    accessStatus === "VALIDE_NON_AUTORISE";

  const handleUnlockMaterial = async (mat: CourseMaterial) => {
    setUnlockingId(mat.id);
    setUnlockFeedback(null);
    const res = await unlockPaidMaterialAction(mat.id);
    if (res.success) {
      const refreshed = await fetchStudentMaterialsAction();
      if (refreshed.success && refreshed.data) {
        setMaterials(refreshed.data);
      }
      setUnlockFeedback(`Ressource « ${mat.title} » débloquée avec succès !`);
      setTimeout(() => setUnlockFeedback(null), 5000);
    } else {
      alert(res.error || "Impossible de débloquer cette ressource.");
    }
    setUnlockingId(null);
  };

  const openDocumentViewer = (url: string, fileName?: string, title?: string, materialId?: string) => {
    if (!url) return;
    if (materialId) {
      recordMaterialViewAction(materialId).catch(() => {});
    }
    setActiveDocumentViewer({
      url,
      fileName: fileName || "Support de cours",
      title: title || fileName || "Support de cours",
      subtitle: `${student.firstName || ""} ${student.lastName || ""} • Mes Cours`,
    });
  };

  // Synchroniser le filtre si le paramètre d'URL change en navigation client
  useEffect(() => {
    if (urlSubject) {
      setSelectedSubjectFilter(urlSubject);
    } else if (initialSubjectFilter) {
      setSelectedSubjectFilter(initialSubjectFilter);
    }
  }, [urlSubject, initialSubjectFilter]);

  // Revalidation au retour en ligne ou visibilité
  useEffect(() => {
    let hiddenSince = 0;

    const reloadMaterials = () => {
      fetchStudentMaterialsAction().then((res) => {
        if (res.success) {
          if (res.data) setMaterials(res.data);
          if (res.subjects && res.subjects.length > 0) setSubjectsList(res.subjects);
        }
      });
    };

    const handleOnline = reloadMaterials;
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        hiddenSince = Date.now();
      } else if (document.visibilityState === "visible") {
        if (Date.now() - hiddenSince > 120000) {
          reloadMaterials();
        }
      }
    };

    window.addEventListener("online", handleOnline);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("online", handleOnline);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  // Liste des matières à afficher dans les puces (matières de la classe ou déduites)
  const displaySubjects =
    subjectsList.length > 0
      ? subjectsList
      : classSubjects.length > 0
      ? classSubjects
      : Array.from(
          new Map(
            materials
              .filter((m) => m.subject)
              .map((m) => [m.subjectId, { id: m.subjectId, name: m.subject?.name || "Matière" }])
          ).values()
        );

  const activeSubjectObj = displaySubjects.find((s) => s.id === selectedSubjectFilter);

  const filteredMaterials = materials.filter((m) => {
    if (selectedSubjectFilter !== "all" && m.subjectId !== selectedSubjectFilter) return false;
    if (selectedTypeFilter !== "all" && m.materialType !== selectedTypeFilter) return false;
    if (
      searchQuery &&
      !m.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !m.subject?.name?.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-7">
      {/* Header Cartouche Propre & Solide */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 text-teal-dark text-xs font-black uppercase tracking-wider mb-2 border border-teal-200/60">
            <BookOpen className="w-3.5 h-3.5 text-turquoise" />
            Médiathèque &amp; Révisions
          </div>
          <h1 className="text-3xl font-black text-navy tracking-tight">
            {activeSubjectObj ? `Supports de Cours : ${activeSubjectObj.name}` : "Mes Supports de Cours & Documents"}
          </h1>
          <p className="text-sm text-navy/90 font-bold mt-1.5 max-w-2xl leading-relaxed">
            {activeSubjectObj
              ? `Retrouvez tous les polycopiés, fiches et vidéos partagés par votre professeur de ${activeSubjectObj.name}.`
              : "Téléchargez les fiches de cours en PDF, visionnez les vidéos explicatives et consultez les ressources partagées par vos professeurs."}
          </p>
        </div>

        {/* Barre de recherche */}
        <div className="relative max-w-xs w-full">
          <Search className="w-4 h-4 text-navy/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Rechercher un cours..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 hover:bg-white focus:bg-white border border-navy/15 rounded-2xl text-xs font-medium text-navy placeholder:text-navy/40 focus:border-turquoise outline-none shadow-2xs transition-all"
          />
        </div>
      </div>

      {/* Bannière de focus matière si filtrée */}
      {activeSubjectObj && (
        <div className="bg-[#f0fdfa] border-2 border-turquoise/30 rounded-2xl p-4 flex items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-turquoise/20 text-teal-dark flex items-center justify-center font-black">
              <BookOpen className="w-5 h-5 text-turquoise" />
            </div>
            <div>
              <div className="text-[10px] font-black uppercase text-teal-dark tracking-wider">
                Matière Sélectionnée
              </div>
              <div className="text-base font-black text-navy">{activeSubjectObj.name}</div>
            </div>
          </div>
          <button
            onClick={() => setSelectedSubjectFilter("all")}
            className="text-xs font-bold text-navy/70 hover:text-navy bg-white px-3.5 py-2 rounded-xl border border-navy/10 hover:border-navy/20 transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
          >
            <X className="w-3.5 h-3.5" />
            <span>Voir toutes les matières</span>
          </button>
        </div>
      )}

      {/* Sélecteur de matière moderne (Menu déroulant + chips matières actives) */}
      {displaySubjects.length > 0 && (
        <div className="bg-white rounded-2xl p-4 border border-navy/10 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-navy">
              <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-dark flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-black uppercase tracking-wider text-navy">
                  Filtrer par matière
                </div>
                <div className="text-[11px] text-navy/50 font-medium">
                  Sélectionnez une discipline pour accéder à ses cours
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-1 sm:max-w-xs">
              <select
                value={selectedSubjectFilter}
                onChange={(e) => setSelectedSubjectFilter(e.target.value)}
                className="w-full bg-slate-50 hover:bg-slate-100 focus:bg-white text-navy font-bold text-xs px-3.5 py-2.5 rounded-xl border border-navy/15 focus:border-turquoise focus:ring-2 focus:ring-turquoise/20 outline-none cursor-pointer transition-all shadow-2xs"
              >
                <option value="all">✨ Toutes les matières ({materials.length} supports)</option>
                {displaySubjects.map((sub) => {
                  const count = materials.filter((m) => m.subjectId === sub.id).length;
                  return (
                    <option key={sub.id} value={sub.id}>
                      {sub.name} ({count} support{count > 1 ? "s" : ""})
                    </option>
                  );
                })}
              </select>

              {selectedSubjectFilter !== "all" && (
                <button
                  type="button"
                  onClick={() => setSelectedSubjectFilter("all")}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-navy/70 hover:text-navy rounded-xl text-xs font-bold shrink-0 cursor-pointer flex items-center gap-1 transition-all"
                  title="Réinitialiser le filtre"
                >
                  <X className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Effacer</span>
                </button>
              )}
            </div>
          </div>

          {/* Raccourcis rapides : uniquement pour les matières ayant des supports de cours */}
          <div className="pt-2.5 border-t border-navy/5 flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-black uppercase text-navy/40 mr-1">Accès direct :</span>
            <button
              onClick={() => setSelectedSubjectFilter("all")}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                selectedSubjectFilter === "all"
                  ? "bg-navy text-white shadow-xs"
                  : "bg-slate-100 text-navy/70 hover:bg-slate-200"
              }`}
            >
              Toutes ({materials.length})
            </button>
            {displaySubjects
              .filter((sub) => materials.some((m) => m.subjectId === sub.id))
              .map((sub) => {
                const count = materials.filter((m) => m.subjectId === sub.id).length;
                return (
                  <button
                    key={sub.id}
                    onClick={() => setSelectedSubjectFilter(sub.id)}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                      selectedSubjectFilter === sub.id
                        ? "bg-turquoise text-white shadow-xs"
                        : "bg-slate-100 text-navy/70 hover:bg-turquoise/15 hover:text-teal-dark"
                    }`}
                  >
                    {sub.name} ({count})
                  </button>
                );
              })}
          </div>
        </div>
      )}

      {/* Filtres par format */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setSelectedTypeFilter("all")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
            selectedTypeFilter === "all"
              ? "bg-navy/90 text-white shadow-sm"
              : "bg-white text-navy/70 hover:bg-slate-50 border border-navy/10"
          }`}
        >
          Tous les formats
        </button>
        <button
          onClick={() => setSelectedTypeFilter("document")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
            selectedTypeFilter === "document"
              ? "bg-orange text-white shadow-sm"
              : "bg-white text-navy/70 hover:bg-slate-50 border border-navy/10"
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          Documents PDF ({materials.filter((m) => (selectedSubjectFilter === "all" || m.subjectId === selectedSubjectFilter) && m.materialType === "document").length})
        </button>
        <button
          onClick={() => setSelectedTypeFilter("video")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
            selectedTypeFilter === "video"
              ? "bg-purple-600 text-white shadow-sm"
              : "bg-white text-navy/70 hover:bg-slate-50 border border-navy/10"
          }`}
        >
          <Video className="w-3.5 h-3.5" />
          Vidéos ({materials.filter((m) => (selectedSubjectFilter === "all" || m.subjectId === selectedSubjectFilter) && m.materialType === "video").length})
        </button>
        <button
          onClick={() => setSelectedTypeFilter("link")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
            selectedTypeFilter === "link"
              ? "bg-turquoise text-white shadow-sm"
              : "bg-white text-navy/70 hover:bg-slate-50 border border-navy/10"
          }`}
        >
          <Link2 className="w-3.5 h-3.5" />
          Liens utiles ({materials.filter((m) => (selectedSubjectFilter === "all" || m.subjectId === selectedSubjectFilter) && m.materialType === "link").length})
        </button>
      </div>

      {unlockFeedback && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl px-4 py-3 text-xs font-bold flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-600" />
          <span>{unlockFeedback}</span>
        </div>
      )}

      {/* Liste des supports */}
      {isF026Blocked ? (
        <div
          data-testid="f026-blocked-banner"
          className="bg-white rounded-3xl p-10 text-center border-2 border-red-200 shadow-sm space-y-4"
        >
          <div className="w-16 h-16 rounded-3xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 text-red-700 text-[11px] font-black uppercase tracking-wider border border-red-200">
            <Lock className="w-3.5 h-3.5" />
            Accès Pédagogique Restreint (Règle F02.6)
          </div>
          <h3 className="text-xl font-black text-navy">
            {accessStatus === "VALIDE_NON_AUTORISE"
              ? "Paiement validé — Autorisation administrative en attente"
              : "Ressources pédagogiques bloquées"}
          </h3>
          <p className="text-sm text-navy/60 max-w-lg mx-auto leading-relaxed">
            {accessReason ||
              "Votre dossier d'inscription ou votre règlement n'est pas encore autorisé par l'administration scolaire. Veuillez régulariser votre situation auprès du secrétariat ou via l'espace Paiements Parent."}
          </p>
          {accessStatus && (
            <div className="text-xs font-mono font-bold text-red-700 bg-red-50/70 inline-block px-3 py-1.5 rounded-xl border border-red-200">
              Statut actuel : {accessStatus}
            </div>
          )}
        </div>
      ) : filteredMaterials.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-navy/5 shadow-sm space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-teal-50 text-teal-dark flex items-center justify-center mx-auto">
            <BookOpen className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold text-navy">
            {activeSubjectObj
              ? `Aucun support disponible en ${activeSubjectObj.name}`
              : "Aucun support de cours pour le moment"}
          </h3>
          <p className="text-sm text-navy/60 max-w-md mx-auto">
            {activeSubjectObj
              ? `Votre professeur d'${activeSubjectObj.name} n'a pas encore publié de polycopiés ou de vidéos. Ils apparaîtront ici dès leur mise en ligne.`
              : "Vos professeurs publieront ici vos polycopiés de cours, fiches de révision et ressources utiles."}
          </p>
          {selectedSubjectFilter !== "all" && (
            <button
              onClick={() => setSelectedSubjectFilter("all")}
              className="bg-navy text-white text-xs font-bold px-6 py-3 rounded-2xl hover:bg-navy/90 cursor-pointer shadow-md transition-all"
            >
              Afficher toutes les matières ({materials.length} supports)
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMaterials.map((mat) => {
            const createdAtObj = new Date(mat.createdAt);

            return (
              <div
                key={mat.id}
                className="bg-white rounded-3xl p-6 border border-navy/5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-[11px] font-black uppercase text-teal-dark bg-teal-50 px-2.5 py-0.5 rounded-full">
                      {mat.subject?.name || "Matière"}
                    </span>
                    <span className="text-xs text-navy/40 font-medium">
                      {createdAtObj.toLocaleDateString("fr-FR", {
                        day: "numeric",
                        month: "short",
                      })}
                    </span>
                  </div>

                  {/* Type Badge & Titre */}
                  <div className="flex items-start gap-2.5 mb-2">
                    <div className="p-2 rounded-xl bg-blue-vlight/60 text-navy shrink-0 mt-0.5">
                      {mat.materialType === "document" && <FileText className="w-4 h-4 text-orange" />}
                      {mat.materialType === "video" && <Video className="w-4 h-4 text-purple-600" />}
                      {mat.materialType === "link" && <Link2 className="w-4 h-4 text-turquoise" />}
                    </div>
                    <h3 className="font-black text-navy text-base leading-snug">
                      {mat.title}
                    </h3>
                  </div>

                  {mat.description && (
                    <p className="text-xs text-navy/60 line-clamp-3 leading-relaxed mb-4">
                      {mat.description}
                    </p>
                  )}

                  {mat.author && (
                    <div className="text-[11px] text-navy/40 font-medium">
                      Partagé par {mat.author.firstName} {mat.author.lastName}
                    </div>
                  )}
                </div>

                {/* Bouton d'action */}
                <div className="pt-3 border-t border-navy/5">
                  {mat.isLockedExtra ? (
                    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs font-bold text-amber-800">
                        <span className="flex items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5 text-amber-600" />
                          Option payante
                        </span>
                        <span className="font-black text-amber-900">
                          {formatDa(mat.extraPriceDa || 500)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleUnlockMaterial(mat)}
                        disabled={unlockingId === mat.id}
                        className="w-full bg-orange hover:bg-orange/90 text-white font-black text-xs py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm disabled:opacity-60"
                      >
                        {unlockingId === mat.id ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Déblocage...</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            <span>Débloquer ({formatDa(mat.extraPriceDa || 500)})</span>
                          </>
                        )}
                      </button>
                    </div>
                  ) : (
                    <>
                      {mat.materialType === "document" && mat.fileUrl && (
                        <AttachmentActionCard
                          url={mat.fileUrl}
                          fileName={mat.title}
                          label={mat.subject?.name || "Support de cours"}
                          onView={(u, fn, t) => openDocumentViewer(u, fn, t, mat.id)}
                          allowDownload={false}
                        />
                      )}

                      {mat.materialType === "video" && (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => openDocumentViewer(mat.externalUrl || mat.fileUrl || "", mat.title, mat.subject?.name, mat.id)}
                            className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                          >
                            <Play className="w-3.5 h-3.5 fill-white" />
                            <span>Lire la vidéo</span>
                          </button>
                          <a
                            href={mat.externalUrl || mat.fileUrl || "#"}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => recordMaterialViewAction(mat.id).catch(() => {})}
                            className="w-full bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold text-xs py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-purple-200"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Lien externe</span>
                          </a>
                        </div>
                      )}

                      {mat.materialType === "link" && mat.externalUrl && (
                        <a
                          href={mat.externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => recordMaterialViewAction(mat.id).catch(() => {})}
                          className="w-full bg-teal-50 hover:bg-teal-100 text-teal-dark font-bold text-xs py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer border border-turquoise/20"
                        >
                          <ExternalLink className="w-4 h-4 text-turquoise" />
                          <span>Ouvrir le Lien Web</span>
                        </a>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 📄 Visionneuse de document universelle (lecture seule élève) */}
      <UniversalDocumentViewerModal
        document={activeDocumentViewer}
        onClose={() => setActiveDocumentViewer(null)}
        allowDownload={false}
      />
    </div>
  );
}
