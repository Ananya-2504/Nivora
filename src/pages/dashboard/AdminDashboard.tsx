import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Users,
  MapPin,
  Clock,
  AlertTriangle,
  BarChart3,
  UserPlus,
  Building2,
  Brain,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { issuesApi, profilesApi, departmentsApi } from '@/services/api';
import AITriageQueue from '@/components/admin/AITriageQueue';
import AdminResolveQueue from '@/components/admin/AdminResolveQueue';
import DuplicateReviewPanel from '@/components/admin/DuplicateReviewPanel';
import type { Issue, Profile, Department } from '@/types';

export default function AdminDashboard() {
  const { profile } = useAuth();
  const [triageIssues, setTriageIssues] = useState<Issue[]>([]);
  const [activeIssues, setActiveIssues] = useState<Issue[]>([]);
  const [users, setUsers] = useState<Profile[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [hideSpam, setHideSpam] = useState(true);
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [stats, setStats] = useState({
    totalIssues: 0,
    pendingIssues: 0,
    resolvedIssues: 0,
    totalUsers: 0,
    spamCount: 0,
    highPriorityCount: 0,
    autoRoutedCount: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminData();
  }, [hideSpam, departmentFilter]);

  const fetchAdminData = async () => {
    try {
      const [allIssues, triageData, activeData, usersData, deptsData] = await Promise.all([
        issuesApi.getAll({ limit: 200 }),
        issuesApi.getTriageQueue({
          includeSpam: !hideSpam,
          departmentId: departmentFilter || undefined,
          limit: 50,
        }),
        issuesApi.getActiveIssues(30),
        profilesApi.getAllUsers(50),
        departmentsApi.getAll(),
      ]);

      const issues = allIssues || [];
      setTriageIssues(triageData || []);
      setActiveIssues(activeData || []);
      setUsers(usersData || []);
      setDepartments(deptsData || []);

      setStats({
        totalIssues: issues.length,
        pendingIssues: issues.filter((i) => ['reported', 'verified'].includes(i.status)).length,
        resolvedIssues: issues.filter((i) => i.status === 'resolved').length,
        totalUsers: usersData?.length || 0,
        spamCount: issues.filter((i) => i.ai_is_spam).length,
        highPriorityCount: issues.filter((i) => i.priority_score >= 75).length,
        autoRoutedCount: issues.filter((i) => i.department_id && i.status === 'assigned').length,
      });
    } catch (error) {
      console.error('Error fetching admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const statsCards = [
    {
      label: 'Needs Triage',
      value: stats.pendingIssues,
      icon: Clock,
      color: 'bg-orange-500',
    },
    {
      label: 'High Priority',
      value: stats.highPriorityCount,
      icon: AlertTriangle,
      color: 'bg-red-500',
    },
    {
      label: 'Auto-Routed',
      value: stats.autoRoutedCount,
      icon: Building2,
      color: 'bg-purple-500',
    },
    {
      label: 'Spam Flagged',
      value: stats.spamCount,
      icon: ShieldAlert,
      color: 'bg-amber-500',
    },
  ];

  if (profile?.role !== 'admin') {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <AlertTriangle className="w-16 h-16 mx-auto text-amber-500 mb-4" />
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-white mb-2">
          Access Denied
        </h1>
        <p className="text-neutral-600 dark:text-neutral-400">
          You don't have permission to access this page.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-neutral-900 dark:text-white flex items-center gap-3">
            <Brain className="w-8 h-8 text-purple-600" />
            AI Admin Dashboard
          </h1>
          <p className="text-neutral-600 dark:text-neutral-400 mt-1">
            Triage issues by AI priority, spam risk, and department routing
          </p>
        </div>
        <Link to="/issues" className="btn btn-secondary">
          <MapPin className="w-4 h-4 mr-2" />
          View All Issues
        </Link>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statsCards.map((stat, index) => (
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
          <div className="card overflow-hidden">
            <div className="p-6 border-b border-neutral-200 dark:border-neutral-700 bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-900/20 dark:to-indigo-900/20">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <h2 className="text-lg font-semibold text-neutral-900 dark:text-white flex items-center">
                  <Brain className="w-5 h-5 mr-2 text-purple-600" />
                  AI Triage Queue
                  <span className="ml-2 px-2 py-0.5 text-xs font-medium bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 rounded-full">
                    {triageIssues.length} issues
                  </span>
                </h2>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hideSpam}
                      onChange={(e) => setHideSpam(e.target.checked)}
                      className="rounded border-neutral-300 text-primary-600"
                    />
                    Hide spam
                  </label>
                  <select
                    value={departmentFilter}
                    onChange={(e) => setDepartmentFilter(e.target.value)}
                    className="select text-sm py-1.5"
                  >
                    <option value="">All departments</option>
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id}>{dept.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <p className="text-sm text-neutral-500 mt-2">
                Sorted by AI priority score. Assign to departments with one click.
              </p>
            </div>

            {loading ? (
              <div className="p-10 text-center text-neutral-500">Loading triage queue...</div>
            ) : (
              <AITriageQueue
                issues={triageIssues}
                departments={departments}
                onRefresh={fetchAdminData}
                adminUserId={profile?.id}
              />
            )}
          </div>

          <div className="card overflow-hidden">
            <div className="p-6 border-b border-neutral-200 dark:border-neutral-700 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20">
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">
                Active Issues — Resolve Workflow
              </h2>
              <p className="text-sm text-neutral-500 mt-1">
                Assigned and in-progress issues. Mark resolved when fixed.
              </p>
            </div>
            <AdminResolveQueue
              issues={activeIssues}
              onRefresh={fetchAdminData}
              adminUserId={profile?.id}
            />
          </div>

          <div className="card overflow-hidden">
            <div className="p-6 border-b border-neutral-200 dark:border-neutral-700">
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">
                Pending Duplicate Reports
              </h2>
            </div>
            <DuplicateReviewPanel onRefresh={fetchAdminData} />
          </div>

          <div className="card">
            <div className="p-6 border-b border-neutral-200 dark:border-neutral-700">
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-white flex items-center">
                <BarChart3 className="w-5 h-5 mr-2" />
                Resolution Overview
              </h2>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-neutral-600 dark:text-neutral-400">Pending</span>
                      <span className="font-medium">{stats.pendingIssues}</span>
                    </div>
                    <div className="w-full bg-neutral-200 dark:bg-neutral-700 rounded-full h-2">
                      <div
                        className="bg-orange-500 h-2 rounded-full"
                        style={{
                          width: `${stats.totalIssues > 0 ? (stats.pendingIssues / stats.totalIssues) * 100 : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-neutral-600 dark:text-neutral-400">Resolved</span>
                      <span className="font-medium">{stats.resolvedIssues}</span>
                    </div>
                    <div className="w-full bg-neutral-200 dark:bg-neutral-700 rounded-full h-2">
                      <div
                        className="bg-green-500 h-2 rounded-full"
                        style={{
                          width: `${stats.totalIssues > 0 ? (stats.resolvedIssues / stats.totalIssues) * 100 : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-center">
                  <div className="text-center">
                    <p className="text-4xl font-bold text-neutral-900 dark:text-white">
                      {stats.totalIssues > 0
                        ? Math.round((stats.resolvedIssues / stats.totalIssues) * 100)
                        : 0}%
                    </p>
                    <p className="text-sm text-neutral-600 dark:text-neutral-400">Resolution Rate</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card">
            <div className="p-6 border-b border-neutral-200 dark:border-neutral-700">
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-white flex items-center">
                <Users className="w-5 h-5 mr-2" />
                Quick Actions
              </h2>
            </div>
            <div className="p-4 space-y-2">
              <div className="flex items-center p-3 rounded-lg bg-neutral-50 dark:bg-neutral-800/50">
                <UserPlus className="w-5 h-5 mr-3 text-primary-600" />
                <div>
                  <p className="font-medium text-neutral-900 dark:text-white">Users</p>
                  <p className="text-sm text-neutral-500">{users.length} registered</p>
                </div>
              </div>
              <div className="flex items-center p-3 rounded-lg bg-neutral-50 dark:bg-neutral-800/50">
                <Building2 className="w-5 h-5 mr-3 text-secondary-600" />
                <div>
                  <p className="font-medium text-neutral-900 dark:text-white">Departments</p>
                  <p className="text-sm text-neutral-500">{departments.length} active</p>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="p-6 border-b border-neutral-200 dark:border-neutral-700">
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-white flex items-center">
                <Building2 className="w-5 h-5 mr-2" />
                Departments
              </h2>
            </div>
            <div className="divide-y divide-neutral-200 dark:divide-neutral-700">
              {departments.map((dept) => (
                <div key={dept.id} className="p-4">
                  <p className="font-medium text-neutral-900 dark:text-white">{dept.name}</p>
                  {dept.description && (
                    <p className="text-xs text-neutral-500 mt-0.5 line-clamp-2">{dept.description}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
