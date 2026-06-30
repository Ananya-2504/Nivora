import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Wrench, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { issuesApi } from '@/services/api';
import { notifyIssueStatusChange } from '@/services/notificationEvents';
import type { Issue, IssueStatus } from '@/types';
import PriorityBadge from '@/components/ai/PriorityBadge';
import toast from 'react-hot-toast';

interface AdminResolveQueueProps {
  issues: Issue[];
  onRefresh: () => void;
  adminUserId?: string;
}

export default function AdminResolveQueue({
  issues,
  onRefresh,
  adminUserId,
}: AdminResolveQueueProps) {
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const handleStatus = async (
    issue: Issue,
    status: IssueStatus,
    note: string
  ) => {
    setUpdatingId(issue.id);
    try {
      await issuesApi.updateStatus(issue.id, status, adminUserId, note);
      await notifyIssueStatusChange(
        { id: issue.id, title: issue.title, user_id: issue.user_id },
        status,
        note
      );
      toast.success(`Marked as ${status.replace('_', ' ')}`);
      onRefresh();
    } catch {
      toast.error('Failed to update status');
    } finally {
      setUpdatingId(null);
    }
  };

  if (issues.length === 0) {
    return (
      <div className="p-8 text-center text-neutral-500">
        No active issues in progress.
      </div>
    );
  }

  return (
    <div className="divide-y divide-neutral-200 dark:divide-neutral-700">
      {issues.map((issue) => (
        <div key={issue.id} className="p-5">
          <div className="flex flex-col lg:flex-row gap-4 lg:items-center">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <PriorityBadge score={issue.priority_score} size="sm" />
                <span className="badge badge-primary text-xs">{issue.status.replace('_', ' ')}</span>
                {issue.departments && (
                  <span className="text-xs text-neutral-500">{issue.departments.name}</span>
                )}
              </div>
              <Link
                to={`/issues/${issue.id}`}
                className="font-semibold text-neutral-900 dark:text-white hover:text-primary-600"
              >
                {issue.title}
              </Link>
            </div>

            <div className="flex flex-wrap gap-2">
              {issue.status === 'assigned' && (
                <button
                  onClick={() => handleStatus(issue, 'in_progress', 'Work has started on this issue')}
                  disabled={updatingId === issue.id}
                  className="btn btn-secondary btn-sm"
                >
                  {updatingId === issue.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Wrench className="w-4 h-4" />
                      Start Work
                    </>
                  )}
                </button>
              )}
              <button
                onClick={() => handleStatus(issue, 'resolved', 'This issue has been resolved')}
                disabled={updatingId === issue.id}
                className="btn btn-primary btn-sm"
              >
                <CheckCircle className="w-4 h-4" />
                Resolve
              </button>
              <button
                onClick={() => handleStatus(issue, 'closed', 'Issue closed')}
                disabled={updatingId === issue.id}
                className="btn btn-secondary btn-sm"
              >
                <XCircle className="w-4 h-4" />
                Close
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
