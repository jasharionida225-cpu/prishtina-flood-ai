import { useState } from "react";
import { Button } from "@/components/ui/button";
import { BookOpen, X, CheckCircle2, ChevronDown, ChevronUp } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";

export function FloodGuidanceModal() {
  const [open, setOpen] = useState(false);
  const [expandedStep, setExpandedStep] = useState<number | null>(0);
  const { t } = useLanguage();

  const steps = t.guidance.steps;

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="gap-2 border-blue-500/40 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10"
      >
        <BookOpen className="h-4 w-4" />
        {t.map.whatToDo}
      </Button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-gradient-to-r from-blue-900/50 to-slate-900/50 shrink-0">
              <div>
                <h2 className="text-white font-bold text-lg">{t.guidance.title}</h2>
                <p className="text-blue-300/70 text-xs mt-0.5">{t.guidance.subtitle}</p>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="text-blue-300/70 hover:text-white transition-colors p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 px-5 py-4 space-y-2">
              {steps.map((step, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-white/10 bg-white/5 overflow-hidden"
                >
                  <button
                    onClick={() => setExpandedStep(expandedStep === i ? null : i)}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-white/5 transition-colors"
                  >
                    <span className="text-xl shrink-0">{step.icon}</span>
                    <div className="flex-1">
                      <span className="text-xs text-blue-400/60 font-medium">{t.guidance.step} {i + 1}</span>
                      <p className="text-sm text-white font-semibold leading-tight">{step.title}</p>
                    </div>
                    {expandedStep === i ? (
                      <ChevronUp className="h-4 w-4 text-blue-400/60 shrink-0" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-blue-400/60 shrink-0" />
                    )}
                  </button>

                  {expandedStep === i && (
                    <div className="px-4 pb-4 space-y-2">
                      {step.details.map((detail, j) => (
                        <div key={j} className="flex items-start gap-2.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-cyan-400 mt-0.5 shrink-0" />
                          <p className="text-sm text-blue-100/80 leading-relaxed">{detail}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="shrink-0 px-5 py-4 border-t border-white/10 bg-slate-900/80">
              <div className="flex items-center justify-between">
                <p className="text-xs text-blue-300/50">
                  {t.guidance.emergencyNum}: <strong className="text-white">112</strong>
                </p>
                <Button
                  onClick={() => setOpen(false)}
                  className="bg-gradient-to-r from-cyan-500 to-blue-600 text-white border-0 text-sm"
                >
                  {t.guidance.understand}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
