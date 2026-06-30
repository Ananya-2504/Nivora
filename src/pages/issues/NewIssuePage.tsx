import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import {
  MapPin,
  AlertCircle,
  X,
  Loader2,
  Brain,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { issuesApi, departmentsApi } from '@/services/api';
import { storageApi } from '@/services/storage';
import { matchDepartment } from '@/services/routing';
import { notifyIssueStatusChange } from '@/services/notificationEvents';
import { analyzeIssue, analyzeImage, detectDuplicates, calculatePriorityScore } from '@/services/ai';
import type { IssueCategory, IssueSeverity, Department } from '@/types';
import { ISSUE_CATEGORIES, ISSUE_SEVERITIES } from '@/types';
import toast from 'react-hot-toast';
import AIAnalysisCard from '@/components/ai/AIAnalysisCard';
import ImageAnalysisPanel from '@/components/ai/ImageAnalysisPanel';
import MediaUploader from '@/components/media/MediaUploader';
import { getUserLocation, reverseGeocode } from '@/utils/geo';

interface IssueForm {
  title: string;
  description: string;
  category: IssueCategory;
  severity: IssueSeverity;
  latitude: number;
  longitude: number;
  address: string;
  is_anonymous: boolean;
}

export default function NewIssuePage() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [images, setImages] = useState<File[]>([]);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [video, setVideo] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [matchedDepartment, setMatchedDepartment] = useState<Department | null>(null);
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [imageAnalysis, setImageAnalysis] = useState<any>(null);
  const [duplicates, setDuplicates] = useState<any[]>([]);
  const [showDuplicateWarning, setShowDuplicateWarning] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm<IssueForm>({
    defaultValues: {
      is_anonymous: false,
      severity: 'medium',
      category: 'road_damage',
    },
  });

  useEffect(() => {
    departmentsApi.getAll().then(setDepartments).catch(console.error);
  }, []);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (images.length + files.length > 5) {
      toast.error('Maximum 5 images allowed');
      return;
    }
    setImages(prev => [...prev, ...files]);
    const urls = files.map(f => URL.createObjectURL(f));
    setImageUrls(prev => [...prev, ...urls]);
  };

  const removeImage = (index: number) => {
    URL.revokeObjectURL(imageUrls[index]);
    setImages(prev => prev.filter((_, i) => i !== index));
    setImageUrls(prev => prev.filter((_, i) => i !== index));
  };

  const handleVideoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 100 * 1024 * 1024) {
      toast.error('Video must be under 100MB');
      return;
    }

    if (videoUrl) URL.revokeObjectURL(videoUrl);
    setVideo(file);
    setVideoUrl(URL.createObjectURL(file));
    e.target.value = '';
  };

  const removeVideo = () => {
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    setVideo(null);
    setVideoUrl(null);
  };

  const handleGetLocation = () => {
    getUserLocation()
      .then(async (pos) => {
        setPosition(pos);
        setValue('latitude', pos.lat);
        setValue('longitude', pos.lng);
        const address = await reverseGeocode(pos.lat, pos.lng);
        if (address) setValue('address', address);
        toast.success('Location set');
      })
      .catch(() => toast.error('Could not get your location'));
  };

  const runAIAnalysis = async (title: string, description: string, category: string) => {
    setAiAnalyzing(true);
    try {
      // Analyze issue text
      const analysis = await analyzeIssue(title, description, category);
      if (analysis) {
        setAiAnalysis(analysis);
        
        // Auto-fill form with AI suggestions
        if (analysis.category && !category) {
          setValue('category', analysis.category);
        }
        if (analysis.severity) {
          setValue('severity', analysis.severity);
        }

        const dept = matchDepartment(
          analysis.departmentRecommendation,
          (analysis.category || category) as IssueCategory,
          departments
        );
        setMatchedDepartment(dept);
      }

      // Check for duplicates
      if (position) {
        const existingIssues = await issuesApi.getAll({ limit: 100 });
        const duplicateResults = await detectDuplicates(
          title,
          description,
          position.lat,
          position.lng,
          category,
          existingIssues
        );
        if (duplicateResults.length > 0) {
          setDuplicates(duplicateResults);
          setShowDuplicateWarning(true);
        }
      }

      // Analyze images if uploaded
      if (imageUrls.length > 0) {
        const imgAnalysis = await analyzeImage(imageUrls[0]);
        if (imgAnalysis) {
          setImageAnalysis(imgAnalysis);
        }
      }
    } catch (error) {
      console.error('AI analysis failed:', error);
    } finally {
      setAiAnalyzing(false);
    }
  };

  const onSubmit = async (data: IssueForm) => {
    if (!user) {
      toast.error('Please sign in to report an issue');
      navigate('/login');
      return;
    }

    if (showDuplicateWarning && duplicates.length > 0) {
      const confirmed = window.confirm(
        'Similar issues have been reported nearby. Do you want to continue anyway?'
      );
      if (!confirmed) {
        return;
      }
    }

    setLoading(true);
    setUploadProgress(0);

    try {
      // Calculate priority score using AI
      const priorityScore = aiAnalysis
        ? calculatePriorityScore(
            data.severity,
            0,
            0,
            0,
            aiAnalysis.priorityPrediction || data.severity
          )
        : 0;

      const routedDept = matchDepartment(
        aiAnalysis?.departmentRecommendation,
        data.category,
        departments
      );

      const issueData = {
        title: data.title,
        description: data.description,
        category: data.category,
        severity: data.severity,
        latitude: data.latitude || null,
        longitude: data.longitude || null,
        address: data.address || null,
        is_anonymous: data.is_anonymous,
        user_id: data.is_anonymous ? null : user.id,
        department_id: routedDept?.id || null,
        status: routedDept ? ('assigned' as const) : ('reported' as const),
        // Add AI analysis data
        ai_summary: aiAnalysis?.summary || null,
        ai_keywords: aiAnalysis?.keywords || null,
        ai_confidence: aiAnalysis?.confidence || null,
        ai_department_recommendation: aiAnalysis?.departmentRecommendation || null,
        ai_priority_prediction: aiAnalysis?.priorityPrediction || null,
        ai_is_spam: aiAnalysis?.isSpam || false,
        ai_tags: aiAnalysis?.tags || null,
        ai_analyzed_at: new Date().toISOString(),
        priority_score: priorityScore,
        ai_image_analysis: imageAnalysis || null,
      };

      const issue = await issuesApi.create(issueData);
      setUploadProgress(30);

      if (images.length > 0) {
        setUploadProgress(50);
        const uploadedUrls = await storageApi.uploadMultipleImages(images);
        setUploadProgress(80);

        for (let i = 0; i < uploadedUrls.length; i++) {
          await issuesApi.addImage(issue.id, uploadedUrls[i], i === 0);
        }
      }

      if (video) {
        setUploadProgress(85);
        const uploadedVideoUrl = await storageApi.uploadVideo(video);
        await issuesApi.addVideo(issue.id, uploadedVideoUrl);
      }

      setUploadProgress(100);
      await issuesApi.addTimelineEvent(
        issue.id,
        routedDept ? 'assigned' : 'reported',
        routedDept
          ? `Issue reported and auto-routed to ${routedDept.name}`
          : aiAnalysis?.summary || 'Issue reported',
        user.id
      );

      toast.success(
        routedDept
          ? `Issue reported and routed to ${routedDept.name}!`
          : 'Issue reported successfully with AI analysis!'
      );

      if (routedDept && !data.is_anonymous) {
        await notifyIssueStatusChange(
          { id: issue.id, title: data.title, user_id: user.id },
          'assigned',
          `Auto-routed to ${routedDept.name}`
        );
      }
      navigate(`/issues/${issue.id}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to report issue');
    } finally {
      setLoading(false);
      setUploadProgress(0);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">Report an Issue</h1>
        <p className="text-neutral-600 dark:text-neutral-400 mt-1">
          Help improve your community by reporting local problems
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4">
            Issue Details
          </h2>

          <div className="space-y-4">
            <div>
              <label htmlFor="title" className="label">Title *</label>
              <input
                id="title"
                {...register('title', {
                  required: 'Title is required',
                  minLength: { value: 10, message: 'Title must be at least 10 characters' },
                })}
                className="input"
                placeholder="Brief description of the issue"
                onBlur={(e) => {
                  const title = e.target.value;
                  const description = (document.getElementById('description') as HTMLTextAreaElement)?.value;
                  const category = (document.getElementById('category') as HTMLSelectElement)?.value;
                  if (title.length >= 10 && description.length >= 20) {
                    runAIAnalysis(title, description, category);
                  }
                }}
              />
              {errors.title && (
                <p className="text-sm text-red-500 mt-1 flex items-center">
                  <AlertCircle className="w-4 h-4 mr-1" />
                  {errors.title.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="description" className="label">Description *</label>
              <textarea
                id="description"
                {...register('description', {
                  required: 'Description is required',
                  minLength: { value: 20, message: 'Description must be at least 20 characters' },
                })}
                className="textarea"
                rows={4}
                placeholder="Provide detailed information about the issue..."
                onBlur={(e) => {
                  const description = e.target.value;
                  const title = (document.getElementById('title') as HTMLInputElement)?.value;
                  const category = (document.getElementById('category') as HTMLSelectElement)?.value;
                  if (title.length >= 10 && description.length >= 20) {
                    runAIAnalysis(title, description, category);
                  }
                }}
              />
              {errors.description && (
                <p className="text-sm text-red-500 mt-1 flex items-center">
                  <AlertCircle className="w-4 h-4 mr-1" />
                  {errors.description.message}
                </p>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="category" className="label">Category *</label>
                <select
                  id="category"
                  {...register('category', { required: 'Category is required' })}
                  className="select"
                >
                  {ISSUE_CATEGORIES.map(cat => (
                    <option key={cat.value} value={cat.value}>{cat.label}</option>
                  ))}
                </select>
                {errors.category && (
                  <p className="text-sm text-red-500 mt-1">{errors.category.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="severity" className="label">Severity *</label>
                <select
                  id="severity"
                  {...register('severity', { required: 'Severity is required' })}
                  className="select"
                >
                  {ISSUE_SEVERITIES.map(sev => (
                    <option key={sev.value} value={sev.value}>{sev.label}</option>
                  ))}
                </select>
                {errors.severity && (
                  <p className="text-sm text-red-500 mt-1">{errors.severity.message}</p>
                )}
              </div>
            </div>
          </div>

          {/* AI Analysis Button */}
          <div className="mt-4">
            <button
              type="button"
              onClick={() => {
                const title = (document.getElementById('title') as HTMLInputElement)?.value;
                const description = (document.getElementById('description') as HTMLTextAreaElement)?.value;
                const category = (document.getElementById('category') as HTMLSelectElement)?.value;
                runAIAnalysis(title, description, category);
              }}
              disabled={aiAnalyzing}
              className="flex items-center gap-2 px-4 py-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition-colors disabled:opacity-50"
            >
              <Brain className="w-4 h-4" />
              {aiAnalyzing ? 'Analyzing with AI...' : 'Analyze with AI'}
            </button>
          </div>

          {/* AI Analysis Results */}
          {aiAnalysis && (
            <div className="mt-6">
              <AIAnalysisCard
                issue={aiAnalysis as any}
                matchedDepartment={matchedDepartment}
              />
            </div>
          )}

          {/* Image Analysis Results */}
          {imageAnalysis && (
            <div className="mt-6">
              <ImageAnalysisPanel analysis={imageAnalysis as any} />
            </div>
          )}

          {/* Duplicate Warning */}
          {showDuplicateWarning && duplicates.length > 0 && (
            <div className="mt-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h4 className="font-semibold text-yellow-800 dark:text-yellow-200 mb-2">
                    Similar Issues Found Nearby
                  </h4>
                  <div className="space-y-2">
                    {duplicates.map((dup, idx) => (
                      <div key={idx} className="p-3 bg-white dark:bg-gray-800 rounded-lg">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-gray-900 dark:text-white">
                            {dup.issue.title}
                          </span>
                          <span className="text-sm text-gray-500">
                            {Math.round(dup.similarity * 100)}% similar
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {dup.issue.distance < 1
                            ? `${Math.round(dup.issue.distance * 1000)}m away`
                            : `${dup.issue.distance.toFixed(1)}km away`}
                        </p>
                        <button
                          type="button"
                          onClick={() => navigate(`/issues/${dup.issue.id}`)}
                          className="mt-2 text-sm text-purple-600 dark:text-purple-400 hover:underline"
                        >
                          View Issue →
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowDuplicateWarning(false)}
                      className="px-3 py-1.5 bg-yellow-600 text-white rounded-lg text-sm hover:bg-yellow-700"
                    >
                      Continue Anyway
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicates[0] && navigate(`/issues/${duplicates[0].issue.id}`)}
                      className="px-3 py-1.5 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg text-sm hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      Join Existing Report
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4">
            Photos & Video
          </h2>
          <MediaUploader
            imageUrls={imageUrls}
            video={video}
            videoUrl={videoUrl}
            onImageSelect={handleImageSelect}
            onVideoSelect={handleVideoSelect}
            onRemoveImage={removeImage}
            onRemoveVideo={removeVideo}
          />
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4 flex items-center">
            <MapPin className="w-5 h-5 mr-2" />
            Location
          </h2>

          <div className="space-y-4">
            <div>
              <label htmlFor="address" className="label">Address</label>
              <input
                id="address"
                {...register('address')}
                className="input"
                placeholder="Enter the address or use current location"
              />
            </div>

            <div>
              <button
                type="button"
                onClick={handleGetLocation}
                className="btn btn-secondary"
              >
                <MapPin className="w-5 h-5 mr-2" />
                Use Current Location
              </button>
              {position && (
                <p className="text-sm text-green-600 dark:text-green-400 mt-2">
                  Location set: {position.lat.toFixed(6)}, {position.lng.toFixed(6)}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="latitude" className="label">Latitude</label>
                <input
                  id="latitude"
                  type="number"
                  step="any"
                  {...register('latitude')}
                  className="input"
                  placeholder="e.g. 40.7128"
                />
              </div>
              <div>
                <label htmlFor="longitude" className="label">Longitude</label>
                <input
                  id="longitude"
                  type="number"
                  step="any"
                  {...register('longitude')}
                  className="input"
                  placeholder="e.g. -74.0060"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4">
            Visibility
          </h2>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              {...register('is_anonymous')}
              className="mt-1 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
            />
            <div>
              <span className="font-medium text-neutral-900 dark:text-white">
                Report Anonymously
              </span>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                Your identity will not be visible to other users
              </p>
            </div>
          </label>
        </div>

        {uploadProgress > 0 && (
          <div className="card p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                Uploading...
              </span>
              <span className="text-sm text-neutral-600 dark:text-neutral-400">
                {uploadProgress}%
              </span>
            </div>
            <div className="w-full bg-neutral-200 dark:bg-neutral-700 rounded-full h-2">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${uploadProgress}%` }}
                className="bg-primary-600 h-2 rounded-full"
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="btn-secondary"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="btn-primary min-w-[120px]"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              'Submit Report'
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
