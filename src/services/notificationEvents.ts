import { notificationsApi } from '@/services/api';
import type { NotificationType } from '@/types';

export async function notifyUser(
  userId: string | null | undefined,
  type: NotificationType,
  title: string,
  message: string,
  data?: Record<string, unknown>
) {
  if (!userId) return;
  try {
    await notificationsApi.create(userId, type, title, message, data);
  } catch (error) {
    console.error('Failed to send notification:', error);
  }
}

const STATUS_LABELS: Record<string, string> = {
  reported: 'Reported',
  verified: 'Verified',
  assigned: 'Assigned to a department',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  closed: 'Closed',
};

export async function notifyIssueStatusChange(
  issue: { id: string; title: string; user_id: string | null },
  newStatus: string,
  note?: string
) {
  const label = STATUS_LABELS[newStatus] || newStatus.replace('_', ' ');
  await notifyUser(
    issue.user_id,
    'status_change',
    'Issue status updated',
    `Your report "${issue.title}" is now: ${label}.${note ? ` ${note}` : ''}`,
    { issue_id: issue.id, status: newStatus }
  );
}

export async function notifyNewComment(
  issue: { id: string; title: string; user_id: string | null },
  commenterId: string,
  commenterName: string
) {
  if (issue.user_id === commenterId) return;
  await notifyUser(
    issue.user_id,
    'comment',
    'New comment on your issue',
    `${commenterName} commented on "${issue.title}"`,
    { issue_id: issue.id }
  );
}

export async function notifyVerification(
  issue: { id: string; title: string; user_id: string | null },
  verifierId: string,
  verifierName: string,
  type: 'verify' | 'disagree'
) {
  if (issue.user_id === verifierId) return;
  await notifyUser(
    issue.user_id,
    'verification',
    type === 'verify' ? 'Issue verified' : 'Verification disagreement',
    type === 'verify'
      ? `${verifierName} verified your report "${issue.title}"`
      : `Someone disagreed with "${issue.title}"`,
    { issue_id: issue.id, verificationType: type }
  );
}

export async function notifyDuplicateReport(
  originalOwnerId: string | null,
  issueTitle: string,
  duplicateIssueId: string,
  reporterName: string
) {
  await notifyUser(
    originalOwnerId,
    'issue_duplicate',
    'Duplicate report flagged',
    `${reporterName} flagged a report as a duplicate of "${issueTitle}"`,
    { issue_id: duplicateIssueId }
  );
}
