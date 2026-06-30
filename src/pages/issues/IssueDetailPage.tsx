import { useState, useEffect, lazy, Suspense } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  MapPin,
  Clock,
  User,
  ChevronUp,
  ChevronDown,
  MessageSquare,
  Bookmark,
  Share2,
  Flag,
  Calendar,
  CheckCircle,
  Loader2,
  Send,
  AlertCircle,
  Building2,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { issuesApi, commentsApi, votesApi, bookmarksApi, verificationsApi } from '@/services/api';
import { notifyNewComment, notifyVerification } from '@/services/notificationEvents';
import type { Issue, Comment, IssueTimeline, IssueStatus, IssueVerification } from '@/types';
import { ISSUE_CATEGORIES } from '@/types';
import toast from 'react-hot-toast';
import { formatDistanceToNow, format } from 'date-fns';
import AIAnalysisCard from '@/components/ai/AIAnalysisCard';
import PriorityBadge from '@/components/ai/PriorityBadge';
import VerificationCard from '@/components/ai/VerificationCard';
import ImageAnalysisPanel from '@/components/ai/ImageAnalysisPanel';
import Timeline from '@/components/ai/Timeline';
import MediaGallery from '@/components/media/MediaGallery';
import DuplicateReportModal from '@/components/issues/DuplicateReportModal';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icons in React
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const MapContainer = lazy(() => import('react-leaflet').then(mod => ({ default: mod.MapContainer })));
const TileLayer = lazy(() => import('react-leaflet').then(mod => ({ default: mod.TileLayer })));
const Marker = lazy(() => import('react-leaflet').then(mod => ({ default: mod.Marker })));
const Popup = lazy(() => import('react-leaflet').then(mod => ({ default: mod.Popup })));

function LocationMap({ latitude, longitude, title }: { latitude: number; longitude: number; title: string }) {
  return (
    <Suspense fallback={<div className="h-[250px] bg-neutral-100 dark:bg-neutral-800 animate-pulse" />}>
      <MapContainer
        center={[latitude, longitude]}
        zoom={16}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={[latitude, longitude]}>
          <Popup>{title}</Popup>
        </Marker>
      </MapContainer>
    </Suspense>
  );
}

