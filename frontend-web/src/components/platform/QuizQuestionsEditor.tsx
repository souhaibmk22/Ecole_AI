"use client";

import { Plus, Trash2, CheckCircle2, HelpCircle } from "lucide-react";

export interface QuizQuestionDraft {
  id: string;
  type: "QCM" | "TRUE_FALSE";
  prompt: string;
  options: string[];
  correctIndex: number;
  points: number;
  explanation?: string;
}

interface QuizQuestionsEditorProps {
  assignmentType: "FILE" | "QCM" | "TRUE_FALSE";
  onTypeChange: (nextType: "FILE" | "QCM" | "TRUE_FALSE") => void;
  questions: QuizQuestionDraft[];
  onChange: (next: QuizQuestionDraft[]) => void;
}

export function createEmptyQuestion(type: "QCM" | "TRUE_FALSE", index: number): QuizQuestionDraft {
  return {
    id: `q-${Date.now()}-${index}`,
    type,
    prompt: "",
    options: type === "TRUE_FALSE" ? ["Vrai", "Faux"] : ["", "", "", ""],
    correctIndex: 0,
    points: 5,
    explanation: "",
  };
}

export default function QuizQuestionsEditor({
  assignmentType,
  onTypeChange,
  questions,
  onChange,
}: QuizQuestionsEditorProps) {
  const handleAddQuestion = () => {
    const qType = assignmentType === "TRUE_FALSE" ? "TRUE_FALSE" : "QCM";
    onChange([...questions, createEmptyQuestion(qType, questions.length + 1)]);
  };

  const handleRemoveQuestion = (idx: number) => {
    onChange(questions.filter((_, i) => i !== idx));
  };

  const updateQuestion = (idx: number, patch: Partial<QuizQuestionDraft>) => {
    onChange(questions.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  };

  const updateOption = (qIdx: number, optIdx: number, value: string) => {
    const target = questions[qIdx];
    const nextOpts = target.options.map((o, i) => (i === optIdx ? value : o));
    updateQuestion(qIdx, { options: nextOpts });
  };

  return (
    <div className="space-y-4">
      {/* Sélecteur du type de devoir */}
      <div>
        <label className="block text-xs font-bold text-navy uppercase mb-1.5">
          Type d&apos;évaluation
        </label>
        <div className="grid grid-cols-3 gap-2 bg-blue-vlight/60 p-1 rounded-2xl border border-navy/10">
          {(
            [
              { value: "FILE", label: "Fichier / Copie" },
              { value: "QCM", label: "QCM Auto-corrigé" },
              { value: "TRUE_FALSE", label: "Vrai / Faux" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                onTypeChange(opt.value);
                if (opt.value === "QCM" || opt.value === "TRUE_FALSE") {
                  if (questions.length === 0) {
                    onChange([createEmptyQuestion(opt.value, 1)]);
                  } else {
                    onChange(
                      questions.map((q) => ({
                        ...q,
                        type: opt.value,
                        options:
                          opt.value === "TRUE_FALSE"
                            ? ["Vrai", "Faux"]
                            : q.options.length >= 2 && q.options[0] !== "Vrai"
                            ? q.options
                            : ["", "", "", ""],
                        correctIndex: opt.value === "TRUE_FALSE" ? Math.min(q.correctIndex, 1) : q.correctIndex,
                      }))
                    );
                  }
                }
              }}
              className={`py-2 px-2 rounded-xl text-[11px] font-black transition-all cursor-pointer ${
                assignmentType === opt.value
                  ? "bg-navy text-white shadow-sm"
                  : "text-navy/60 hover:text-navy"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Éditeur des questions auto-corrigées */}
      {(assignmentType === "QCM" || assignmentType === "TRUE_FALSE") && (
        <div className="bg-slate-50 border border-navy/10 rounded-2xl p-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-black text-navy">
              <HelpCircle className="w-4 h-4 text-turquoise" />
              <span>
                Questions ({questions.length}) — Correction automatique /20
              </span>
            </div>
            <button
              type="button"
              onClick={handleAddQuestion}
              className="px-3 py-1.5 bg-turquoise hover:bg-teal-dark text-white rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Ajouter une question
            </button>
          </div>

          <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
            {questions.map((q, qIdx) => (
              <div
                key={q.id}
                className="bg-white rounded-2xl p-3.5 border border-navy/10 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-black text-teal-dark bg-teal-50 px-2.5 py-0.5 rounded-full">
                    Question #{qIdx + 1}
                  </span>
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] font-bold text-navy/60 flex items-center gap-1">
                      Pts
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={q.points}
                        onChange={(e) => updateQuestion(qIdx, { points: Number(e.target.value) || 1 })}
                        className="w-12 px-1.5 py-1 bg-slate-50 border border-navy/15 rounded-lg text-[11px] font-bold text-navy text-center"
                      />
                    </label>
                    {questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveQuestion(qIdx)}
                        className="p-1 text-navy/40 hover:text-red-500 cursor-pointer"
                        title="Supprimer la question"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <input
                  type="text"
                  required
                  value={q.prompt}
                  onChange={(e) => updateQuestion(qIdx, { prompt: e.target.value })}
                  placeholder="Énoncé de la question..."
                  className="w-full px-3 py-2 bg-slate-50 border border-navy/15 rounded-xl text-xs font-medium text-navy focus:bg-white focus:border-turquoise outline-none"
                />

                {assignmentType === "TRUE_FALSE" ? (
                  <div className="grid grid-cols-2 gap-2">
                    {["Vrai", "Faux"].map((label, optIdx) => {
                      const selected = q.correctIndex === optIdx;
                      return (
                        <button
                          key={label}
                          type="button"
                          onClick={() => updateQuestion(qIdx, { correctIndex: optIdx })}
                          className={`py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                            selected
                              ? "bg-emerald-50 border-emerald-400 text-emerald-800"
                              : "bg-white border-navy/15 text-navy/60 hover:bg-slate-50"
                          }`}
                        >
                          {selected && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {q.options.map((opt, optIdx) => {
                      const isCorrect = q.correctIndex === optIdx;
                      return (
                        <div key={optIdx} className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateQuestion(qIdx, { correctIndex: optIdx })}
                            title="Marquer comme bonne réponse"
                            className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                              isCorrect
                                ? "bg-emerald-500 border-emerald-500 text-white"
                                : "border-navy/20 hover:border-emerald-400"
                            }`}
                          >
                            {isCorrect && <CheckCircle2 className="w-3.5 h-3.5" />}
                          </button>
                          <input
                            type="text"
                            required={optIdx < 2}
                            value={opt}
                            onChange={(e) => updateOption(qIdx, optIdx, e.target.value)}
                            placeholder={`Choix ${optIdx + 1}${optIdx >= 2 ? " (optionnel)" : ""}`}
                            className="flex-1 px-3 py-1.5 bg-slate-50 border border-navy/15 rounded-xl text-xs text-navy focus:bg-white focus:border-turquoise outline-none"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}

                <input
                  type="text"
                  value={q.explanation || ""}
                  onChange={(e) => updateQuestion(qIdx, { explanation: e.target.value })}
                  placeholder="Explication pédagogique affichée après correction (optionnel)"
                  className="w-full px-3 py-1.5 bg-amber-50/50 border border-amber-200/70 rounded-xl text-[11px] text-navy placeholder:text-navy/40 outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
