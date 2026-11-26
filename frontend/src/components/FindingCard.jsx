import React from 'react'
import { ShieldCheck, Sparkles } from 'lucide-react'

const SEV_STYLES = {
  critical: 'sev-critical',
  high:     'sev-high',
  medium:   'sev-medium',
  low:      'sev-low',
}
const DOT_STYLES = {
  critical: 'dot-critical',
  high:     'dot-high',
  medium:   'dot-medium',
  low:      'dot-low',
}
const CATEGORY_ICONS = {
  bug:         '🐛',
  security:    '🔒',
  performance: '⚡',
  style:       '✏️',
  syntax:      '⚠️',
}

export default function FindingCard({ finding, onClick, highlighted }) {
  const sevClass = SEV_STYLES[finding.severity] || 'sev-low'
  const dotClass = DOT_STYLES[finding.severity] || 'dot-low'

  return (
    <div
      className={`border rounded-card p-4 transition-all duration-150 ${sevClass} ${
        onClick ? 'cursor-pointer hover:shadow-card' : ''
      } ${highlighted ? 'ring-2 ring-accent ring-offset-1' : ''}`}
      onClick={onClick}
    >
      {/* Header row */}
      <div className="flex flex-wrap items-start gap-2 mb-2">
        <span className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${dotClass}`} />
        <span className="text-sm font-semibold flex-1 leading-snug">{finding.title}</span>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {finding.line && (
            <span className="text-xs font-mono bg-black/5 px-1.5 py-0.5 rounded">
              L{finding.line}
            </span>
          )}
          <span className="text-xs capitalize opacity-70">{finding.severity}</span>
          <span className="text-xs" title={finding.category}>{CATEGORY_ICONS[finding.category] || '📋'}</span>
        </div>
      </div>

      {/* Verification badge */}
      <div className="mb-2">
        {finding.verification === 'Verified' ? (
          <span className="badge-verified">
            <ShieldCheck size={10} /> Verified
          </span>
        ) : (
          <span className="badge-ai">
            <Sparkles size={10} /> AI suggestion
          </span>
        )}
      </div>

      {/* Code snippet */}
      {finding.code_at_line && (
        <pre className="text-xs font-mono bg-black/5 rounded px-3 py-2 mb-2 overflow-x-auto">
          {finding.line && <span className="text-black/30 select-none mr-3">{finding.line}</span>}
          {finding.code_at_line}
        </pre>
      )}

      <p className="text-sm opacity-90 leading-relaxed">{finding.explanation}</p>

      {finding.suggested_fix && (
        <details className="mt-2">
          <summary className="text-xs font-medium cursor-pointer opacity-60 hover:opacity-100 select-none">
            Suggested fix ↓
          </summary>
          <pre className="text-xs font-mono bg-black/5 rounded px-3 py-2 mt-1.5 overflow-x-auto whitespace-pre-wrap">
            {finding.suggested_fix}
          </pre>
        </details>
      )}
    </div>
  )
}
