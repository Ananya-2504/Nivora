import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import {
  User,
  Mail,
  Award,
  Edit2,
  Save,
  X,
  Camera,
  Shield,
  Calendar,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { badgesApi, issuesApi } from '@/services/api';
import type { UserBadge, Issue } from '@/types';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

interface ProfileForm {
  full_name: string;
  email: string;
}

export default function ProfilePage() {
  const { user, profile, updateProfile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [badges, setBadges] = useState<UserBadge[]>([]);
  const [myIssues, setMyIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ProfileForm>({
    defaultValues: {
      full_name: profile?.full_name || '',
      email: profile?.email || '',
    },
  });

  useEffect(() => {
    if (user) {
      fetchProfileData();
    }
  }, [user]);

  useEffect(() => {
    if (profile) {
      reset({
        full_name: profile.full_name || '',
        email: profile.email,
      });
    }
  }, [profile, reset]);

  const fetchProfileData = async () => {
    try {
      const [badgesData, issuesData] = await Promise.all([
        badgesApi.getUserBadges(user!.id),
        issuesApi.getAll({ userId: user!.id, limit: 20 }),
      ]);
      setBadges(badgesData || []);
      setMyIssues(issuesData || []);
    } catch (error) {
      console.error('Error fetching profile data:', error);
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data: ProfileForm) => {
    try {
      const { error } = await updateProfile({ full_name: data.full_name });
      if (error) throw error;
      setIsEditing(false);
      toast.success('Profile updated successfully');
    } catch (error) {
      toast.error('Failed to update profile');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card p-6 text-center"
          >
            <div className="relative inline-block mb-4">
              {profile?.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.full_name || 'User'}
                  className="w-32 h-32 rounded-full object-cover mx-auto"
                />
              ) : (
                <div className="w-32 h-32 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center mx-auto">
                  <User className="w-16 h-16 text-primary-600 dark:text-primary-400" />
                </div>
              )}
              <button className="absolute bottom-0 right-0 w-10 h-10 bg-primary-600 rounded-full flex items-center justify-center text-white hover:bg-primary-700 transition-colors">
                <Camera className="w-5 h-5" />
              </button>
            </div>

            {isEditing ? (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <input
                    {...register('full_name', { required: 'Name is required' })}
                    className="input text-center"
                    placeholder="Your name"
                  />
                  {errors.full_name && (
                    <p className="text-sm text-red-500 mt-1">{errors.full_name.message}</p>
                  )}
                </div>
                <div className="flex gap-2 justify-center">
                  <button type="submit" className="btn btn-primary btn-sm">
                    <Save className="w-4 h-4 mr-1" />
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="btn btn-secondary btn-sm"
                  >
                    <X className="w-4 h-4 mr-1" />
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                <h1 className="text-2xl font-bold text-neutral-900 dark:text-white mb-1">
                  {profile?.full_name || 'Nivora Member'}
                </h1>
                <p className="text-neutral-600 dark:text-neutral-400 mb-2">
                  {profile?.email}
                </p>
                <button
                  onClick={() => setIsEditing(true)}
                  className="btn btn-outline btn-sm mx-auto"
                >
                  <Edit2 className="w-4 h-4 mr-1" />
                  Edit Profile
                </button>
              </>
            )}

            <div className="flex items-center justify-center gap-2 mt-4">
              <span className={`badge ${
                profile?.role === 'admin' ? 'badge-error' :
                profile?.role === 'volunteer' ? 'badge-primary' :
                'badge-neutral'
              }`}>
                {profile?.role}
              </span>
              {profile?.is_verified && (
                <span className="badge badge-success flex items-center">
                  <Shield className="w-3 h-3 mr-1" />
                  Verified
                </span>
              )}
            </div>

            <div className="mt-6 pt-6 border-t border-neutral-200 dark:border-neutral-700">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-2xl font-bold text-primary-600 dark:text-primary-400">
                    {profile?.contribution_score || 0}
                  </p>
                  <p className="text-sm text-neutral-500">Score</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-neutral-900 dark:text-white">
                    {myIssues.length}
                  </p>
                  <p className="text-sm text-neutral-500">Reports</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-neutral-900 dark:text-white">
                    {myIssues.filter(i => i.status === 'resolved').length}
                  </p>
                  <p className="text-sm text-neutral-500">Resolved</p>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-neutral-200 dark:border-neutral-700">
              <p className="text-sm text-neutral-600 dark:text-neutral-400 flex items-center justify-center">
                <Calendar className="w-4 h-4 mr-2" />
                Member since {format(new Date(profile?.created_at || Date.now()), 'MMMM yyyy')}
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="card mt-6"
          >
            <div className="p-6 border-b border-neutral-200 dark:border-neutral-700">
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-white flex items-center">
                <Award className="w-5 h-5 mr-2" />
                Badges Earned
              </h2>
            </div>
            <div className="p-6">
              {badges.length === 0 ? (
                <div className="text-center">
                  <Award className="w-12 h-12 mx-auto text-neutral-400 mb-3" />
                  <p className="text-neutral-600 dark:text-neutral-400">
                    No badges earned yet. Keep contributing!
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  {badges.map((ub) => (
                    <div
                      key={ub.id}
                      className="flex items-center gap-3 p-3 rounded-lg bg-neutral-50 dark:bg-neutral-900"
                    >
                      <div className="w-10 h-10 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                        <Award className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                      </div>
                      <div>
                        <p className="font-medium text-neutral-900 dark:text-white text-sm">
                          {ub.badges?.name}
                        </p>
                        <p className="text-xs text-neutral-500">
                          {ub.badges?.points} pts
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </div>

        <div className="lg:col-span-2">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card"
          >
            <div className="p-6 border-b border-neutral-200 dark:border-neutral-700">
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">
                Issue History
              </h2>
            </div>
            <div className="divide-y divide-neutral-200 dark:divide-neutral-700">
              {loading ? (
                <div className="p-6 text-center">
                  <div className="animate-pulse">
                    <div className="h-20 bg-neutral-200 dark:bg-neutral-700 rounded-lg mb-4" />
                    <div className="h-20 bg-neutral-200 dark:bg-neutral-700 rounded-lg" />
                  </div>
                </div>
              ) : myIssues.length === 0 ? (
                <div className="p-6 text-center">
                  <User className="w-12 h-12 mx-auto text-neutral-400 mb-3" />
                  <p className="text-neutral-600 dark:text-neutral-400">
                    You haven't reported any issues yet.
                  </p>
                </div>
              ) : (
                myIssues.map((issue) => (
                  <div key={issue.id} className="p-4">
                    <div className="flex items-start gap-4">
                      {issue.images && issue.images.length > 0 ? (
                        <img
                          src={issue.images[0].image_url}
                          alt={issue.title}
                          className="w-20 h-20 object-cover rounded-lg"
                        />
                      ) : (
                        <div className="w-20 h-20 bg-neutral-100 dark:bg-neutral-800 rounded-lg flex items-center justify-center">
                          <User className="w-8 h-8 text-neutral-400" />
                        </div>
                      )}
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`badge ${
                            issue.status === 'resolved' ? 'badge-success' :
                            issue.status === 'in_progress' ? 'badge-warning' :
                            'badge-neutral'
                          }`}>
                            {issue.status.replace('_', ' ')}
                          </span>
                          <span className="badge badge-neutral">{issue.category.replace('_', ' ')}</span>
                        </div>
                        <h3 className="font-medium text-neutral-900 dark:text-white">
                          {issue.title}
                        </h3>
                        <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1 line-clamp-2">
                          {issue.description}
                        </p>
                        <p className="text-xs text-neutral-500 mt-2">
                          {format(new Date(issue.created_at), 'PPP')}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
