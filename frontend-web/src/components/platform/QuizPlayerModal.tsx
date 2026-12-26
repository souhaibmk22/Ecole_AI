"use client";

import { useState } from "react";
import { X, CheckCircle2, XCircle, Loader2, Award, Sparkles, HelpCircle } from "lucide-react";

interface QuizPlayerModalProps {
  assignment: any;
  onClose: () => void;
  onSubmit: (answers: Record<string, number>) => Promise<{
    success: boolean;
    error?: string;
    submission?: any;
  }>;
}

export default function QuizPlayerModal({ assignment, onClose, onSubmit }: QuizPlayerModalProps) {
  const questions: any[] = Array.isArray(assignment?.questions) ? assignment.questions : [];
  const existingBreakdown: any[] | null =
    assignment?.mySubmission?.answers?.breakdown &&
    Array.isArray(assignment.mySubmission.answers.breakdown)
      ? assignment.mySubmission.answers.breakdown
      : null;

  const [selections, setSelections] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    grade: number;
    maxPoints: number;
    feedback?: string;
    breakdown: any[];
  } | null>(
    existingBreakdown
      ? {
          grade: Number(assignment.mySubmission.grade ?? 0),
          maxPoints: Number(assignment.maxPoints || 20),
          feedback: assignment.mySubmission.feedback || "",
          breakdown: existingBreakdown,
        }
      : null
  );

  const isTrueFalse = assignment?.assignmentType === "TRUE_FALSE";
  const answeredCount = questions.filter((q) => selections[q.id] !== undefined).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (answeredCount < questions.length) {
      alert("Veuillez répondre à toutes les questions avant de valider.");
      return;
    }
    setSubmitting(true);
    const res = await onSubmit(selections);
    setSubmitting(false);

    if (!res.success) {
      alert(res.error || "Erreur lors de l'envoi du questionnaire.");
      return;
    }

    const sub = res.submission;
    if (sub) {
      setResult({
        grade: Number(sub.grade ?? 0),
        maxPoints: Number(assignment.maxPoints || 20),
        feedback: sub.feedback || "",
        breakdown: Array.isArray(sub.answers?.breakdown) ? sub.answers.breakdown : [],
      });
    } else {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-navy/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl border border-navy/10 my-auto space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-teal-dark text-[11px] font-black uppercase tracking-wider mb-1.5 border border-teal-200/70">
              <HelpCircle className="w-3.5 h-3.5 text-turquoise" />
              {isTrueFalse ? "Vrai / Faux Auto-corrigé" : "QCM Auto-corrigé"}
            </div>
            <h3 className="text-xl font-black text-navy">{assignment?.title}</h3>
            {assignment?.description && (
              <p className="text-xs text-navy/60 mt-1">{assignment.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-navy/40 hover:text-navy hover:bg-navy/5 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {result ? (
          <div className="space-y-4">
            <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl p-5 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-black uppercase text-emerald-700">
                  <Sparkles className="w-4 h-4" />
                  Résultat instantané
                </div>
                <div className="text-sm font-bold text-navy">{result.feedback}</div>
              </div>
              <div className="bg-white rounded-2xl px-4 py-3 border border-emerald-200 text-center shrink-0 shadow-xs">
                <div className="text-2xl font-black text-emerald-700">
                  {result.grade}
                  <span className="text-sm text-navy/40">/{result.maxPoints}</span>
                </div>
                <div className="text-[10px] font-bold text-emerald-600 uppercase flex items-center gap-1 justify-center">
                  <Award className="w-3 h-3" /> Auto-noté
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {result.breakdown.map((b, idx) => (
                <div
                  key={b.questionId || idx}
                  className={`rounded-2xl p-4 border space-y-2 ${
                    b.isCorrect
                      ? "bg-emerald-50/50 border-emerald-200"
                      : "bg-red-50/50 border-red-200"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs font-black text-navy">
                      {idx + 1}. {b.prompt}
                    </div>
                    {b.isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                    )}
                  </div>
                  <div className="text-[11px] space-y-1">
                    <div className={b.isCorrect ? "text-emerald-700 font-bold" : "text-red-700 font-bold"}>
                      Votre réponse :{" "}
                      {b.selectedIndex >= 0 && b.options?.[b.selectedIndex]
                        ? b.options[b.selectedIndex]
                        : "Aucune"}
                    </div>
                    {!b.isCorrect && (
                      <div className="text-emerald-700 font-bold">
                        Bonne réponse : {b.options?.[b.correctIndex]}
                      </div>
                    )}
                    {b.explanation && (
                      <div className="text-navy/70 bg-white/70 rounded-xl px-3 py-1.5 border border-navy/5">
                        💡 {b.explanation}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 bg-navy hover:bg-navy/90 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {questions.map((q, idx) => (
              <div
                key={q.id || idx}
                className="bg-slate-50 rounded-2xl p-4 border border-navy/10 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-bold text-navy">
                    {idx + 1}. {q.prompt}
                  </div>
                  <span className="text-[10px] font-black text-navy/50 bg-white px-2 py-0.5 rounded-full border border-navy/10 shrink-0">
                    {q.points || 1} pt{(q.points || 1) > 1 ? "s" : ""}
                  </span>
                </div>

                <div className={isTrueFalse ? "grid grid-cols-2 gap-2" : "space-y-2"}>
                  {(q.options || []).map((opt: string, optIdx: number) => {
                    const selected = selections[q.id] === optIdx;
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => setSelections((prev) => ({ ...prev, [q.id]: optIdx }))}
                        className={`w-full text-left px-4 py-2.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-2 cursor-pointer ${
                          selected
                            ? "bg-turquoise/15 border-turquoise text-teal-dark shadow-xs"
                            : "bg-white border-navy/10 text-navy/80 hover:border-navy/30"
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center ${
                            selected ? "border-turquoise bg-turquoise" : "border-navy/25"
                          }`}
                        >
                          {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="flex items-center justify-between gap-3 pt-3 border-t border-navy/10">
              <span className="text-xs font-bold text-navy/50">
                {answeredCount} / {questions.length} question{questions.length > 1 ? "s" : ""} répondue{answeredCount > 1 ? "s" : ""}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-navy/60 hover:text-navy cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting || answeredCount < questions.length}
                  className="bg-orange hover:bg-orange/90 text-white font-black text-xs px-6 py-2.5 rounded-xl shadow-md transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Correction...</span>
                    </>
                  ) : (
                    <span>Valider &amp; voir ma note</span>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
