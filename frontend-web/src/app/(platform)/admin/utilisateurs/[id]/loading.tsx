import { Loader2 } from "lucide-react";

export default function UserDossierLoading() {
  return (
    <div className="space-y-6 animate-pulse w-full">
      <div className="bg-white rounded-3xl border border-navy/10 p-6 sm:p-8 shadow-sm flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-slate-200" />
          <div className="space-y-2">
            <div className="h-6 w-52 bg-slate-200 rounded-lg" />
            <div className="h-4 w-72 bg-slate-100 rounded-md" />
          </div>
        </div>
        <div className="inline-flex items-center gap-2 text-xs font-bold text-teal-dark bg-teal-50 px-4 py-2 rounded-xl border border-teal-200/70">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Chargement du dossier...</span>
        </div>
      </div>

      <div className="h-12 w-full max-w-xl bg-white rounded-2xl border border-navy/10" />

      <div className="bg-white rounded-3xl border border-navy/10 p-6 sm:p-8 shadow-sm space-y-4">
        <div className="h-5 w-48 bg-slate-200 rounded-md" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-12 bg-slate-100 rounded-xl" />
          <div className="h-12 bg-slate-100 rounded-xl" />
          <div className="h-12 bg-slate-100 rounded-xl" />
          <div className="h-12 bg-slate-100 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
