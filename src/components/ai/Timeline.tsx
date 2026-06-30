import { Clock, CheckCircle, AlertCircle, PlayCircle, Flag, XCircle } from 'lucide-react';
import type { IssueTimeline, IssueStatus } from '@/types';

interface TimelineProps {
  timeline: IssueTimeline[];
  currentStatus: IssueStatus;
}

export default function Timeline({ timeline, currentStatus }: TimelineProps) {
  const statusOrder: IssueStatus[] = ['reported', 'verified', 'assigned', 'in_progress', 'resolved', 'closed'];

  const getStatusIcon = (status: IssueStatus) => {
    switch (status) {
      case 'reported':
        return Clock;
      case 'verified':
        return CheckCircle;
      case 'assigned':
        return AlertCircle;
      case 'in_progress':
        return PlayCircle;
      case 'resolved':
        return Flag;
      case 'closed':
        return XCircle;
    }
  };

  const getStatusColor = (status: IssueStatus) => {
    switch (status) {
      case 'reported':
        return 'bg-gray-500';
      case 'verified':
        return 'bg-blue-500';
      case 'assigned':
        return 'bg-purple-500';
      case 'in_progress':
        return 'bg-orange-500';
      case 'resolved':
        return 'bg-green-500';
      case 'closed':
        return 'bg-gray-400';
    }
  };

  const getStatusLabel = (status: IssueStatus) => {
    switch (status) {
      case 'reported':
        return 'Reported';
      case 'verified':
        return 'Verified';
      case 'assigned':
        return 'Assigned';
      case 'in_progress':
        return 'In Progress';
      case 'resolved':
        return 'Resolved';
      case 'closed':
        return 'Closed';
    }
  };

  const currentStatusIndex = statusOrder.indexOf(currentStatus);

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">Status Timeline</h3>

      {/* Timeline Visualization */}
      <div className="relative">
        {/* Progress Line */}
        <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200 dark:bg-gray-700" />
        
        {/* Progress Fill */}
        <div
          className="absolute left-4 top-0 w-0.5 bg-blue-500 transition-all duration-500"
          style={{ height: `${(currentStatusIndex / (statusOrder.length - 1)) * 100}%` }}
        />

        {/* Status Nodes */}
        <div className="space-y-6">
          {statusOrder.map((status, idx) => {
            const StatusIcon = getStatusIcon(status);
            const isCompleted = idx <= currentStatusIndex;
            const isCurrent = status === currentStatus;
            const timelineEvent = timeline.find(t => t.status === status);

            return (
              <div key={status} className="relative flex items-start gap-4">
                {/* Status Icon */}
                <div
                  className={`relative z-10 flex items-center justify-center w-8 h-8 rounded-full border-2 transition-all duration-300 ${
                    isCompleted
                      ? `${getStatusColor(status)} border-transparent text-white`
                      : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-400'
                  }`}
                >
                  <StatusIcon className="w-4 h-4" />
                </div>

                {/* Status Info */}
                <div className="flex-1 pt-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-medium ${
                        isCurrent
                          ? 'text-blue-600 dark:text-blue-400'
                          : isCompleted
                          ? 'text-gray-900 dark:text-white'
                          : 'text-gray-400'
                      }`}
                    >
                      {getStatusLabel(status)}
                    </span>
                    {isCurrent && (
                      <span className="px-2 py-0.5 text-xs bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 rounded-full">
                        Current
                      </span>
                    )}
                  </div>

                  {timelineEvent && (
                    <div className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                      <div className="flex items-center gap-2">
                        <Clock className="w-3 h-3" />
                        <span>{new Date(timelineEvent.created_at).toLocaleString()}</span>
                      </div>
                      {timelineEvent.note && (
                        <p className="mt-1 text-gray-500 dark:text-gray-500">{timelineEvent.note}</p>
                      )}
                      {timelineEvent.profiles && (
                        <div className="mt-1 text-xs text-gray-400">
                          by {timelineEvent.profiles.full_name || 'Unknown'}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
