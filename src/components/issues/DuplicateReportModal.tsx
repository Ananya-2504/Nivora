import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { X, Search, MapPin, Loader2 } from 'lucide-react';
import { issuesApi, duplicateReportsApi } from '@/services/api';
import { notifyDuplicateReport } from '@/services/notificationEvents';
import { filterByRadius } from '@/utils/geo';
import type { Issue } from '@/types';
import toast from 'react-hot-toast';

interface DuplicateReportModalProps {
  issue: Issue;
  userId: string;
  reporterName: string;
  onClose: () => void;
  onSuccess: () => void;
}

export default function DuplicateReportModal({
  issue,
  userId,
  reporterName,
  onClose,
  onSuccess,
}: DuplicateReportModalProps) {
  const [search, setSearch] = useState('');
  const [candidates, setCandidates] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadCandidates();
  }, []);

  const loadCandidates = async () => {
    setLoading(true);
    try {
      const all = await issuesApi.getAll({ limit: 100 });
      let filtered = (all || []).filter((i) => i.id !== issue.id);

      if (issue.latitude && issue.longitude) {
        filtered = filterByRadius(filtered, issue.latitude, issue.longitude, 1);
      }

      setCandidates(filtered);
    } catch {
      toast.error('Failed to load nearby issues');
    } finally {
      setLoading(false);
    }
  };

  const displayed = candidates.filter(
    (i) =>
      !search ||
      i.title.toLowerCase().includes(search.toLowerCase()) ||
      (i.description && i.description.toLowerCase().includes(search.toLowerCase()))
  );

  const handleReport = async (duplicateOfId: string, duplicateOf: Issue) => {
    setSubmitting(true);
    try {
      await duplicateReportsApi.create(issue.id, duplicateOfId, userId);
      await notifyDuplicateReport(
        duplicateOf.user_id,
        duplicateOf.title,
        issue.id,
        reporterName
      );
      toast.success('Duplicate report submitted');
      onSuccess();
      onClose();
    } catch {
      toast.error('Failed to submit duplicate report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white dark:bg-neutral-900 rounded-2xl shadow-xl w-full max-w-lg max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-neutral-200 dark:border-neutral-700">
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">
            Report as Duplicate
          </h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 border-b border-neutral-200 dark:border-neutral-700">
          <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-3">
            Select the original issue this duplicates:
          </p>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search nearby issues..."
              className="input pl-10 text-sm"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-2">
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-primary-600" />
            </div>
          ) : displayed.length === 0 ? (
            <p className="text-center text-neutral-500 py-8">No nearby issues found</p>
          ) : (
            displayed.slice(0, 20).map((candidate) => (
              <button
                key={candidate.id}
                onClick={() => handleReport(candidate.id, candidate)}
                disabled={submitting}
                className="w-full text-left p-3 rounded-xl border border-neutral-200 dark:border-neutral-700 hover:border-primary-500 hover:bg-primary-50/50 dark:hover:bg-primary-900/10 transition-colors"
              >
                <p className="font-medium text-neutral-900 dark:text-white line-clamp-1">
                  {candidate.title}
                </p>
                <div className="flex items-center gap-2 mt-1 text-xs text-neutral-500">
                  <span className="badge badge-neutral">{candidate.status}</span>
                  {candidate.address && (
                    <span className="flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3" />
                      {candidate.address}
                    </span>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
