import { supabase } from '@/lib/supabase';
import type { LeaderboardEntry, LeaderboardPeriod, Profile } from '@/types';

const POINTS = {
  issueReported: 10,
  issueResolved: 25,
  comment: 2,
  verification: 5,
} as const;

interface UserStats {
  user_id: string;
  score: number;
  issues_reported: number;
  issues_resolved: number;
  comments_count: number;
  verifications_count: number;
}

function getPeriodSince(period: LeaderboardPeriod): Date | null {
  const now = Date.now();
  switch (period) {
    case 'weekly':
      return new Date(now - 7 * 24 * 60 * 60 * 1000);
    case 'monthly':
      return new Date(now - 30 * 24 * 60 * 60 * 1000);
    default:
      return null;
  }
}

function isOnOrAfter(dateStr: string | null | undefined, since: Date | null): boolean {
  if (!since) return true;
  if (!dateStr) return false;
  return new Date(dateStr) >= since;
}

function getOrCreate(map: Map<string, UserStats>, userId: string): UserStats {
  let entry = map.get(userId);
  if (!entry) {
    entry = {
      user_id: userId,
      score: 0,
      issues_reported: 0,
      issues_resolved: 0,
      comments_count: 0,
      verifications_count: 0,
    };
    map.set(userId, entry);
  }
  return entry;
}

export async function computeLeaderboard(
  period: LeaderboardPeriod = 'all_time',
  limit = 50
): Promise<LeaderboardEntry[]> {
  const since = getPeriodSince(period);

  const [issuesRes, commentsRes, verificationsRes] = await Promise.all([
    supabase
      .from('issues')
      .select('user_id, status, created_at, resolved_at, updated_at')
      .not('user_id', 'is', null),
    supabase.from('comments').select('user_id, created_at'),
    supabase
      .from('issue_verifications')
      .select('user_id, verification_type, created_at'),
  ]);

  if (issuesRes.error) throw issuesRes.error;
  if (commentsRes.error) throw commentsRes.error;
  if (verificationsRes.error) throw verificationsRes.error;

  const stats = new Map<string, UserStats>();

  for (const issue of issuesRes.data || []) {
    if (!issue.user_id) continue;
    if (!isOnOrAfter(issue.created_at, since)) continue;

    const entry = getOrCreate(stats, issue.user_id);
    entry.issues_reported += 1;
    entry.score += POINTS.issueReported;

    if (issue.status === 'resolved' || issue.status === 'closed') {
      const resolvedAt = issue.resolved_at || issue.updated_at;
      if (isOnOrAfter(resolvedAt, since)) {
        entry.issues_resolved += 1;
        entry.score += POINTS.issueResolved;
      }
    }
  }

  for (const comment of commentsRes.data || []) {
    if (!isOnOrAfter(comment.created_at, since)) continue;
    const entry = getOrCreate(stats, comment.user_id);
    entry.comments_count += 1;
    entry.score += POINTS.comment;
  }

  for (const verification of verificationsRes.data || []) {
    if (verification.verification_type !== 'verify') continue;
    if (!isOnOrAfter(verification.created_at, since)) continue;
    const entry = getOrCreate(stats, verification.user_id);
    entry.verifications_count += 1;
    entry.score += POINTS.verification;
  }

  const sorted = [...stats.values()]
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  if (sorted.length === 0) return [];

  const userIds = sorted.map((s) => s.user_id);
  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url, role')
    .in('id', userIds);

  if (profilesError) throw profilesError;

  const profileMap = new Map((profiles || []).map((p) => [p.id, p]));

  return sorted.map((entry, index) => ({
    id: entry.user_id,
    user_id: entry.user_id,
    score: entry.score,
    issues_reported: entry.issues_reported,
    issues_resolved: entry.issues_resolved,
    comments_count: entry.comments_count,
    verifications_count: entry.verifications_count,
    rank: index + 1,
    profiles: profileMap.get(entry.user_id) as Profile | undefined,
  }));
}

export async function getUserLeaderboardEntry(
  userId: string,
  period: LeaderboardPeriod = 'all_time'
): Promise<LeaderboardEntry | null> {
  const all = await computeLeaderboard(period, 10000);
  const entry = all.find((e) => e.user_id === userId);
  if (entry) return entry;

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url, role')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  if (!profile) return null;

  return {
    id: userId,
    user_id: userId,
    score: 0,
    issues_reported: 0,
    issues_resolved: 0,
    comments_count: 0,
    verifications_count: 0,
    rank: null,
    profiles: profile as Profile,
  };
}

export async function syncCurrentUserLeaderboard(userId: string): Promise<void> {
  const entry = await getUserLeaderboardEntry(userId, 'all_time');
  if (!entry) return;

  const row = {
    user_id: userId,
    score: entry.score,
    issues_reported: entry.issues_reported,
    issues_resolved: entry.issues_resolved,
    comments_count: entry.comments_count,
    verifications_count: entry.verifications_count,
  };

  const { data: existing } = await supabase
    .from('leaderboard')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle();

  if (existing) {
    await supabase.from('leaderboard').update(row).eq('user_id', userId);
  } else {
    await supabase.from('leaderboard').insert(row);
  }

  await supabase
    .from('profiles')
    .update({ contribution_score: entry.score })
    .eq('id', userId);
}
