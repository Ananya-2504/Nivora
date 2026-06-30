import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Trophy, Medal, Award, TrendingUp, Users, MapPin } from 'lucide-react';
import { leaderboardApi } from '@/services/api';
import type { LeaderboardEntry, LeaderboardPeriod } from '@/types';

export default function LeaderboardPage() {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState<LeaderboardPeriod>('all_time');

  useEffect(() => {
    fetchLeaderboard();
  }, [timeframe]);

  const fetchLeaderboard = async () => {
    setLoading(true);
    try {
      const data = await leaderboardApi.getTop(50, timeframe);
      setLeaderboard(data || []);
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      setLeaderboard([]);
    } finally {
      setLoading(false);
    }
  };

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Trophy className="w-6 h-6 text-yellow-500" />;
    if (rank === 2) return <Medal className="w-6 h-6 text-neutral-400" />;
    if (rank === 3) return <Award className="w-6 h-6 text-amber-600" />;
    return <span className="text-lg font-bold text-neutral-500">#{rank}</span>;
  };

  const getRankBg = (rank: number) => {
    if (rank === 1) return 'bg-gradient-to-r from-yellow-50 to-amber-50 dark:from-yellow-900/20 dark:to-amber-900/20 border-yellow-200 dark:border-yellow-800';
    if (rank === 2) return 'bg-gradient-to-r from-neutral-50 to-gray-50 dark:from-neutral-800/50 dark:to-neutral-800/30 border-neutral-300 dark:border-neutral-700';
    if (rank === 3) return 'bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 border-amber-200 dark:border-amber-800';
    return 'bg-white dark:bg-neutral-800';
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="text-center mb-10">
        <Trophy className="w-16 h-16 mx-auto text-yellow-500 mb-4" />
        <h1 className="text-4xl font-bold text-neutral-900 dark:text-white mb-2">
          Community Leaderboard
        </h1>
        <p className="text-neutral-600 dark:text-neutral-400 max-w-lg mx-auto">
          Top contributors making a difference in their communities. Report issues, help verify, and climb the ranks!
        </p>
      </div>

      <div className="flex justify-center gap-2 mb-8">
        {['all_time', 'monthly', 'weekly'].map((tf) => (
          <button
            key={tf}
            onClick={() => setTimeframe(tf as LeaderboardPeriod)}
            className={`btn btn-sm ${timeframe === tf ? 'btn-primary' : 'btn-secondary'}`}
          >
            {tf.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
          </button>
        ))}
      </div>

      {leaderboard.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid md:grid-cols-3 gap-4 mb-8"
        >
          {leaderboard.slice(0, 3).map((entry, index) => (
            <div
              key={entry.id}
              className={`card p-6 text-center ${getRankBg(index + 1)} border-2`}
            >
              <div className="relative inline-block mb-4">
                {entry.profiles?.avatar_url ? (
                  <img
                    src={entry.profiles.avatar_url}
                    alt={entry.profiles.full_name || ''}
                    className="w-20 h-20 rounded-full object-cover mx-auto"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center mx-auto">
                    <Users className="w-10 h-10 text-primary-600 dark:text-primary-400" />
                  </div>
                )}
                <div className="absolute -top-2 -right-2">
                  {getRankIcon(index + 1)}
                </div>
              </div>
              <h3 className="font-semibold text-neutral-900 dark:text-white mb-1">
                {entry.profiles?.full_name || 'Anonymous'}
              </h3>
              <p className="text-2xl font-bold text-primary-600 dark:text-primary-400 mb-2">
                {entry.score} pts
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-white/50 dark:bg-neutral-900/50 rounded-lg p-2">
                  <p className="font-semibold text-neutral-900 dark:text-white">
                    {entry.issues_reported}
                  </p>
                  <p className="text-neutral-500">Reported</p>
                </div>
                <div className="bg-white/50 dark:bg-neutral-900/50 rounded-lg p-2">
                  <p className="font-semibold text-neutral-900 dark:text-white">
                    {entry.issues_resolved}
                  </p>
                  <p className="text-neutral-500">Resolved</p>
                </div>
              </div>
            </div>
          ))}
        </motion.div>
      )}

      <div className="card overflow-hidden">
        <div className="p-6 border-b border-neutral-200 dark:border-neutral-700">
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-white flex items-center">
            <TrendingUp className="w-5 h-5 mr-2" />
            Full Rankings
          </h2>
        </div>
        <div className="divide-y divide-neutral-200 dark:divide-neutral-700">
          {loading ? (
            <div className="p-6">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="animate-pulse flex items-center gap-4 py-4">
                  <div className="w-10 h-10 bg-neutral-200 dark:bg-neutral-700 rounded-full" />
                  <div className="flex-1">
                    <div className="h-4 bg-neutral-200 dark:bg-neutral-700 rounded w-1/3 mb-2" />
                    <div className="h-3 bg-neutral-200 dark:bg-neutral-700 rounded w-1/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : leaderboard.length === 0 ? (
            <div className="p-12 text-center">
              <Trophy className="w-12 h-12 mx-auto text-neutral-400 mb-4" />
              <p className="text-neutral-600 dark:text-neutral-400">
                No leaderboard entries yet. Be the first to contribute!
              </p>
            </div>
          ) : (
            leaderboard.map((entry, index) => (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.03 }}
                className="p-4 flex items-center gap-4 hover:bg-neutral-50 dark:hover:bg-neutral-800/50"
              >
                <div className="w-10 flex items-center justify-center">
                  {getRankIcon(index + 1)}
                </div>
                <div className="flex-shrink-0">
                  {entry.profiles?.avatar_url ? (
                    <img
                      src={entry.profiles.avatar_url}
                      alt={entry.profiles.full_name || ''}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                      <Users className="w-6 h-6 text-primary-600 dark:text-primary-400" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-neutral-900 dark:text-white">
                    {entry.profiles?.full_name || 'Anonymous'}
                  </p>
                  <div className="flex items-center gap-4 text-sm text-neutral-500">
                    <span className="flex items-center">
                      <MapPin className="w-4 h-4 mr-1" />
                      {entry.issues_reported} reports
                    </span>
                    <span>{entry.comments_count} comments</span>
                    <span>{entry.verifications_count} verifications</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold text-primary-600 dark:text-primary-400">
                    {entry.score}
                  </p>
                  <p className="text-xs text-neutral-500">points</p>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
