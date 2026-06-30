import { supabase } from '@/lib/supabase';
import {
  computeLeaderboard,
  getUserLeaderboardEntry,
  syncCurrentUserLeaderboard,
} from '@/services/leaderboard';
import type { Issue, IssueImage, IssueVideo, Comment, Vote, Bookmark, Notification, IssueTimeline, Profile, Department, LeaderboardEntry, IssueVerification, LeaderboardPeriod } from '@/types';

export const issuesApi = {
  async getAll(filters?: {
    category?: string;
    status?: string;
    severity?: string;
    search?: string;
    userId?: string;
    sortBy?: 'newest' | 'oldest' | 'upvotes' | 'views' | 'priority';
    limit?: number;
    offset?: number;
  }) {
    let query = supabase
      .from('issues')
      .select(`
        *,
        profiles:user_id (id, full_name, avatar_url, role),
        departments:department_id (id, name),
        images:issue_images (id, image_url, is_primary),
        votes (vote_type)
      `);

    if (filters?.sortBy === 'oldest') {
      query = query.order('created_at', { ascending: true });
    } else if (filters?.sortBy === 'views') {
      query = query.order('view_count', { ascending: false });
    } else if (filters?.sortBy === 'priority') {
      query = query.order('priority_score', { ascending: false });
    } else {
      query = query.order('created_at', { ascending: false });
    }

    if (filters?.category) {
      query = query.eq('category', filters.category);
    }
    if (filters?.status) {
      query = query.eq('status', filters.status);
    }
    if (filters?.severity) {
      query = query.eq('severity', filters.severity);
    }
    if (filters?.search) {
      query = query.or(`title.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
    }
    if (filters?.userId) {
      query = query.eq('user_id', filters.userId);
    }
    if (filters?.limit) {
      query = query.limit(filters.limit);
    }
    if (filters?.offset) {
      query = query.range(filters.offset, filters.offset + (filters.limit || 10) - 1);
    }

    const { data, error } = await query;
    if (error) throw error;

    let results = data?.map(issue => ({
      ...issue,
      upvotes: issue.votes?.filter((v: Vote) => v.vote_type === 1).length || 0,
      downvotes: issue.votes?.filter((v: Vote) => v.vote_type === -1).length || 0,
    })) || [];

    if (filters?.sortBy === 'upvotes') {
      results = results.sort((a, b) => (b.upvotes || 0) - (a.upvotes || 0));
    }

    return results;
  },

  async getActiveIssues(limit = 30) {
    const { data, error } = await supabase
      .from('issues')
      .select(`
        *,
        profiles:user_id (id, full_name, avatar_url, role),
        departments:department_id (id, name),
        images:issue_images (id, image_url, is_primary)
      `)
      .in('status', ['assigned', 'in_progress'])
      .order('priority_score', { ascending: false })
      .order('updated_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data;
  },

  async updateStatus(
    issueId: string,
    status: Issue['status'],
    userId?: string,
    note?: string
  ) {
    const updates: Partial<Issue> = { status };
    if (status === 'resolved') {
      updates.resolved_at = new Date().toISOString();
    }

    const { data, error } = await supabase
      .from('issues')
      .update(updates)
      .eq('id', issueId)
      .select(`*, departments:department_id (id, name)`)
      .single();

    if (error) throw error;

    await this.addTimelineEvent(
      issueId,
      status,
      note || `Status updated to ${status.replace('_', ' ')}`,
      userId
    );

    if (
      data.user_id &&
      (status === 'resolved' || status === 'closed')
    ) {
      syncCurrentUserLeaderboard(data.user_id).catch(console.error);
    }

    return data;
  },

  async getTriageQueue(filters?: {
    includeSpam?: boolean;
    departmentId?: string;
    limit?: number;
  }) {
    let query = supabase
      .from('issues')
      .select(`
        *,
        profiles:user_id (id, full_name, avatar_url, role),
        departments:department_id (id, name),
        images:issue_images (id, image_url, is_primary),
        videos:issue_videos (id, video_url)
      `)
      .in('status', ['reported', 'verified'])
      .order('priority_score', { ascending: false })
      .order('created_at', { ascending: false });

    if (filters?.includeSpam === false) {
      query = query.eq('ai_is_spam', false);
    }
    if (filters?.departmentId) {
      query = query.eq('department_id', filters.departmentId);
    }
    if (filters?.limit) {
      query = query.limit(filters.limit);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data;
  },

  async assignToDepartment(
    issueId: string,
    departmentId: string,
    userId?: string,
    note?: string
  ) {
    const { data, error } = await supabase
      .from('issues')
      .update({ department_id: departmentId, status: 'assigned' })
      .eq('id', issueId)
      .select(`
        *,
        departments:department_id (id, name)
      `)
      .single();

    if (error) throw error;

    await this.addTimelineEvent(
      issueId,
      'assigned',
      note || `Assigned to ${data.departments?.name || 'department'}`,
      userId
    );

    return data;
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from('issues')
      .select(`
        *,
        profiles:user_id (id, full_name, avatar_url, role),
        departments:department_id (id, name, description),
        images:issue_images (id, image_url, is_primary),
        videos:issue_videos (id, video_url)
      `)
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;

    if (data) {
      await supabase
        .from('issues')
        .update({ view_count: (data.view_count || 0) + 1 })
        .eq('id', id);
    }

    return data;
  },

  async create(issue: Partial<Issue>) {
    const { data, error } = await supabase
      .from('issues')
      .insert(issue)
      .select()
      .single();

    if (error) throw error;

    if (data.user_id) {
      syncCurrentUserLeaderboard(data.user_id).catch(console.error);
    }

    return data;
  },

  async update(id: string, updates: Partial<Issue>) {
    const { data, error } = await supabase
      .from('issues')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async delete(id: string) {
    const { error } = await supabase
      .from('issues')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  async addImage(issueId: string, imageUrl: string, isPrimary = false) {
    if (isPrimary) {
      await supabase
        .from('issue_images')
        .update({ is_primary: false })
        .eq('issue_id', issueId);
    }

    const { data, error } = await supabase
      .from('issue_images')
      .insert({ issue_id: issueId, image_url: imageUrl, is_primary: isPrimary })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async addVideo(issueId: string, videoUrl: string) {
    const { data, error } = await supabase
      .from('issue_videos')
      .insert({ issue_id: issueId, video_url: videoUrl })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getTimeline(issueId: string) {
    const { data, error } = await supabase
      .from('issue_timeline')
      .select(`
        *,
        profiles:created_by (id, full_name, avatar_url, role)
      `)
      .eq('issue_id', issueId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return data;
  },

  async addTimelineEvent(issueId: string, status: string, note?: string, userId?: string) {
    const { data, error } = await supabase
      .from('issue_timeline')
      .insert({
        issue_id: issueId,
        status,
        note,
        created_by: userId,
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },
};

export const commentsApi = {
  async getByIssue(issueId: string) {
    const { data, error } = await supabase
      .from('comments')
      .select(`
        *,
        profiles:user_id (id, full_name, avatar_url, role)
      `)
      .eq('issue_id', issueId)
      .order('created_at', { ascending: true });

    if (error) throw error;

    const commentsMap = new Map<string, Comment>();
    const rootComments: Comment[] = [];

    data?.forEach(comment => {
      commentsMap.set(comment.id, { ...comment, replies: [] });
    });

    data?.forEach(comment => {
      const node = commentsMap.get(comment.id);
      if (comment.parent_id && node) {
        const parent = commentsMap.get(comment.parent_id);
        parent?.replies?.push(node);
      } else if (node) {
        rootComments.push(node);
      }
    });

    return rootComments;
  },

  async create(issueId: string, userId: string, content: string, parentId?: string) {
    const { data, error } = await supabase
      .from('comments')
      .insert({
        issue_id: issueId,
        user_id: userId,
        content,
        parent_id: parentId,
      })
      .select(`
        *,
        profiles:user_id (id, full_name, avatar_url, role)
      `)
      .single();

    if (error) throw error;

    syncCurrentUserLeaderboard(userId).catch(console.error);

    return data;
  },

  async update(id: string, content: string) {
    const { data, error } = await supabase
      .from('comments')
      .update({ content })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async delete(id: string) {
    const { error } = await supabase
      .from('comments')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },
};

export const votesApi = {
  async vote(issueId: string, userId: string, voteType: 1 | -1) {
    const { data: existing } = await supabase
      .from('votes')
      .select('*')
      .eq('issue_id', issueId)
      .eq('user_id', userId)
      .maybeSingle();

    if (existing) {
      if (existing.vote_type === voteType) {
        await supabase
          .from('votes')
          .delete()
          .eq('id', existing.id);
        return null;
      } else {
        const { data, error } = await supabase
          .from('votes')
          .update({ vote_type: voteType })
          .eq('id', existing.id)
          .select()
          .single();
        if (error) throw error;
        return data;
      }
    } else {
      const { data, error } = await supabase
        .from('votes')
        .insert({ issue_id: issueId, user_id: userId, vote_type: voteType })
        .select()
        .single();
      if (error) throw error;
      return data;
    }
  },

  async getUserVote(issueId: string, userId: string) {
    const { data, error } = await supabase
      .from('votes')
      .select('*')
      .eq('issue_id', issueId)
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw error;
    return data;
  },
};

export const bookmarksApi = {
  async getUserBookmarks(userId: string) {
    const { data, error } = await supabase
      .from('bookmarks')
      .select(`
        *,
        issue:issues (
          *,
          profiles:user_id (id, full_name, avatar_url, role),
          images:issue_images (id, image_url, is_primary)
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  },

  async toggle(issueId: string, userId: string) {
    const { data: existing } = await supabase
      .from('bookmarks')
      .select('*')
      .eq('issue_id', issueId)
      .eq('user_id', userId)
      .maybeSingle();

    if (existing) {
      await supabase
        .from('bookmarks')
        .delete()
        .eq('id', existing.id);
      return false;
    } else {
      await supabase
        .from('bookmarks')
        .insert({ issue_id: issueId, user_id: userId });
      return true;
    }
  },

  async isBookmarked(issueId: string, userId: string) {
    const { data, error } = await supabase
      .from('bookmarks')
      .select('id')
      .eq('issue_id', issueId)
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw error;
    return !!data;
  },
};

export const notificationsApi = {
  async getUserNotifications(userId: string, limit = 20) {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data;
  },

  async markAsRead(id: string) {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id);

    if (error) throw error;
  },

  async markAllAsRead(userId: string) {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false);

    if (error) throw error;
  },

  async getUnreadCount(userId: string) {
    const { count, error } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('is_read', false);

    if (error) throw error;
    return count || 0;
  },

  async create(userId: string, type: string, title: string, message: string, data?: Record<string, unknown>) {
    const { error } = await supabase
      .from('notifications')
      .insert({
        user_id: userId,
        type,
        title,
        message,
        data,
      });

    if (error) throw error;
  },
};

export const departmentsApi = {
  async getAll() {
    const { data, error } = await supabase
      .from('departments')
      .select('*')
      .eq('is_active', true)
      .order('name');

    if (error) throw error;
    return data;
  },

  async create(department: Partial<Department>) {
    const { data, error } = await supabase
      .from('departments')
      .insert(department)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async update(id: string, updates: Partial<Department>) {
    const { data, error } = await supabase
      .from('departments')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },
};

export const leaderboardApi = {
  mapRow(row: Record<string, unknown>): LeaderboardEntry {
    return {
      id: String(row.id ?? row.user_id),
      user_id: String(row.user_id),
      score: Number(row.score ?? 0),
      issues_reported: Number(row.issues_reported ?? 0),
      issues_resolved: Number(row.issues_resolved ?? 0),
      comments_count: Number(row.comments_count ?? 0),
      verifications_count: Number(row.verifications_count ?? 0),
      rank: row.rank != null ? Number(row.rank) : null,
      profiles: {
        id: String(row.user_id),
        full_name: (row.full_name as string) ?? null,
        avatar_url: (row.avatar_url as string) ?? null,
        role: row.role as Profile['role'],
      } as Profile,
    };
  },

  async getTop(limit = 10, period: LeaderboardPeriod = 'all_time') {
    try {
      const { data, error } = await supabase.rpc('get_leaderboard', {
        p_period: period,
        p_limit: limit,
      });

      if (!error && data && data.length > 0) {
        return (data as Record<string, unknown>[]).map((row) =>
          this.mapRow(row)
        );
      }
    } catch {
      // RPC not deployed yet — fall back to client-side aggregation
    }

    return computeLeaderboard(period, limit);
  },

  async getUserRank(userId: string, period: LeaderboardPeriod = 'all_time') {
    try {
      const { data, error } = await supabase.rpc('get_user_leaderboard_rank', {
        p_user_id: userId,
        p_period: period,
      });

      if (!error && data?.[0]) {
        return this.mapRow(data[0] as Record<string, unknown>);
      }
    } catch {
      // RPC not deployed yet — fall back to client-side aggregation
    }

    return getUserLeaderboardEntry(userId, period);
  },
};

export const profilesApi = {
  async getById(id: string) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async update(id: string, updates: Partial<Profile>) {
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getAllUsers(limit = 50, offset = 0) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;
    return data;
  },

  async updateUserRole(id: string, role: 'citizen' | 'volunteer' | 'admin') {
    const { data, error } = await supabase
      .from('profiles')
      .update({ role })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },
};

export const badgesApi = {
  async getAll() {
    const { data, error } = await supabase
      .from('badges')
      .select('*')
      .order('points');

    if (error) throw error;
    return data;
  },

  async getUserBadges(userId: string) {
    const { data, error } = await supabase
      .from('user_badges')
      .select(`
        *,
        badges (*)
      `)
      .eq('user_id', userId)
      .order('earned_at', { ascending: false });

    if (error) throw error;
    return data;
  },
};

export const verificationsApi = {
  async getByIssue(issueId: string) {
    const { data, error } = await supabase
      .from('issue_verifications')
      .select(`
        *,
        profiles:user_id (id, full_name, avatar_url, role)
      `)
      .eq('issue_id', issueId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  },

  async verify(issueId: string, userId: string, verificationType: 'verify' | 'disagree', evidenceUrl?: string, note?: string) {
    const { data: existing } = await supabase
      .from('issue_verifications')
      .select('*')
      .eq('issue_id', issueId)
      .eq('user_id', userId)
      .maybeSingle();

    if (existing) {
      // Update existing verification
      const { data, error } = await supabase
        .from('issue_verifications')
        .update({
          verification_type: verificationType,
          evidence_url: evidenceUrl,
          note,
        })
        .eq('id', existing.id)
        .select(`
          *,
          profiles:user_id (id, full_name, avatar_url, role)
        `)
        .single();

      if (error) throw error;
      if (verificationType === 'verify') {
        syncCurrentUserLeaderboard(userId).catch(console.error);
      }
      return data;
    } else {
      // Create new verification
      const { data, error } = await supabase
        .from('issue_verifications')
        .insert({
          issue_id: issueId,
          user_id: userId,
          verification_type: verificationType,
          evidence_url: evidenceUrl,
          note,
        })
        .select(`
          *,
          profiles:user_id (id, full_name, avatar_url, role)
        `)
        .single();

      if (error) throw error;
      if (verificationType === 'verify') {
        syncCurrentUserLeaderboard(userId).catch(console.error);
      }
      return data;
    }
  },

  async getUserVerification(issueId: string, userId: string) {
    const { data, error } = await supabase
      .from('issue_verifications')
      .select('*')
      .eq('issue_id', issueId)
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async getVerificationStats(issueId: string) {
    const { data, error } = await supabase
      .from('issue_verifications')
      .select('verification_type')
      .eq('issue_id', issueId);

    if (error) throw error;

    const verifyCount = data?.filter(v => v.verification_type === 'verify').length || 0;
    const disagreeCount = data?.filter(v => v.verification_type === 'disagree').length || 0;
    const total = verifyCount + disagreeCount;

    return {
      verifyCount,
      disagreeCount,
      total,
      verificationPercentage: total > 0 ? Math.round((verifyCount / total) * 100) : 0,
    };
  },
};

export const duplicateReportsApi = {
  async create(issueId: string, duplicateOfId: string, reportedBy: string) {
    const { data, error } = await supabase
      .from('duplicate_reports')
      .insert({
        issue_id: issueId,
        duplicate_of_id: duplicateOfId,
        reported_by: reportedBy,
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getByIssue(issueId: string) {
    const { data, error } = await supabase
      .from('duplicate_reports')
      .select(`
        *,
        duplicate_of:duplicate_of_id (id, title, status, latitude, longitude, user_id),
        reported_by:reported_by (id, full_name, avatar_url)
      `)
      .eq('issue_id', issueId);

    if (error) throw error;
    return data;
  },

  async getPending() {
    const { data, error } = await supabase
      .from('duplicate_reports')
      .select(`
        *,
        issue:issue_id (id, title, user_id),
        duplicate_of:duplicate_of_id (id, title, user_id),
        reported_by:reported_by (id, full_name, avatar_url)
      `)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) throw error;
    return data;
  },

  async updateStatus(id: string, status: 'pending' | 'confirmed' | 'rejected') {
    const { data, error } = await supabase
      .from('duplicate_reports')
      .update({ status })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },
};

