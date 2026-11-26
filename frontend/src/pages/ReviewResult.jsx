import { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import {
  ArrowLeft, Trash2, RefreshCw, ShieldCheck, Sparkles,
  AlertTriangle, Loader2, ChevronDown,
} from 'lucide-react';
import { getReview, deleteReview, retryAiReview } from '../api';
import ScoreRing from '../components/ScoreRing';
import FindingCard from '../components/FindingCard';
import ProgressSteps from '../components/ProgressSteps';

const IN_PROGRESS_STATUSES = new Set(['pending', 'validating', 'analyzing', 'ai_review', 'verifying']);
const POLL_INTERVAL_MS = 2000;
const POLL_TIMEOUT_MS = 120000;

const SEVERITY_ORDER = { critical: 0, high: 1, medium: 2, low: 3 };

const SEVERITY_COLORS = {
  critical: 'text-red-600 bg-red-50 border-red-200',
  high: 'text-orange-600 bg-orange-50 border-orange-200',
  medium: 'text-amber-600 bg-amber-50 border-amber-200',
  low: 'text-blue-600 bg-blue-50 border-blue-200',
};

function statusLabel(status) {
  const map = {
    completed: 'Complete',
    partial: 'Partial review',
    failed: 'Failed',
    pending: 'Pending',
    validating: 'Validating',
    analyzing: 'Analyzing',
    ai_review: 'AI Review',
    verifying: 'Verifying',
  };
  return map[status] || status;
}

export default function ReviewResult() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [review, setReview] = useState(null);
  const [findings, setFindings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [timedOut, setTimedOut] = useState(false);

  const [severityFilter, setSeverityFilter] = useState('all');
  const [verifyFilter, setVerifyFilter] = useState('all');
  const [activeLine, setActiveLine] = useState(null);

  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const decorationsRef = useRef([]);
  const highlightTimeoutRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const data = await getReview(id);
      setReview(data || null);
      setFindings(Array.isArray(data?.findings) ? data.findings : []);
      setError('');
    } catch (e) {
      setError(e.message || 'Could not load review.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  // Poll every 2s while review is still in progress, stopping after 2 minutes
  useEffect(() => {
    if (!review || !IN_PROGRESS_STATUSES.has(review.status) || timedOut) return;
    const startedAt = Date.now();
    const interval = setInterval(async () => {
      if (Date.now() - startedAt >= POLL_TIMEOUT_MS) {
        clearInterval(interval);
        setTimedOut(true);
        return;
      }
      try {
        const data = await getReview(id);
        setReview(data || null);
        setFindings(Array.isArray(data?.findings) ? data.findings : []);
        if (!data || !IN_PROGRESS_STATUSES.has(data.status)) {
          clearInterval(interval);
        }
      } catch (e) {
        clearInterval(interval);
        setError(e.message || 'Could not refresh review status.');
      }
    }, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [id, review, timedOut]);

  // Apply decorations whenever findings change or editor mounts
  const applyDecorations = useCallback(() => {
    if (!editorRef.current || !monacoRef.current) return;
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    const lines = [...new Set(findings.map((f) => f.line).filter(Boolean))];
    const newDecorations = lines.map((line) => ({
      range: new monaco.Range(line, 1, line, 1),
      options: {
        isWholeLine: true,
        className: 'finding-line-bg',
        glyphMarginClassName: 'finding-glyph',
        overviewRuler: { color: '#0F766E44', position: monaco.editor.OverviewRulerLane.Left },
      },
    }));
    decorationsRef.current = editor.deltaDecorations(decorationsRef.current, newDecorations);
  }, [findings]);

  function handleEditorMount(editor, monaco) {
    editorRef.current = editor;
    monacoRef.current = monaco;
    applyDecorations();
  }

  useEffect(() => { applyDecorations(); }, [applyDecorations]);

  function scrollToLine(line) {
    if (!editorRef.current || !line) return;
    setActiveLine(line);
    editorRef.current.revealLineInCenter(line);

    // Temporary highlight decoration
    if (monacoRef.current) {
      const tempDec = editorRef.current.deltaDecorations([], [{
        range: new monacoRef.current.Range(line, 1, line, 1),
        options: { isWholeLine: true, className: 'finding-line-active' },
      }]);
      clearTimeout(highlightTimeoutRef.current);
      highlightTimeoutRef.current = setTimeout(() => {
        editorRef.current?.deltaDecorations(tempDec, []);
        setActiveLine(null);
      }, 2000);
    }
  }

  async function handleDelete() {
    if (!window.confirm('Delete this review? This cannot be undone.')) return;
    setDeleting(true);
    try {
      await deleteReview(id);
      navigate('/home');
    } catch (e) {
      setError('Delete failed: ' + (e.message || 'Unknown error'));
      setDeleting(false);
    }
  }

  async function handleRetry() {
    setRetrying(true);
    setError('');
    try {
      await retryAiReview(id);
      setLoading(true);
      await load();
    } catch (e) {
      setError('Retry failed: ' + (e.message || 'Unknown error'));
    } finally {
      setRetrying(false);
    }
  }

  const filtered = findings
    .filter((f) => severityFilter === 'all' || f.severity === severityFilter)
    .filter((f) => {
      const isVerified = f.verification === 'Verified';
      if (verifyFilter === 'verified') return isVerified;
      if (verifyFilter === 'ai') return !isVerified;
      return true;
    })
    .sort((a, b) => (SEVERITY_ORDER[a.severity] ?? 9) - (SEVERITY_ORDER[b.severity] ?? 9));

  const verifiedCount = findings.filter((f) => f.verification === 'Verified').length;
  const aiCount = findings.filter((f) => f.verification !== 'Verified').length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-accent animate-spin" />
      </div>
    );
  }

  if (error && !review) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="card p-8 text-center">
          <AlertTriangle className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <p className="text-red-600 font-medium">{error}</p>
          <Link to="/home" className="btn btn-secondary mt-4 inline-flex items-center gap-2">
            <ArrowLeft className="w-4 h-4" /> Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const isInProgress = review && IN_PROGRESS_STATUSES.has(review.status);
  if (isInProgress) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/home" className="btn btn-ghost flex items-center gap-1.5 text-text-muted hover:text-text">
            <ArrowLeft className="w-4 h-4" />
            Dashboard
          </Link>
        </div>
        {timedOut ? (
          <div className="card p-8 text-center space-y-4">
            <AlertTriangle className="w-10 h-10 text-amber-600 mx-auto" />
            <h2 className="text-lg font-semibold text-text">Review is taking longer than expected</h2>
            <p className="text-sm text-text-muted">
              The review did not finish within 2 minutes. You can retry checking or re-run the AI review.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                className="btn btn-secondary flex items-center gap-2"
                onClick={() => { setTimedOut(false); load(); }}
              >
                <RefreshCw className="w-4 h-4" />
                Check again
              </button>
              <button
                className="btn btn-primary flex items-center gap-2"
                onClick={handleRetry}
                disabled={retrying}
              >
                {retrying ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                Retry AI review
              </button>
            </div>
          </div>
        ) : (
          <div className="card p-8 space-y-4">
            <div className="flex items-center gap-3">
              <Loader2 className="w-6 h-6 text-accent animate-spin flex-shrink-0" />
              <div>
                <h2 className="text-lg font-semibold text-text">{review?.title || 'Code Review'}</h2>
                <p className="text-sm text-text-muted">Review in progress — checking every 2 seconds…</p>
              </div>
            </div>
            <ProgressSteps currentStep={review.status === 'pending' ? 'validating' : review.status} />
          </div>
        )}
      </div>
    );
  }

  const isPartial = review?.status === 'partial';
  const isFailed = review?.status === 'failed';

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Breadcrumb + Actions */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <Link to="/home" className="btn btn-ghost flex items-center gap-1.5 text-text-muted hover:text-text">
          <ArrowLeft className="w-4 h-4" />
          Dashboard
        </Link>
        <button
          className="btn btn-danger flex items-center gap-2"
          onClick={handleDelete}
          disabled={deleting}
        >
          {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
          Delete review
        </button>
      </div>

      {/* Title */}
      <div>
        <h1 className="text-xl font-bold text-text">{review?.title || 'Untitled Review'}</h1>
        {review?.created_at && (
          <p className="text-text-muted text-sm mt-0.5">
            {new Date(review.created_at).toLocaleString('en-US', {
              month: 'short', day: 'numeric', year: 'numeric',
              hour: '2-digit', minute: '2-digit',
            })}
          </p>
        )}
      </div>

      {/* Status banners */}
      {isPartial && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <span className="text-amber-800 text-sm font-medium">
              Partial review: static checks only. Gemini was unavailable.
            </span>
          </div>
          <button
            className="btn btn-secondary text-sm flex items-center gap-1.5"
            onClick={handleRetry}
            disabled={retrying}
          >
            {retrying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            Retry AI review
          </button>
        </div>
      )}
      {isFailed && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
          <span className="text-red-700 text-sm font-medium">
            Review failed. {review?.summary || 'An error occurred during analysis.'}
          </span>
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-red-700 text-sm">{error}</div>
      )}

      {/* Top summary bar */}
      <div className="card p-5 flex flex-col sm:flex-row items-start sm:items-center gap-5">
        {review?.score != null && (
          <ScoreRing score={review.score} size={80} hideLabel={isPartial} />
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap mb-2">
            <h2 className="font-semibold text-text">Summary</h2>
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
              isPartial ? 'bg-amber-100 text-amber-700' :
              isFailed ? 'bg-red-100 text-red-700' :
              'bg-accent/10 text-accent'
            }`}>
              {statusLabel(review?.status)}
            </span>
          </div>
          <p className="text-text-muted text-sm leading-relaxed mb-3">
            {review?.summary || 'No summary available.'}
          </p>
          <div className="flex flex-wrap gap-4 text-sm">
            <span className="text-text font-medium">{findings.length} findings total</span>
            <span className="flex items-center gap-1 text-accent">
              <ShieldCheck className="w-3.5 h-3.5" />
              {verifiedCount} Verified
            </span>
            <span className="flex items-center gap-1 text-text-muted">
              <Sparkles className="w-3.5 h-3.5" />
              {aiCount} AI suggestions
            </span>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="bg-accent/5 border border-accent/20 rounded-xl px-4 py-3 text-xs text-text-muted leading-relaxed">
        <span className="badge-verified mr-1">✓ Verified</span>
        — detected by Ruff or Bandit (static analysis tools), independently of the AI.{' '}
        <span className="badge-ai mx-1">✦ AI suggestion</span>
        — reported only by Gemini; worth checking but not tool-confirmed. Neither label means the code is proven correct overall.
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Findings panel (right on desktop, first on mobile) */}
        <div className="lg:col-span-2 space-y-4 order-1 lg:order-2">
          {/* Filters */}
          <div className="card p-4 flex flex-wrap gap-3">
            <div className="flex items-center gap-2 flex-1 min-w-[130px]">
              <label className="text-xs text-text-muted whitespace-nowrap">Severity</label>
              <div className="relative flex-1">
                <select
                  className="input py-1.5 pr-7 text-sm w-full appearance-none"
                  value={severityFilter}
                  onChange={(e) => setSeverityFilter(e.target.value)}
                >
                  <option value="all">All</option>
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
                <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted pointer-events-none" />
              </div>
            </div>
            <div className="flex items-center gap-2 flex-1 min-w-[130px]">
              <label className="text-xs text-text-muted whitespace-nowrap">Type</label>
              <div className="relative flex-1">
                <select
                  className="input py-1.5 pr-7 text-sm w-full appearance-none"
                  value={verifyFilter}
                  onChange={(e) => setVerifyFilter(e.target.value)}
                >
                  <option value="all">All</option>
                  <option value="verified">Verified only</option>
                  <option value="ai">AI suggestions only</option>
                </select>
                <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Findings list */}
          <div className="space-y-3">
            {filtered.length === 0 ? (
              <div className="card p-8 text-center text-text-muted text-sm">
                No findings match the current filters.
              </div>
            ) : (
              filtered.map((f, idx) => (
                <FindingCard
                  key={f.id ?? idx}
                  finding={f}
                  highlighted={activeLine === f.line}
                  onClick={() => scrollToLine(f.line)}
                />
              ))
            )}
          </div>
        </div>

        {/* Code editor (left on desktop, second on mobile) */}
        <div className="lg:col-span-3 order-2 lg:order-1">
          <div className="card overflow-hidden p-0 sticky top-6">
            <div className="border-b border-border px-4 py-2.5 flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-400" />
              <div className="w-3 h-3 rounded-full bg-amber-400" />
              <div className="w-3 h-3 rounded-full bg-green-400" />
              <span className="ml-2 text-xs text-text-muted font-mono">
                {review?.title?.endsWith('.py') ? review.title : 'review.py'}
              </span>
              <span className="ml-auto text-xs text-text-muted">
                Highlighted lines have findings
              </span>
            </div>
            <Editor
              height="600px"
              language="python"
              theme="vs"
              value={review?.code_snippet || ''}
              onMount={handleEditorMount}
              options={{
                readOnly: true,
                fontSize: 12,
                fontFamily: "'JetBrains Mono', monospace",
                minimap: { enabled: false },
                wordWrap: 'on',
                lineNumbers: 'on',
                scrollBeyondLastLine: false,
                padding: { top: 12, bottom: 12 },
                renderLineHighlight: 'line',
                glyphMargin: true,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
