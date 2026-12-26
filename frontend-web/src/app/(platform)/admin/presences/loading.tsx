import { UserCheck, Loader2 } from "lucide-react";

export default function AdminPresencesLoading() {
  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header Skeleton */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-turquoise/10 text-teal-dark text-xs font-bold uppercase tracking-wider">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-turquoise" />
            <span>Chargement des Émargements...</span>
          </div>
          <div className="h-9 w-80 bg-navy/10 rounded-2xl animate-pulse" />
          <div className="h-4 w-96 bg-navy/5 rounded-xl animate-pulse" />
        </div>
        <div className="h-10 w-36 bg-navy/10 rounded-xl animate-pulse" />
      </div>

      {/* Metrics Banner Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="bg-white rounded-3xl p-6 border border-navy/5 shadow-2xs space-y-3"
          >
            <div className="h-3 w-32 bg-navy/10 rounded-lg animate-pulse" />
            <div className="h-8 w-20 bg-navy/15 rounded-xl animate-pulse" />
            <div className="h-3 w-40 bg-navy/5 rounded-lg animate-pulse" />
          </div>
        ))}
      </div>

      {/* Filters Bar Skeleton */}
      <div className="bg-white rounded-3xl p-5 border border-navy/5 shadow-2xs space-y-4">
        <div className="h-10 w-full max-w-md bg-blue-vlight/80 rounded-2xl animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-navy/5">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="space-y-1.5">
              <div className="h-2.5 w-20 bg-navy/10 rounded animate-pulse" />
              <div className="h-9 w-full bg-blue-vlight/80 rounded-xl animate-pulse" />
            </div>
          ))}
        </div>
      </div>

      {/* Sessions Table Skeleton */}
      <div className="bg-white rounded-3xl border border-navy/5 shadow-2xs overflow-hidden">
        <div className="p-4 bg-blue-vlight/60 border-b border-navy/5 flex items-center justify-between">
          <div className="h-4 w-48 bg-navy/10 rounded-lg animate-pulse" />
          <div className="flex items-center gap-2 text-xs font-bold text-teal-dark">
            <Loader2 className="w-4 h-4 animate-spin text-turquoise" />
            <span>Récupération des sessions en direct...</span>
          </div>
        </div>

        <div className="divide-y divide-navy/5">
          {[1, 2, 3, 4, 5].map((row) => (
            <div key={row} className="p-5 flex items-center justify-between gap-4">
              <div className="space-y-2 flex-1">
                <div className="h-4 w-60 bg-navy/15 rounded-lg animate-pulse" />
                <div className="h-3 w-40 bg-navy/5 rounded-lg animate-pulse" />
              </div>
              <div className="h-4 w-28 bg-navy/10 rounded-lg animate-pulse hidden md:block" />
              <div className="h-4 w-32 bg-navy/10 rounded-lg animate-pulse hidden sm:block" />
              <div className="h-6 w-24 bg-teal-50 rounded-full animate-pulse" />
              <div className="h-8 w-24 bg-navy/10 rounded-xl animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