export default function IssueDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [issue, setIssue] = useState<Issue | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [timeline, setTimeline] = useState<IssueTimeline[]>([]);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [userVote, setUserVote] = useState<number | null>(null);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [voteCounts, setVoteCounts] = useState({ upvotes: 0, downvotes: 0 });
  const [verifications, setVerifications] = useState<IssueVerification[]>([]);
  const [userVerification, setUserVerification] = useState<IssueVerification | null>(null);
  const [verificationStats, setVerificationStats] = useState({
    verifyCount: 0,
    disagreeCount: 0,
    total: 0,
    verificationPercentage: 0,
  });
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (id) {
      fetchIssue();
      fetchComments();
      fetchTimeline();
      fetchVerifications();
      if (user) {
        fetchUserVote();
        fetchBookmarkStatus();
        fetchUserVerification();
      }
    }
  }, [id, user]);

  const fetchIssue = async () => {
    try {
      const data = await issuesApi.getById(id!);
      setIssue(data);
      if (data?.votes) {
        const upvotes = data.votes.filter(v => v.vote_type === 1).length;
        const downvotes = data.votes.filter(v => v.vote_type === -1).length;
        setVoteCounts({ upvotes, downvotes });
      }
    } catch (error) {
      console.error('Error fetching issue:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchComments = async () => {
    try {
      const data = await commentsApi.getByIssue(id!);
      setComments(data || []);
    } catch (error) {
      console.error('Error fetching comments:', error);
    }
  };

  const fetchTimeline = async () => {
    try {
      const data = await issuesApi.getTimeline(id!);
      setTimeline(data || []);
    } catch (error) {
      console.error('Error fetching timeline:', error);
    }
  };

  const fetchUserVote = async () => {
    try {
      const vote = await votesApi.getUserVote(id!, user!.id);
      setUserVote(vote?.vote_type || null);
    } catch (error) {
      console.error('Error fetching user vote:', error);
    }
  };

  const fetchBookmarkStatus = async () => {
    try {
      const bookmarked = await bookmarksApi.isBookmarked(id!, user!.id);
      setIsBookmarked(bookmarked);
    } catch (error) {
      console.error('Error fetching bookmark status:', error);
    }
  };

  const fetchVerifications = async () => {
    try {
      const data = await verificationsApi.getByIssue(id!);
      setVerifications(data || []);
      const stats = await verificationsApi.getVerificationStats(id!);
      setVerificationStats(stats);
    } catch (error) {
      console.error('Error fetching verifications:', error);
    }
  };

  const fetchUserVerification = async () => {
    try {
      const verification = await verificationsApi.getUserVerification(id!, user!.id);
      setUserVerification(verification || null);
    } catch (error) {
      console.error('Error fetching user verification:', error);
    }
  };

  const handleVote = async (voteType: 1 | -1) => {
    if (!user) {
      toast.error('Please sign in to vote');
      return;
    }

    try {
      await votesApi.vote(id!, user.id, voteType);
      if (userVote === voteType) {
        setUserVote(null);
        setVoteCounts(prev => ({
          ...prev,
          [voteType === 1 ? 'upvotes' : 'downvotes']: prev[voteType === 1 ? 'upvotes' : 'downvotes'] - 1,
        }));
      } else {
        if (userVote !== null) {
          setVoteCounts(prev => ({
            upvotes: prev.upvotes + (userVote === 1 ? -1 : 0) + (voteType === 1 ? 1 : 0),
            downvotes: prev.downvotes + (userVote === -1 ? -1 : 0) + (voteType === -1 ? 1 : 0),
          }));
        } else {
          setVoteCounts(prev => ({
            ...prev,
            [voteType === 1 ? 'upvotes' : 'downvotes']: prev[voteType === 1 ? 'upvotes' : 'downvotes'] + 1,
          }));
        }
        setUserVote(voteType);
      }
      toast.success('Vote recorded');
    } catch (error) {
      toast.error('Failed to record vote');
    }
  };

  const handleBookmark = async () => {
    if (!user) {
      toast.error('Please sign in to bookmark');
      return;
    }

    try {
      const bookmarked = await bookmarksApi.toggle(id!, user.id);
      setIsBookmarked(bookmarked);
      toast.success(bookmarked ? 'Bookmarked!' : 'Bookmark removed');
    } catch (error) {
      toast.error('Failed to update bookmark');
    }
  };

  const handleComment = async (parentId?: string) => {
    if (!user) {
      toast.error('Please sign in to comment');
      return;
    }

    const text = parentId ? replyTo === parentId ? commentText : commentText : commentText;
    if (!text.trim()) return;

    try {
      await commentsApi.create(id!, user.id, text, parentId);
      if (issue) {
        await notifyNewComment(
          { id: issue.id, title: issue.title, user_id: issue.user_id },
          user.id,
          profile?.full_name || 'Someone'
        );
      }
      setCommentText('');
      setReplyTo(null);
      fetchComments();
      toast.success('Comment posted');
    } catch (error) {
      toast.error('Failed to post comment');
    }
  };

  const handleVerify = async (type: 'verify' | 'disagree') => {
    if (!user) {
      toast.error('Please sign in to verify');
      return;
    }

    try {
      await verificationsApi.verify(id!, user.id, type);
      if (issue) {
        await notifyVerification(
          { id: issue.id, title: issue.title, user_id: issue.user_id },
          user.id,
          profile?.full_name || 'Someone',
          type
        );
      }
      fetchVerifications();
      fetchUserVerification();
      toast.success(type === 'verify' ? 'Issue verified!' : 'Verification updated');
    } catch (error) {
      toast.error('Failed to verify issue');
    }
  };

  const canDeleteIssue =
    user &&
    issue &&
    (issue.user_id === user.id || profile?.role === 'admin');

  const handleDeleteIssue = async () => {
    if (!issue || !canDeleteIssue) return;

    const confirmed = window.confirm(
      'Delete this issue permanently? This cannot be undone.\n\nOnly use this if you reported it by mistake.'
    );
    if (!confirmed) return;

    setDeleting(true);
    try {
      await issuesApi.delete(issue.id);
      toast.success('Issue deleted');
      navigate(profile?.role === 'admin' ? '/admin' : '/dashboard');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete issue');
    } finally {
      setDeleting(false);
    }
  };

  const getStatusColor = (status: IssueStatus) => {
    const colors: Record<IssueStatus, string> = {
      reported: 'bg-neutral-500',
      verified: 'bg-blue-500',
      assigned: 'bg-purple-500',
      in_progress: 'bg-orange-500',
      resolved: 'bg-green-500',
      closed: 'bg-gray-500',
    };
    return colors[status];
  };

  const getCategoryLabel = (category: string) => {
    return ISSUE_CATEGORIES.find(c => c.value === category)?.label || category;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Loader2 className="w-10 h-10 animate-spin text-primary-600" />
      </div>
    );
  }

  if (!issue) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <AlertCircle className="w-16 h-16 mx-auto text-neutral-400 mb-4" />
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-white mb-2">
          Issue not found
        </h1>
        <p className="text-neutral-600 dark:text-neutral-400 mb-6">
          This issue may have been removed or doesn't exist.
        </p>
        <Link to="/issues" className="btn-primary">
          Browse Issues
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {((issue.images && issue.images.length > 0) || (issue.videos && issue.videos.length > 0)) && (
            <MediaGallery
              images={issue.images}
              videos={issue.videos}
              title={issue.title}
            />
          )}

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <div className="flex items-center gap-2 mb-3">
              <PriorityBadge score={issue.priority_score} />
              <span className={`badge ${
                issue.status === 'resolved' ? 'badge-success' :
                issue.status === 'in_progress' ? 'badge-warning' :
                'badge-neutral'
              }`}>
                {issue.status.replace('_', ' ')}
              </span>
              <span className="badge badge-neutral">{getCategoryLabel(issue.category)}</span>
              <span className={`badge ${
                issue.severity === 'critical' || issue.severity === 'high' ? 'badge-error' :
                issue.severity === 'medium' ? 'badge-warning' :
                'badge-success'
              }`}>
                {issue.severity}
              </span>
            </div>

            <h1 className="text-3xl font-bold text-neutral-900 dark:text-white mb-4">
              {issue.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-sm text-neutral-600 dark:text-neutral-400 mb-6">
              <div className="flex items-center gap-1">
                <User className="w-4 h-4" />
                <span>{issue.is_anonymous ? 'Anonymous' : issue.profiles?.full_name || 'Unknown'}</span>
              </div>
              <div className="flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                <span>{format(new Date(issue.created_at), 'PPP')}</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                <span>{formatDistanceToNow(new Date(issue.created_at), { addSuffix: true })}</span>
              </div>
            </div>

            <p className="text-neutral-700 dark:text-neutral-300 whitespace-pre-wrap leading-relaxed">
              {issue.description}
            </p>

            {/* AI Analysis Card */}
            {issue.ai_summary && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="mt-6"
              >
                <AIAnalysisCard issue={issue} />
              </motion.div>
            )}

            {/* Image Analysis Panel */}
            {issue.ai_image_analysis && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.16 }}
                className="mt-6"
              >
                <ImageAnalysisPanel analysis={issue.ai_image_analysis as any} />
              </motion.div>
            )}

            {/* Verification Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.17 }}
              className="mt-6"
            >
              <VerificationCard
                verifications={verifications}
                verificationStats={verificationStats}
                userVerification={userVerification}
                onVerify={() => handleVerify('verify')}
                onDisagree={() => handleVerify('disagree')}
              />
            </motion.div>

            {/* Timeline */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18 }}
              className="mt-6"
            >
              <Timeline timeline={timeline} currentStatus={issue.status} />
            </motion.div>
          </motion.div>

          {issue.latitude && issue.longitude && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="card p-4"
            >
              <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-3 flex items-center">
                <MapPin className="w-5 h-5 mr-2" />
                Location
              </h3>
              {issue.address && (
                <p className="text-neutral-600 dark:text-neutral-400 mb-3">{issue.address}</p>
              )}
              <div className="h-[250px] rounded-lg overflow-hidden">
                <LocationMap latitude={issue.latitude} longitude={issue.longitude} title={issue.title} />
              </div>
            </motion.div>
          )}

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="card p-6"
          >
            <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4 flex items-center">
              <MessageSquare className="w-5 h-5 mr-2" />
              Comments ({comments.length})
            </h3>

            {user ? (
              <div className="flex gap-3 mb-6">
                <div className="w-10 h-10 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center flex-shrink-0">
                  <User className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                </div>
                <div className="flex-1">
                  <textarea
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Add a comment..."
                    className="textarea min-h-[80px]"
                    rows={2}
                  />
                  <button
                    onClick={() => handleComment()}
                    disabled={!commentText.trim()}
                    className="btn-primary btn-sm mt-2"
                  >
                    <Send className="w-4 h-4 mr-1" />
                    Post
                  </button>
                </div>
              </div>
            ) : (
              <div className="mb-6 p-4 bg-neutral-50 dark:bg-neutral-900 rounded-lg text-center">
                <p className="text-neutral-600 dark:text-neutral-400">
                  <Link to="/login" className="text-primary-600 hover:text-primary-700">
                    Sign in
                  </Link>{' '}
                  to comment
                </p>
              </div>
            )}

            <div className="space-y-4">
              {comments.map((comment) => (
                <div key={comment.id} className="border-b border-neutral-200 dark:border-neutral-700 pb-4 last:border-0">
                  <div className="flex gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center flex-shrink-0">
                      {comment.profiles?.avatar_url ? (
                        <img
                          src={comment.profiles.avatar_url}
                          alt={comment.profiles.full_name || ''}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                      ) : (
                        <User className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-neutral-900 dark:text-white">
                          {comment.profiles?.full_name || 'Unknown'}
                        </span>
                        <span className="text-sm text-neutral-500">
                          {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
                        </span>
                      </div>
                      <p className="text-neutral-700 dark:text-neutral-300">{comment.content}</p>
                      {user && (
                        <button
                          onClick={() => setReplyTo(comment.id)}
                          className="text-sm text-primary-600 hover:text-primary-700 mt-1"
                        >
                          Reply
                        </button>
                      )}

                      {replyTo === comment.id && (
                        <div className="mt-3 flex gap-2">
                          <input
                            type="text"
                            placeholder="Write a reply..."
                            className="input flex-1"
                          />
                          <button
                            onClick={() => handleComment(comment.id)}
                            className="btn-primary btn-sm"
                          >
                            Reply
                          </button>
                          <button
                            onClick={() => setReplyTo(null)}
                            className="btn-secondary btn-sm"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        <div className="space-y-6">
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="card p-6 sticky top-24"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex gap-3">
                <button
                  onClick={() => handleVote(1)}
                  disabled={!user}
                  className={`btn ${userVote === 1 ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                >
                  <ChevronUp className="w-5 h-5" />
                  <span className="ml-1">{voteCounts.upvotes}</span>
                </button>
                <button
                  onClick={() => handleVote(-1)}
                  disabled={!user}
                  className={`btn ${userVote === -1 ? 'btn-danger' : 'btn-secondary'} btn-sm`}
                >
                  <ChevronDown className="w-5 h-5" />
                  <span className="ml-1">{voteCounts.downvotes}</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <button
                onClick={handleBookmark}
                disabled={!user}
                className={`btn w-full ${isBookmarked ? 'btn-primary' : 'btn-secondary'}`}
              >
                <Bookmark className={`w-5 h-5 mr-2 ${isBookmarked ? 'fill-current' : ''}`} />
                {isBookmarked ? 'Saved' : 'Save'}
              </button>
              <button className="btn btn-secondary w-full">
                <Share2 className="w-5 h-5 mr-2" />
                Share
              </button>
              <button
                onClick={() => setShowDuplicateModal(true)}
                className="btn btn-secondary w-full"
              >
                <Flag className="w-5 h-5 mr-2" />
                Report Duplicate
              </button>
              {canDeleteIssue && (
                <button
                  onClick={handleDeleteIssue}
                  disabled={deleting}
                  className="btn w-full border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                >
                  {deleting ? (
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  ) : (
                    <Trash2 className="w-5 h-5 mr-2" />
                  )}
                  Delete Report
                </button>
              )}
            </div>

            <div className="mt-6 pt-6 border-t border-neutral-200 dark:border-neutral-700">
              {issue.departments && (
                <div className="mb-4 p-3 rounded-xl bg-purple-50 dark:bg-purple-900/20 border border-purple-100 dark:border-purple-800">
                  <div className="flex items-center gap-2 text-sm font-medium text-purple-800 dark:text-purple-200">
                    <Building2 className="w-4 h-4" />
                    Assigned Department
                  </div>
                  <p className="text-sm text-purple-700 dark:text-purple-300 mt-1 font-semibold">
                    {issue.departments.name}
                  </p>
                </div>
              )}
              <h4 className="text-sm font-semibold text-neutral-900 dark:text-white mb-3">
                Status Timeline
              </h4>
              <div className="space-y-4">
                {timeline.map((event, index) => (
                  <div key={event.id} className="flex gap-3">
                    <div className="relative">
                      <div className={`w-8 h-8 rounded-full ${getStatusColor(event.status)} flex items-center justify-center`}>
                        <CheckCircle className="w-4 h-4 text-white" />
                      </div>
                      {index < timeline.length - 1 && (
                        <div className="absolute top-8 left-1/2 -translate-x-1/2 w-0.5 h-8 bg-neutral-200 dark:bg-neutral-700" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-neutral-900 dark:text-white capitalize">
                        {event.status.replace('_', ' ')}
                      </p>
                      <p className="text-sm text-neutral-500">
                        {formatDistanceToNow(new Date(event.created_at), { addSuffix: true })}
                      </p>
                      {event.note && (
                        <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
                          {event.note}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-neutral-200 dark:border-neutral-700">
              <h4 className="text-sm font-semibold text-neutral-900 dark:text-white mb-3">
                Statistics
              </h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-2xl font-bold text-primary-600 dark:text-primary-400">
                    {issue.view_count}
                  </p>
                  <p className="text-sm text-neutral-500">Views</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                    {issue.verification_count}
                  </p>
                  <p className="text-sm text-neutral-500">Verifications</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {showDuplicateModal && issue && user && (
        <DuplicateReportModal
          issue={issue}
          userId={user.id}
          reporterName={profile?.full_name || 'A user'}
          onClose={() => setShowDuplicateModal(false)}
          onSuccess={() => toast.success('Duplicate report submitted for review')}
        />
      )}
    </div>
  );
}
