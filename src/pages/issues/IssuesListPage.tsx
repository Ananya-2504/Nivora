import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Filter,
  MapPin,
  Clock,
  User,
  ChevronDown,
  X,
  Plus,
  ArrowUpDown,
  Loader2,
} from 'lucide-react';
import { issuesApi } from '@/services/api';
import { smartSearch } from '@/services/ai';
import type { Issue, IssueCategory, IssueStatus, IssueSeverity } from '@/types';
import { ISSUE_CATEGORIES, ISSUE_STATUSES, ISSUE_SEVERITIES } from '@/types';

export default function IssuesListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [smartSearching, setSmartSearching] = useState(false);

  const category = searchParams.get('category') as IssueCategory | null;
  const status = searchParams.get('status') as IssueStatus | null;
  const severity = searchParams.get('severity') as IssueSeverity | null;
  const search = searchParams.get('search') || '';
  const sortBy = searchParams.get('sortBy') || 'newest';

  useEffect(() => {
    fetchIssues();
  }, [category, status, severity, search, sortBy]);

  const fetchIssues = async () => {
    setLoading(true);
    try {
      const data = await issuesApi.getAll({
        category: category || undefined,
        status: status || undefined,
        severity: severity || undefined,
        search: search && search.length < 3 ? search : undefined,
        sortBy: (sortBy as 'newest' | 'oldest' | 'upvotes' | 'views' | 'priority') || 'newest',
        limit: 100,
      });

      let results = data || [];

      if (search && search.length >= 3) {
        setSmartSearching(true);
        try {
          const matchedIds = await smartSearch(
            search,
            results.map((i) => ({
              id: i.id,
              title: i.title,
              description: i.description,
              category: i.category,
              status: i.status,
            }))
          );
          if (matchedIds.length > 0) {
            results = results.filter((i) => matchedIds.includes(i.id));
          } else {
            const fallback = await issuesApi.getAll({
              category: category || undefined,
              status: status || undefined,
              severity: severity || undefined,
              search,
              limit: 100,
            });
            results = fallback || [];
          }
        } finally {
          setSmartSearching(false);
        }
      }

      setIssues(results);
    } catch (error) {
      console.error('Error fetching issues:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateFilter = (key: string, value: string | null) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) {
      newParams.set(key, value);
    } else {
      newParams.delete(key);
    }
    setSearchParams(newParams);
  };

  const clearFilters = () => {
    setSearchParams({});
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getStatusColor = (status: IssueStatus) => {
    const colors = ISSUE_STATUSES.find(s => s.value === status);
    return colors?.color || 'neutral';
  };

  const getSeverityColor = (severity: IssueSeverity) => {
    const colors = ISSUE_SEVERITIES.find(s => s.value === severity);
    return colors?.color || 'yellow';
  };

  const activeFilters = [category, status, severity].filter(Boolean);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">Issues</h1>
          <p className="text-neutral-600 dark:text-neutral-400 mt-1">
            Browse and filter community-reported issues
          </p>
        </div>
        <Link to="/issues/new" className="btn-primary">
          <Plus className="w-5 h-5 mr-2" />
          Report Issue
        </Link>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1 space-y-4">
          <div className="card p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
                <input
                  type="text"
                  placeholder="Search issues... (AI search for 3+ chars)"
                  defaultValue={search}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value) {
                      updateFilter('search', value);
                    } else {
                      updateFilter('search', null);
                    }
                  }}
                  className="input pl-10"
                />
              </div>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`btn-secondary ${showFilters ? 'bg-primary-50 text-primary-600' : ''}`}
              >
                <Filter className="w-5 h-5 mr-2" />
                Filters
                {activeFilters.length > 0 && (
                  <span className="ml-2 px-2 py-0.5 bg-primary-600 text-white text-xs rounded-full">
                    {activeFilters.length}
                  </span>
                )}
              </button>
            </div>

            <AnimatePresence>
              {showFilters && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-4 pt-4 border-t border-neutral-200 dark:border-neutral-700"
                >
                  <div className="grid sm:grid-cols-3 gap-4">
                    <div>
                      <label className="label">Category</label>
                      <select
                        value={category || ''}
                        onChange={(e) => updateFilter('category', e.target.value || null)}
                        className="select"
                      >
                        <option value="">All Categories</option>
                        {ISSUE_CATEGORIES.map(cat => (
                          <option key={cat.value} value={cat.value}>{cat.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="label">Status</label>
                      <select
                        value={status || ''}
                        onChange={(e) => updateFilter('status', e.target.value || null)}
                        className="select"
                      >
                        <option value="">All Statuses</option>
                        {ISSUE_STATUSES.map(s => (
                          <option key={s.value} value={s.value}>{s.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="label">Severity</label>
                      <select
                        value={severity || ''}
                        onChange={(e) => updateFilter('severity', e.target.value || null)}
                        className="select"
                      >
                        <option value="">All Severities</option>
                        {ISSUE_SEVERITIES.map(s => (
                          <option key={s.value} value={s.value}>{s.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {activeFilters.length > 0 && (
                    <button
                      onClick={clearFilters}
                      className="mt-4 text-sm text-primary-600 hover:text-primary-700 dark:text-primary-400"
                    >
                      Clear all filters
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="flex items-center justify-between text-sm text-neutral-500 dark:text-neutral-400">
            <span>
              {loading ? 'Loading...' : smartSearching ? 'AI searching...' : `${issues.length} issues found`}
            </span>
            <select
              value={sortBy}
              onChange={(e) => updateFilter('sortBy', e.target.value)}
              className="bg-transparent border-none focus:ring-0 cursor-pointer"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="priority">Highest Priority</option>
              <option value="upvotes">Most Upvoted</option>
              <option value="views">Most Viewed</option>
            </select>
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
            </div>
          ) : issues.length === 0 ? (
            <div className="card p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center">
                <MapPin className="w-8 h-8 text-neutral-400" />
              </div>
              <h3 className="text-lg font-medium text-neutral-900 dark:text-white mb-2">
                No issues found
              </h3>
              <p className="text-neutral-600 dark:text-neutral-400 mb-4">
                Try adjusting your filters or search query
              </p>
              <Link to="/issues/new" className="btn-primary">
                Report the First Issue
              </Link>
            </div>
          ) : (
            <div className="grid gap-4">
              <AnimatePresence mode="popLayout">
                {issues.map((issue, index) => (
                  <motion.div
                    key={issue.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Link
                      to={`/issues/${issue.id}`}
                      className="card-hover block p-6"
                    >
                      <div className="flex flex-col sm:flex-row gap-4">
                        {issue.images && issue.images.length > 0 ? (
                          <img
                            src={issue.images.find(img => img.is_primary)?.image_url || issue.images[0].image_url}
                            alt={issue.title}
                            className="w-full sm:w-32 h-32 object-cover rounded-lg"
                          />
                        ) : (
                          <div className="w-full sm:w-32 h-32 rounded-lg bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center">
                            <MapPin className="w-8 h-8 text-neutral-400" />
                          </div>
                        )}

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-4">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`badge badge-${
                                  getStatusColor(issue.status) === 'green' ? 'success' :
                                  getStatusColor(issue.status) === 'orange' ? 'warning' :
                                  getStatusColor(issue.status) === 'red' ? 'error' :
                                  getStatusColor(issue.status) === 'blue' ? 'primary' :
                                  'neutral'
                                }`}>
                                  {issue.status.replace('_', ' ')}
                                </span>
                                <span className={`badge badge-${
                                  getSeverityColor(issue.severity) === 'green' ? 'success' :
                                  getSeverityColor(issue.severity) === 'orange' ? 'warning' :
                                  getSeverityColor(issue.severity) === 'red' ? 'error' :
                                  'neutral'
                                }`}>
                                  {issue.severity}
                                </span>
                              </div>
                              <h3 className="mt-2 text-lg font-semibold text-neutral-900 dark:text-white truncate">
                                {issue.title}
                              </h3>
                              <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400 line-clamp-2">
                                {issue.description}
                              </p>
                            </div>
                          </div>

                          <div className="mt-4 flex items-center gap-4 text-sm text-neutral-500 dark:text-neutral-400">
                            <div className="flex items-center gap-1">
                              <User className="w-4 h-4" />
                              <span>{issue.is_anonymous ? 'Anonymous' : issue.profiles?.full_name || 'Unknown'}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock className="w-4 h-4" />
                              <span>{formatDate(issue.created_at)}</span>
                            </div>
                            {issue.address && (
                              <div className="flex items-center gap-1 truncate">
                                <MapPin className="w-4 h-4 flex-shrink-0" />
                                <span className="truncate">{issue.address}</span>
                              </div>
                            )}
                          </div>

                          <div className="mt-3 flex items-center gap-4">
                            <span className="text-sm">
                              <span className="font-medium text-green-600 dark:text-green-400">
                                {(issue as unknown as { upvotes?: number }).upvotes || 0}
                              </span>
                              <span className="text-neutral-500"> upvotes</span>
                            </span>
                            <span className="text-sm">
                              <span className="font-medium text-neutral-900 dark:text-white">
                                {issue.view_count}
                              </span>
                              <span className="text-neutral-500"> views</span>
                            </span>
                            <span className="text-sm">
                              <span className="font-medium text-primary-600 dark:text-primary-400">
                                {issue.verification_count}
                              </span>
                              <span className="text-neutral-500"> verifications</span>
                            </span>
                          </div>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
