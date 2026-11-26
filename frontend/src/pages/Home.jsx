import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FileText, Flag, ShieldCheck, Plus, ChevronRight, Loader2 } from 'lucide-react';
import { listReviews, getStats } from '../api';

const STATUS_LABELS = {
  pending: 'Pending',
  validating: 'Validating',
  analyzing: 'Analyzing',
  ai_review: 'AI Review',
  verifying: 'Verifying',
  completed: 'Complete',
  partial: 'Partial',
  failed: 'Failed',
};

const STATUS_COLORS = {
  completed: 'bg-accent/10 text-accent',
  partial: 'bg-amber-50 text-amber-700',
  failed: 'bg-red-50 text-red-600',
  pending: 'bg-gray-100 text-text-muted',
  validating: 'bg-blue-50 text-blue-600',
  analyzing: 'bg-blue-50 text-blue-600',
  ai_review: 'bg-blue-50 text-blue-600',
  verifying: 'bg-blue-50 text-blue-600',
};

function scoreColor(score) {
  if (score >= 80) return 'text-accent font-semibold';
  if (score >= 60) return 'text-amber-600 font-semibold';
  if (score >= 40) return 'text-orange-600 font-semibold';
  return 'text-red-600 font-semibold';
}

function StatCard({ icon: Icon, label, value }) {
  return (
    <div className="card flex items-center gap-4 p-5">
      <div className="flex-shrink-0 w-11 h-11 rounded-xl bg-accent/10 flex items-center justify-center">
        <Icon className="w-5 h-5 text-accent" />
      </div>
      <div>
        <p className="text-sm text-text-muted">{label}</p>
        <p className="text-2xl font-bold text-text">{value ?? '—'}</p>
      </div>
    </div>
  );
}

export default function Home() {
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    async function load() {
      try {
        const [rv, st] = await Promise.all([listReviews(), getStats()]);
        setReviews(rv);
        setStats(st);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  function formatDate(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
    });
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-accent animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">Dashboard</h1>
          <p className="text-text-muted mt-0.5">Your code review history and stats.</p>
        </div>
        <Link to="/review/new" className="btn btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          New Review
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard icon={FileText} label="Reviews done" value={stats?.reviews_done ?? 0} />
        <StatCard icon={Flag} label="Issues found" value={stats?.issues_found ?? 0} />
        <StatCard icon={ShieldCheck} label="Verified issues" value={stats?.verified_issues ?? 0} />
      </div>

      {/* Reviews Table */}
      {reviews.length === 0 ? (
        <div className="card flex flex-col items-center justify-center py-20 text-center">
          <div className="w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center mb-4">
            <FileText className="w-8 h-8 text-accent" />
          </div>
          <h2 className="text-lg font-semibold text-text mb-2">No reviews yet</h2>
          <p className="text-text-muted mb-6 max-w-xs">
            Paste some Python code and get a detailed, verified review in seconds.
          </p>
          <Link to="/review/new" className="btn btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Start your first review
          </Link>
        </div>
      ) : (
        <div className="card overflow-hidden p-0">
          <div className="px-5 py-4 border-b border-border">
            <h2 className="font-semibold text-text">Past reviews</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-bg border-b border-border">
                  <th className="text-left px-5 py-3 font-medium text-text-muted">Title</th>
                  <th className="text-left px-4 py-3 font-medium text-text-muted hidden sm:table-cell">Date</th>
                  <th className="text-center px-4 py-3 font-medium text-text-muted hidden md:table-cell">Findings</th>
                  <th className="text-center px-4 py-3 font-medium text-text-muted">Score</th>
                  <th className="text-left px-4 py-3 font-medium text-text-muted">Status</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {reviews.map((r) => (
                  <tr
                    key={r.id}
                    className="border-b border-border last:border-0 hover:bg-bg/60 transition-colors cursor-pointer"
                    onClick={() => navigate(`/review/${r.id}`)}
                  >
                    <td className="px-5 py-3.5 font-medium text-text max-w-[200px] truncate">
                      {r.title || 'Untitled Review'}
                    </td>
                    <td className="px-4 py-3.5 text-text-muted hidden sm:table-cell whitespace-nowrap">
                      {formatDate(r.created_at)}
                    </td>
                    <td className="px-4 py-3.5 text-center hidden md:table-cell text-text-muted">
                      {r.finding_count ?? '—'}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      {r.score != null
                        ? <span className={scoreColor(r.score)}>{r.score}</span>
                        : <span className="text-text-muted">—</span>
                      }
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[r.status] || 'bg-gray-100 text-text-muted'}`}>
                        {STATUS_LABELS[r.status] || r.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <ChevronRight className="w-4 h-4 text-text-muted" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
