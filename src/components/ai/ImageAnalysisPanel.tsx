import { Camera, AlertTriangle, CheckCircle, Sparkles } from 'lucide-react';
import type { IssueSeverity } from '@/types';

interface DetectedObject {
  object: string;
  confidence: number;
  severity: IssueSeverity;
}

interface ImageAnalysisPanelProps {
  analysis: {
    detectedObjects: DetectedObject[];
    summary: string;
  } | null;
  isLoading?: boolean;
}

export default function ImageAnalysisPanel({ analysis, isLoading }: ImageAnalysisPanelProps) {
  if (isLoading) {
    return (
      <div className="bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 rounded-xl p-6 border border-blue-200 dark:border-blue-800">
        <div className="flex items-center gap-2 mb-4">
          <Camera className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Image Analysis
          </h3>
        </div>
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 dark:border-blue-400" />
        </div>
      </div>
    );
  }

  if (!analysis) {
    return null;
  }

  const { detectedObjects, summary } = analysis;

  const getSeverityColor = (severity: IssueSeverity) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-800';
      case 'high':
        return 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 border-orange-200 dark:border-orange-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400 border-yellow-200 dark:border-yellow-800';
      case 'low':
        return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-green-200 dark:border-green-800';
    }
  };

  const getSeverityIcon = (severity: IssueSeverity) => {
    switch (severity) {
      case 'critical':
      case 'high':
        return AlertTriangle;
      case 'medium':
      case 'low':
        return CheckCircle;
    }
  };

  return (
    <div className="bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 rounded-xl p-6 border border-blue-200 dark:border-blue-800">
      <div className="flex items-center gap-2 mb-4">
        <Camera className="w-5 h-5 text-blue-600 dark:text-blue-400" />
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Visual AI Analysis
        </h3>
        <Sparkles className="w-4 h-4 text-blue-500 ml-auto" />
      </div>

      {/* Summary */}
      {summary && (
        <div className="mb-4">
          <p className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed">
            {summary}
          </p>
        </div>
      )}

      {/* Detected Objects */}
      {detectedObjects.length > 0 ? (
        <div className="space-y-2">
          <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Detected Objects
          </div>
          {detectedObjects.map((obj, idx) => {
            const SeverityIcon = getSeverityIcon(obj.severity);
            return (
              <div
                key={idx}
                className="flex items-center gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700"
              >
                <SeverityIcon className="w-5 h-5 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900 dark:text-white capitalize">
                      {obj.object}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-xs rounded-full border ${getSeverityColor(obj.severity)}`}
                    >
                      {obj.severity}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500 rounded-full transition-all duration-300"
                        style={{ width: `${Math.round(obj.confidence * 100)}%` }}
                      />
                    </div>
                    <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                      {Math.round(obj.confidence * 100)}%
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-4 text-gray-500 dark:text-gray-400 text-sm">
          No issues detected in the image
        </div>
      )}
    </div>
  );
}
