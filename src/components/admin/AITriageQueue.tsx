import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Brain,
  Building2,
  CheckCircle,
  AlertTriangle,
  ShieldAlert,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { issuesApi } from '@/services/api';
import { matchDepartment } from '@/services/routing';
import { notifyIssueStatusChange } from '@/services/notificationEvents';
import type { Issue, Department } from '@/types';
import PriorityBadge from '@/components/ai/PriorityBadge';
import toast from 'react-hot-toast';

interface AITriageQueueProps {
  issues: Issue[];
  departments: Department[];
  onRefresh: () => void;
  adminUserId?: string;
}

export default function AITriageQueue({
  issues,
  departments,
  onRefresh,
  adminUserId,
}: AITriageQueueProps) {
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [selectedDept, setSelectedDept] = useState<Record<string, string>>({});

  const handleVerify = async (issue: Issue) => {
    try {
      await issuesApi.updateStatus(issue.id, 'verified', adminUserId, 'Verified by admin');
      await notifyIssueStatusChange(
        { id: issue.id, title: issue.title, user_id: issue.user_id },
        'verified'
      );
      toast.success('Issue verified');
      onRefresh();
    } catch {
      toast.error('Failed to verify issue');
    }
  };

  const handleAssign = async (issue: Issue) => {
    const deptId =
      selectedDept[issue.id] ||
      matchDepartment(issue.ai_department_recommendation, issue.category, departments)?.id;

    if (!deptId) {
      toast.error('Select a department first');
      return;
    }

    setAssigningId(issue.id);
    try {
      const dept = departments.find((d) => d.id === deptId);
      await issuesApi.assignToDepartment(
        issue.id,
        deptId,
        adminUserId,
        `Assigned to ${dept?.name || 'department'}`
      );
      await notifyIssueStatusChange(
        { id: issue.id, title: issue.title, user_id: issue.user_id },
        'assigned',
        `Assigned to ${dept?.name}`
      );
      toast.success(`Assigned to ${dept?.name}`);
      onRefresh();
    } catch {
      toast.error('Failed to assign department');
    } finally {
      setAssigningId(null);
    }
  };

  if (issues.length === 0) {
    return (
      <div className="p-10 text-center">
        <CheckCircle className="w-14 h-14 mx-auto text-green-500 mb-4" />
        <p className="text-lg font-medium text-neutral-900 dark:text-white">Queue is clear</p>
        <p className="text-sm text-neutral-500 mt-1">No issues need triage right now.</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-neutral-200 dark:divide-neutral-700">
      {issues.map((issue) => {
        const suggestedDept = matchDepartment(
          issue.ai_department_recommendation,
          issue.category,
          departments
        );
        const defaultDeptId = selectedDept[issue.id] || suggestedDept?.id || '';

        return (
          <div
            key={issue.id}
            className={`p-5 transition-colors ${
              issue.ai_is_spam
                ? 'bg-red-50/50 dark:bg-red-900/10'
                : issue.priority_score >= 75
                  ? 'bg-orange-50/30 dark:bg-orange-900/10'
                  : ''
            }`}
          >
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex gap-4 flex-1 min-w-0">
                {issue.images && issue.images.length > 0 ? (
                  <img
                    src={issue.images[0].image_url}
                    alt={issue.title}
                    className="w-24 h-24 object-cover rounded-xl flex-shrink-0 ring-2 ring-neutral-200 dark:ring-neutral-700"
                  />
                ) : (
                  <div className="w-24 h-24 bg-neutral-100 dark:bg-neutral-800 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Brain className="w-8 h-8 text-neutral-400" />
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <PriorityBadge score={issue.priority_score} size="sm" />
                    {issue.ai_is_spam && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold rounded-full bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300">
                        <ShieldAlert className="w-3 h-3" />
                        Spam Risk
                      </span>
                    )}
                    <span className="badge badge-neutral text-xs">
                      {issue.category.replace(/_/g, ' ')}
                    </span>
                    <span className="badge badge-warning text-xs">{issue.severity}</span>
                  </div>

                  <Link
                    to={`/issues/${issue.id}`}
                    className="font-semibold text-neutral-900 dark:text-white hover:text-primary-600 line-clamp-1"
                  >
                    {issue.title}
                  </Link>

                  {issue.ai_summary && (
                    <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1 line-clamp-2">
                      <Brain className="w-3.5 h-3.5 inline mr-1 text-purple-500" />
                      {issue.ai_summary}
                    </p>
                  )}

                  {issue.ai_department_recommendation && (
                    <div className="flex items-center gap-2 mt-2 text-sm">
                      <Building2 className="w-4 h-4 text-purple-500 flex-shrink-0" />
                      <span className="text-neutral-500">AI suggests:</span>
                      <span className="font-medium text-purple-700 dark:text-purple-300">
                        {issue.ai_department_recommendation}
                      </span>
                      {suggestedDept && (
                        <span className="text-green-600 dark:text-green-400 text-xs">
                          → matched {suggestedDept.name}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-col gap-2 lg:w-56 flex-shrink-0">
                <select
                  value={defaultDeptId}
                  onChange={(e) =>
                    setSelectedDept((prev) => ({ ...prev, [issue.id]: e.target.value }))
                  }
                  className="select text-sm"
                >
                  <option value="">Select department</option>
                  {departments.map((dept) => (
                    <option key={dept.id} value={dept.id}>
                      {dept.name}
                      {suggestedDept?.id === dept.id ? ' (AI match)' : ''}
                    </option>
                  ))}
                </select>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleVerify(issue)}
                    className="btn btn-secondary btn-sm flex-1"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Verify
                  </button>
                  <button
                    onClick={() => handleAssign(issue)}
                    disabled={assigningId === issue.id}
                    className="btn btn-primary btn-sm flex-1"
                  >
                    {assigningId === issue.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <ArrowRight className="w-4 h-4" />
                        Assign
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
