import React from 'react'

export default function ScoreRing({ score, size = 100, hideLabel = false }) {
  if (score == null) return null

  const radius = size * 0.37
  const circumference = 2 * Math.PI * radius
  const pct = Math.max(0, Math.min(100, score))
  const offset = circumference - (pct / 100) * circumference

  const color = hideLabel
    ? '#D97706'
    : pct >= 80 ? '#0F766E' : pct >= 60 ? '#D97706' : pct >= 40 ? '#EA580C' : '#DC2626'
  const label =
    pct >= 80 ? 'Good' : pct >= 60 ? 'Fair' : pct >= 40 ? 'Poor' : 'Critical'

  const cx = size / 2
  const sw = size * 0.1

  return (
    <div className="flex flex-col items-center gap-1 select-none">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={cx} cy={cx} r={radius} fill="none" stroke="#E4E7E2" strokeWidth={sw} />
        <circle
          cx={cx} cy={cx} r={radius}
          fill="none" stroke={color} strokeWidth={sw}
          strokeDasharray={circumference} strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${cx} ${cx})`}
          style={{ transition: 'stroke-dashoffset 0.6s ease' }}
        />
        <text x={cx} y={cx - 4} textAnchor="middle" fill="#17211D"
              fontSize={size * 0.22} fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
          {Math.round(pct)}
        </text>
        <text x={cx} y={cx + size * 0.14} textAnchor="middle" fill="#5F6B66"
              fontSize={size * 0.11} fontFamily="Plus Jakarta Sans, sans-serif">
          / 100
        </text>
      </svg>
      {!hideLabel && (
        <span className="text-xs font-semibold" style={{ color }}>{label}</span>
      )}
    </div>
  )
}
