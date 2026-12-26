import { Loader2, Sparkles } from "lucide-react";

export default function PlatformGlobalLoading() {
  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Top Banner Indicator */}
      <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-navy/5 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-orange/10 flex items-center justify-center text-orange shrink-0">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
          <div>
            <div className="text-xs font-black text-navy uppercase tracking-wider flex items-center gap-1.5">
              <span>Mon École en Live</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
            </div>
            <p className="text-[11px] text-navy/50 font-medium">
              Chargement des données en cours...
            </p>
          </div>
        </div>

        <div className="h-4 w-28 bg-navy/10 rounded-lg animate-pulse hidden sm:block" />
      </div>

      {/* KPI Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="bg-white rounded-3xl p-6 border border-navy/5 shadow-2xs space-y-3"
          >
            <div className="h-3 w-28 bg-navy/10 rounded-lg animate-pulse" />
            <div className="h-8 w-24 bg-navy/15 rounded-xl animate-pulse" />
            <div className="h-3 w-36 bg-navy/5 rounded-lg animate-pulse" />
          </div>
        ))}
      </div>

      {/* Content Table/List Skeleton */}
      <div className="bg-white rounded-3xl border border-navy/5 shadow-2xs p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-navy/5">
          <div className="h-5 w-48 bg-navy/15 rounded-xl animate-pulse" />
          <div className="h-8 w-32 bg-navy/10 rounded-xl animate-pulse" />
        </div>
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="p-4 rounded-2xl bg-blue-vlight/40 border border-navy/5 flex items-center justify-between gap-4"
            >
              <div className="space-y-2 flex-1">
                <div className="h-4 w-1/3 bg-navy/15 rounded-lg animate-pulse" />
                <div className="h-3 w-1/4 bg-navy/5 rounded-lg animate-pulse" />
              </div>
              <div className="h-8 w-20 bg-navy/10 rounded-xl animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
