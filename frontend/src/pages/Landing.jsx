import React from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import { ShieldCheck, Sparkles, ArrowRight, CheckCircle2, ChevronRight } from 'lucide-react'

// Static example review card — clearly labelled "Example"
function ExampleReviewCard() {
  const findings = [
    { sev: 'high',   ver: 'Verified',      icon: '🔒', text: 'B307: Use of eval() on user input' },
    { sev: 'low',    ver: 'Verified',      icon: '🔒', text: 'B105: Possible hardcoded password' },
    { sev: 'medium', ver: 'Verified',      icon: '🐛', text: 'E722: Bare except clause' },
    { sev: 'medium', ver: 'AI suggestion', icon: '⚡', text: 'Consider using enumerate()' },
  ]
  const sevColor = { high: 'text-orange-600', medium: 'text-amber-600', low: 'text-blue-600', critical: 'text-red-600' }

  return (
    <div className="card shadow-card-hover relative overflow-hidden">
      {/* Example badge */}
      <div className="absolute top-3 right-3 text-xs font-semibold bg-amber-100 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full">
        Example
      </div>

      {/* Header */}
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div>
          <p className="text-xs text-text-muted font-mono">auth_module.py</p>
          <p className="text-sm font-semibold text-text">Authentication Module</p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-amber-600">73</p>
          <p className="text-xs text-text-muted">/ 100</p>
        </div>
      </div>

      {/* Findings */}
      <div className="p-4 space-y-2.5">
        {findings.map((f, i) => (
          <div key={i} className="flex items-start gap-2.5 text-sm">
            <span className="mt-0.5 text-xs">{f.icon}</span>
            <div className="flex-1 min-w-0">
              <span className={`font-medium ${sevColor[f.sev]}`}>{f.sev} </span>
              <span className="text-text truncate">{f.text}</span>
            </div>
            {f.ver === 'Verified' ? (
              <span className="badge-verified flex-shrink-0"><ShieldCheck size={9} />Verified</span>
            ) : (
              <span className="badge-ai flex-shrink-0"><Sparkles size={9} />AI</span>
            )}
          </div>
        ))}
      </div>
      <p className="px-4 pb-3 text-xs text-text-muted">This is an example — not real data.</p>
    </div>
  )
}

export default function Landing() {
  const { user } = useAuth()

  return (
    <div className="min-h-screen flex flex-col bg-bg">
      {/* Navbar */}
      <nav className="bg-surface border-b border-border sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-accent rounded-lg flex items-center justify-center">
              <ShieldCheck size={16} className="text-white" />
            </div>
            <span className="font-bold text-base">ReviewBot</span>
          </div>
          <div className="flex items-center gap-2">
            {user ? (
              <Link to="/home" className="btn-primary btn-sm">Dashboard</Link>
            ) : (
              <>
                <Link to="/signin" className="btn-secondary btn-sm">Sign in</Link>
                <Link to="/signup" className="btn-primary btn-sm">Get started</Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero — two columns */}
      <section className="max-w-6xl mx-auto px-4 pt-20 pb-16 w-full">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left */}
          <div>
            <div className="inline-flex items-center gap-2 bg-accent-light text-accent-dark border border-accent-border rounded-full px-3 py-1 text-xs font-semibold mb-6">
              <ShieldCheck size={12} /> Static analysis + AI, every finding labelled by evidence
            </div>
            <h1 className="text-4xl sm:text-5xl font-extrabold leading-tight text-text mb-5">
              Catch bugs before<br />
              <span className="text-accent">they ship.</span>
            </h1>
            <p className="text-text-muted text-lg leading-relaxed mb-8 max-w-md">
              Paste Python code and get instant feedback from Ruff, Bandit and Gemini AI —
              every finding labelled as{' '}
              <span className="font-semibold text-accent">Verified</span> (tool-detected) or{' '}
              <span className="font-semibold text-violet-600">AI suggestion</span>.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/signup" className="btn-primary btn-lg">
                Get started free <ArrowRight size={16} />
              </Link>
              <a href="#how-it-works" className="btn-secondary btn-lg">
                See how it works
              </a>
            </div>
          </div>

          {/* Right — example card */}
          <div className="lg:pl-6">
            <ExampleReviewCard />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="bg-surface border-y border-border py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold text-center text-text mb-10">How it works</h2>
          <div className="grid sm:grid-cols-3 gap-6">
            {[
              { n: '1', title: 'Paste or upload', desc: 'Submit Python code via the editor or drag-and-drop a .py file.' },
              { n: '2', title: 'Automated analysis', desc: 'Ruff and Bandit scan your code. Gemini AI adds language-level insights.' },
              { n: '3', title: 'Labelled results', desc: 'Tool-detected issues are Verified. AI-only observations are marked as suggestions.' },
            ].map(s => (
              <div key={s.n} className="card p-5 flex gap-4">
                <div className="w-8 h-8 rounded-full bg-accent-light text-accent font-bold text-sm flex items-center justify-center flex-shrink-0">
                  {s.n}
                </div>
                <div>
                  <h3 className="font-semibold text-text mb-1">{s.title}</h3>
                  <p className="text-sm text-text-muted leading-relaxed">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold text-center text-text mb-10">What you get</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { icon: '🔎', t: 'Ruff analysis', d: 'Fast linting for bugs, unused imports and style issues.' },
              { icon: '🔒', t: 'Bandit security', d: 'Checks for hardcoded secrets, eval use and injection risks.' },
              { icon: '🤖', t: 'Gemini AI', d: 'Plain-language explanations and concrete suggested fixes.' },
              { icon: '🏷️', t: 'Evidence labels', d: 'Know whether each finding came from a tool or just the AI.' },
              { icon: '📊', t: 'Quality score', d: 'A single 0–100 score summarises the code quality at a glance.' },
              { icon: '📂', t: 'History', d: 'All past reviews saved to your account to track improvement.' },
            ].map(f => (
              <div key={f.t} className="card p-4">
                <div className="text-2xl mb-2">{f.icon}</div>
                <h3 className="font-semibold text-text mb-1 text-sm">{f.t}</h3>
                <p className="text-xs text-text-muted leading-relaxed">{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Verified vs AI explanation */}
      <section className="bg-accent-light border-y border-accent-border py-12 px-4">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-xl font-bold text-text mb-4">What do the labels mean?</h2>
          <div className="grid sm:grid-cols-2 gap-5">
            <div className="bg-surface rounded-card p-4 border border-accent-border">
              <div className="flex items-center gap-2 mb-2">
                <ShieldCheck size={16} className="text-accent" />
                <span className="font-semibold text-sm text-accent-dark">Verified</span>
              </div>
              <p className="text-sm text-text-muted">
                A static analysis tool (Ruff or Bandit) independently detected this issue. The AI may have added an explanation, but the detection is tool-based.
              </p>
            </div>
            <div className="bg-surface rounded-card p-4 border border-violet-200">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles size={16} className="text-violet-600" />
                <span className="font-semibold text-sm text-violet-700">AI suggestion</span>
              </div>
              <p className="text-sm text-text-muted">
                Only Gemini reported this finding. It's worth reviewing, but it was not independently confirmed by a static analysis tool. Neither label means the code is proven correct overall.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 text-center text-xs text-text-muted border-t border-border">
        ReviewBot — runs locally, no code sent to third parties except Gemini for AI review.
      </footer>
    </div>
  )
}
