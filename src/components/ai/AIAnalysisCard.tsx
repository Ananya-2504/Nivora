import { Brain, Sparkles, AlertTriangle, CheckCircle, XCircle, Building2, ArrowRight } from 'lucide-react';
import type { Issue, Department } from '@/types';

interface AIAnalysisCardProps {
  issue: Issue;
  matchedDepartment?: Department | null;
}

export default function AIAnalysisCard({ issue, matchedDepartment }: AIAnalysisCardProps) {
  if (!issue.ai_summary && !issue.ai_keywords) {
    return null;
  }

  const confidence = issue.ai_confidence || {};
  const keywords = issue.ai_keywords || {};
  const tags = issue.ai_tags || [];

  return (
    <div className="bg-gradient-to-br from-purple-50 to-indigo-50 dark:from-purple-900/20 dark:to-indigo-900/20 rounded-xl p-6 border border-purple-200 dark:border-purple-800">
      <div className="flex items-center gap-2 mb-4">
        <Brain className="w-5 h-5 text-purple-600 dark:text-purple-400" />
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">AI Analysis</h3>
        {issue.ai_analyzed_at && (
          <span className="text-xs text-gray-500 dark:text-gray-400 ml-auto">
            Analyzed {new Date(issue.ai_analyzed_at).toLocaleDateString()}
          </span>
        )}
      </div>

      {/* AI Summary */}
      {issue.ai_summary && (
        <div className="mb-4">
          <p className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed">
            {issue.ai_summary}
          </p>
        </div>
      )}

      {/* Confidence Scores */}
      {Object.keys(confidence).length > 0 && (
        <div className="mb-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
            <Sparkles className="w-4 h-4" />
            Confidence Scores
          </div>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(confidence).map(([key, value]) => (
              <div key={key} className="bg-white dark:bg-gray-800 rounded-lg p-2">
                <div className="text-xs text-gray-500 dark:text-gray-400 capitalize mb-1">
                  {key.replace(/([A-Z])/g, ' $1').trim()}
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-purple-500 rounded-full transition-all duration-300"
                      style={{ width: `${Math.round(value * 100)}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    {Math.round(value * 100)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Keywords */}
      {Object.keys(keywords).length > 0 && (
        <div className="mb-4">
          <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Extracted Keywords
          </div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(keywords)
              .sort(([, a], [, b]) => b - a)
              .slice(0, 8)
              .map(([keyword, score]) => (
                <span
                  key={keyword}
                  className="px-3 py-1 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-xs rounded-full border border-gray-200 dark:border-gray-700"
                >
                  {keyword} ({Math.round(score * 100)}%)
                </span>
              ))}
          </div>
        </div>
      )}

      {/* Tags */}
      {tags.length > 0 && (
        <div className="mb-4">
          <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            AI-Generated Tags
          </div>
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <span
                key={tag}
                className="px-3 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 text-xs rounded-full"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Department Recommendation */}
      {(issue.ai_department_recommendation || matchedDepartment) && (
        <div className="mb-4 p-4 rounded-xl bg-white/80 dark:bg-gray-800/80 border border-purple-100 dark:border-purple-800">
          <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-purple-500" />
            Department Routing
          </div>
          {issue.ai_department_recommendation && (
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
              AI recommends: <span className="font-medium">{issue.ai_department_recommendation}</span>
            </p>
          )}
          {matchedDepartment ? (
            <div className="flex items-center gap-2 text-sm font-medium text-green-700 dark:text-green-400">
              <ArrowRight className="w-4 h-4" />
              Auto-routed to {matchedDepartment.name}
            </div>
          ) : issue.departments ? (
            <div className="flex items-center gap-2 text-sm font-medium text-green-700 dark:text-green-400">
              <CheckCircle className="w-4 h-4" />
              Assigned to {issue.departments.name}
            </div>
          ) : null}
        </div>
      )}

      {/* Spam Detection */}
      {issue.ai_is_spam !== undefined && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
          {issue.ai_is_spam ? (
            <>
              <XCircle className="w-4 h-4 text-red-500" />
              <span className="text-sm text-red-600 dark:text-red-400">
                Flagged as potential spam
              </span>
            </>
          ) : (
            <>
              <CheckCircle className="w-4 h-4 text-green-500" />
              <span className="text-sm text-green-600 dark:text-green-400">
                Verified as legitimate report
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
