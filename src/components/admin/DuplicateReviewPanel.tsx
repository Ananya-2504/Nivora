import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Copy, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { duplicateReportsApi, issuesApi } from '@/services/api';
import { notifyIssueStatusChange } from '@/services/notificationEvents';
import toast from 'react-hot-toast';

interface PendingDuplicate {
  id: string;
  issue_id: string;
  duplicate_of_id: string;
  status: string;
  issue?: { id: string; title: string; user_id: string | null };
  duplicate_of?: { id: string; title: string; user_id: string | null };
  reported_by?: { id: string; full_name: string | null };
}

interface DuplicateReviewPanelProps {
  onRefresh?: () => void;
}

export default function DuplicateReviewPanel({ onRefresh }: DuplicateReviewPanelProps) {
  const [reports, setReports] = useState<PendingDuplicate[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    try {
      const data = await duplicateReportsApi.getPending();
      setReports(data || []);
    } catch {
      console.error('Failed to load duplicate reports');
    } finally {
      setLoading(false);
    }
  };

  const handleReview = async (
    report: PendingDuplicate,
    status: 'confirmed' | 'rejected'
  ) => {
    setUpdatingId(report.id);
    try {
      await duplicateReportsApi.updateStatus(report.id, status);
      if (status === 'confirmed') {
        await issuesApi.updateStatus(
          report.issue_id,
          'closed',
          undefined,
          'Confirmed as duplicate of another report'
        );
        if (report.issue?.user_id) {
          await notifyIssueStatusChange(
            {
              id: report.issue_id,
              title: report.issue.title,
              user_id: report.issue.user_id,
            },
            'closed',
            'Marked as duplicate of another report'
          );
        }
      }
      toast.success(status === 'confirmed' ? 'Duplicate confirmed' : 'Report rejected');
      loadReports();
      onRefresh?.();
    } catch {
      toast.error('Failed to update duplicate report');
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return <div className="p-6 text-center text-neutral-500">Loading duplicates...</div>;
  }

  if (reports.length === 0) {
    return (
      <div className="p-6 text-center text-neutral-500">
        <Copy className="w-8 h-8 mx-auto mb-2 opacity-50" />
        No pending duplicate reports
      </div>
    );
  }

  return (
    <div className="divide-y divide-neutral-200 dark:divide-neutral-700">
      {reports.map((report) => (
        <div key={report.id} className="p-4">
          <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-2">
            <span className="font-medium text-neutral-900 dark:text-white">
              {report.reported_by?.full_name || 'Someone'}
            </span>{' '}
            says this is a duplicate:
          </p>
          <div className="grid sm:grid-cols-2 gap-3 mb-3">
            <Link
              to={`/issues/${report.issue_id}`}
              className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800 text-sm hover:underline"
            >
              <span className="text-xs text-red-600 font-medium">Duplicate</span>
              <p className="font-medium text-neutral-900 dark:text-white line-clamp-2">
                {report.issue?.title || report.issue_id}
              </p>
            </Link>
            <Link
              to={`/issues/${report.duplicate_of_id}`}
              className="p-3 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-100 dark:border-green-800 text-sm hover:underline"
            >
              <span className="text-xs text-green-600 font-medium">Original</span>
              <p className="font-medium text-neutral-900 dark:text-white line-clamp-2">
                {report.duplicate_of?.title || report.duplicate_of_id}
              </p>
            </Link>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => handleReview(report, 'confirmed')}
              disabled={updatingId === report.id}
              className="btn btn-primary btn-sm"
            >
              {updatingId === report.id ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" />
                  Confirm
                </>
              )}
            </button>
            <button
              onClick={() => handleReview(report, 'rejected')}
              disabled={updatingId === report.id}
              className="btn btn-secondary btn-sm"
            >
              <XCircle className="w-4 h-4" />
              Reject
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
