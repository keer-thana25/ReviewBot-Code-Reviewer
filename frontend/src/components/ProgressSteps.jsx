import React from 'react'
import { CheckCircle2, Loader2 } from 'lucide-react'

const STEPS = [
  { key: 'validating', label: 'Validating code', desc: 'Checking size and syntax' },
  { key: 'analyzing',  label: 'Static analysis', desc: 'Running Ruff and Bandit' },
  { key: 'ai_review',  label: 'AI review',       desc: 'Asking Gemini for insights' },
  { key: 'verifying',  label: 'Verifying',        desc: 'Cross-checking findings' },
  { key: 'completed',  label: 'Done',             desc: 'Saving results' },
]

export default function ProgressSteps({ currentStep }) {
  const idx = STEPS.findIndex(s => s.key === currentStep)

  return (
    <div className="card p-5 mb-6">
      <p className="text-sm font-semibold text-text mb-4">Running review…</p>
      <div className="space-y-3">
        {STEPS.map((step, i) => {
          const done   = i < idx
          const active = i === idx
          return (
            <div key={step.key} className="flex items-center gap-3">
              <div className="flex-shrink-0">
                {done ? (
                  <CheckCircle2 size={20} className="text-accent" />
                ) : active ? (
                  <Loader2 size={20} className="text-accent animate-spin" />
                ) : (
                  <div className="w-5 h-5 rounded-full border-2 border-border" />
                )}
              </div>
              <div>
                <p className={`text-sm font-medium ${active ? 'text-text' : done ? 'text-text-muted' : 'text-text-placeholder'}`}>
                  {step.label}
                </p>
                {active && (
                  <p className="text-xs text-text-muted">{step.desc}</p>
                )}
              </div>
            </div>
          )
        })}
      </div>
      <p className="text-xs text-text-muted mt-4 pt-4 border-t border-border">
        This may take 10–30 seconds while the AI reviews your code.
      </p>
    </div>
  )
}
