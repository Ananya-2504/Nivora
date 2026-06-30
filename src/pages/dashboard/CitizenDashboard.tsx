import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  MapPin,
  Bookmark,
  Bell,
  Award,
  TrendingUp,
  Clock,
  CheckCircle,
  Plus,
  ArrowRight,
  Trash2,
  Loader2,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { issuesApi, bookmarksApi, notificationsApi, leaderboardApi } from '@/services/api';
import type { Issue, Bookmark as BookmarkType, Notification, LeaderboardEntry } from '@/types';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';

export default function CitizenDashboard() {
  const { user, profile } = useAuth();
  const [myIssues, setMyIssues] = useState<Issue[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkType[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      const [issues, bookmarkData, notifData, rankData] = await Promise.all([
        issuesApi.getAll({ userId: user!.id, limit: 5 }),
        bookmarksApi.getUserBookmarks(user!.id),
        notificationsApi.getUserNotifications(user!.id, 5),
        leaderboardApi.getUserRank(user!.id),
      ]);
      setMyIssues(issues || []);
      setBookmarks(bookmarkData || []);
      setNotifications(notifData || []);
      setLeaderboard(rankData);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteIssue = async (issue: Issue) => {
    const confirmed = window.confirm(
      `Delete "${issue.title}"? This cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingId(issue.id);
    try {
      await issuesApi.delete(issue.id);
      setMyIssues((prev) => prev.filter((i) => i.id !== issue.id));
      toast.success('Issue deleted');
    } catch (error) {
      toast.error('Failed to delete issue');
    } finally {
      setDeletingId(null);
    }
  };

  const stats = [
    {
      label: 'Issues Reported',
      value: myIssues.length,
      icon: MapPin,
      color: 'bg-primary-500',
    },
    {
      label: 'Bookmarked',
      value: bookmarks.length,
      icon: Bookmark,
      color: 'bg-secondary-500',
    },
    {
      label: 'Unread Notifications',
      value: notifications.filter(n => !n.is_read).length,
      icon: Bell,
      color: 'bg-accent-500',
    },
    {
      label: 'Contribution Score',
      value: profile?.contribution_score || 0,
      icon: TrendingUp,
      color: 'bg-green-500',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">
            Welcome back, {profile?.full_name?.split(' ')[0] || 'there'}!
          </h1>
          <p className="text-neutral-600 dark:text-neutral-400 mt-1">
            Here's an overview of your community contributions
          </p>
        </div>
        <Link to="/issues/new" className="btn-primary">
          <Plus className="w-5 h-5 mr-2" />
          Report Issue
        </Link>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="card p-6"
          >
            <div className={`w-12 h-12 ${stat.color} rounded-xl flex items-center justify-center mb-4`}>
              <stat.icon className="w-6 h-6 text-white" />
            </div>
            <p className="text-3xl font-bold text-neutral-900 dark:text-white">{stat.value}</p>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">{stat.label}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <div className="p-6 border-b border-neutral-200 dark:border-neutral-700">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">
                  My Reports
                </h2>
                <Link to="/issues?userId=me" className="text-sm text-primary-600 hover:text-primary-700">
                  View all
                </Link>
              </div>
            </div>
            <div className="divide-y divide-neutral-200 dark:divide-neutral-700">
              {myIssues.length === 0 ? (
                <div className="p-6 text-center">
                  <MapPin className="w-12 h-12 mx-auto text-neutral-400 mb-3" />
                  <p className="text-neutral-600 dark:text-neutral-400 mb-4">
                    You haven't reported any issues yet
                  </p>
                  <Link to="/issues/new" className="btn-primary btn-sm">
                    Report your first issue
                  </Link>
                </div>
              ) : (
                myIssues.map((issue) => (
                  <div
                    key={issue.id}
                    className="p-4 flex items-center gap-4 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                  >
                    <Link
                      to={`/issues/${issue.id}`}
                      className="flex items-center gap-4 flex-1 min-w-0"
                    >
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                        issue.status === 'resolved' ? 'bg-green-100 dark:bg-green-900/30' :
                        'bg-primary-100 dark:bg-primary-900/30'
                      }`}>
                        {issue.status === 'resolved' ? (
                          <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                        ) : (
                          <Clock className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-neutral-900 dark:text-white truncate">
                          {issue.title}
                        </p>
                        <p className="text-sm text-neutral-500">
                          {formatDistanceToNow(new Date(issue.created_at), { addSuffix: true })}
                        </p>
                      </div>
                      <span className={`badge ${
                        issue.status === 'resolved' ? 'badge-success' :
                        issue.status === 'in_progress' ? 'badge-warning' :
                        'badge-neutral'
                      }`}>
                        {issue.status.replace('_', ' ')}
                      </span>
                    </Link>
                    <button
                      onClick={() => handleDeleteIssue(issue)}
                      disabled={deletingId === issue.id}
                      className="p-2 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors flex-shrink-0"
                      title="Delete report"
                    >
                      {deletingId === issue.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="card">
            <div className="p-6 border-b border-neutral-200 dark:border-neutral-700">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">
                  Bookmarked Issues
                </h2>
                <Link to="/bookmarks" className="text-sm text-primary-600 hover:text-primary-700">
                  View all
                </Link>
              </div>
            </div>
            <div className="divide-y divide-neutral-200 dark:divide-neutral-700">
              {bookmarks.length === 0 ? (
                <div className="p-6 text-center">
                  <Bookmark className="w-12 h-12 mx-auto text-neutral-400 mb-3" />
                  <p className="text-neutral-600 dark:text-neutral-400">
                    No bookmarked issues yet
                  </p>
                </div>
              ) : (
                bookmarks.slice(0, 3).map((bookmark) => (
                  <Link
                    key={bookmark.id}
                    to={`/issues/${bookmark.issue_id}`}
                    className="p-4 flex items-center gap-4 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                  >
                    {bookmark.issue?.images && bookmark.issue.images.length > 0 ? (
                      <img
                        src={bookmark.issue.images[0].image_url}
                        alt={bookmark.issue.title}
                        className="w-16 h-16 object-cover rounded-lg"
                      />
                    ) : (
                      <div className="w-16 h-16 bg-neutral-100 dark:bg-neutral-800 rounded-lg flex items-center justify-center">
                        <MapPin className="w-6 h-6 text-neutral-400" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-neutral-900 dark:text-white truncate">
                        {bookmark.issue?.title}
                      </p>
                      <p className="text-sm text-neutral-500">
                        {formatDistanceToNow(new Date(bookmark.created_at), { addSuffix: true })}
                      </p>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card">
            <div className="p-6 border-b border-neutral-200 dark:border-neutral-700">
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-white flex items-center">
                <Bell className="w-5 h-5 mr-2" />
                Notifications
              </h2>
            </div>
            <div className="divide-y divide-neutral-200 dark:divide-neutral-700">
              {notifications.length === 0 ? (
                <div className="p-6 text-center">
                  <Bell className="w-12 h-12 mx-auto text-neutral-400 mb-3" />
                  <p className="text-neutral-600 dark:text-neutral-400">
                    No notifications yet
                  </p>
                </div>
              ) : (
                notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`p-4 ${notification.is_read ? 'opacity-60' : ''}`}
                  >
                    <p className="font-medium text-neutral-900 dark:text-white text-sm">
                      {notification.title}
                    </p>
                    <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
                      {notification.message}
                    </p>
                    <p className="text-xs text-neutral-400 mt-2">
                      {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                    </p>
                  </div>
                ))
              )}
            </div>
            <div className="p-4 border-t border-neutral-200 dark:border-neutral-700">
              <Link
                to="/notifications"
                className="btn btn-secondary w-full text-sm"
              >
                View all notifications
              </Link>
            </div>
          </div>

          {leaderboard && (
            <div className="card p-6">
              <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4 flex items-center">
                <Award className="w-5 h-5 mr-2" />
                Your Rank
              </h3>
              <div className="text-center">
                <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center">
                  <span className="text-3xl font-bold text-white">
                    {leaderboard.rank ? `#${leaderboard.rank}` : '—'}
                  </span>
                </div>
                <p className="text-2xl font-bold text-neutral-900 dark:text-white">
                  {leaderboard.score} points
                </p>
                <div className="grid grid-cols-2 gap-4 mt-4 text-sm">
                  <div>
                    <p className="font-medium text-neutral-900 dark:text-white">
                      {leaderboard.issues_reported}
                    </p>
                    <p className="text-neutral-500">Reported</p>
                  </div>
                  <div>
                    <p className="font-medium text-neutral-900 dark:text-white">
                      {leaderboard.issues_resolved}
                    </p>
                    <p className="text-neutral-500">Resolved</p>
                  </div>
                </div>
              </div>
              <Link
                to="/leaderboard"
                className="btn btn-outline w-full mt-4 text-sm"
              >
                View Leaderboard
                <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
