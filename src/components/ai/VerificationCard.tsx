import { Check, X, Users, Upload, MessageSquare } from 'lucide-react';
import type { IssueVerification } from '@/types';

interface VerificationCardProps {
  verifications: IssueVerification[];
  verificationStats: {
    verifyCount: number;
    disagreeCount: number;
    total: number;
    verificationPercentage: number;
  };
  userVerification?: IssueVerification | null;
  onVerify?: () => void;
  onDisagree?: () => void;
}

export default function VerificationCard({
  verifications,
  verificationStats,
  userVerification,
  onVerify,
  onDisagree,
}: VerificationCardProps) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Community Verification
          </h3>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-gray-900 dark:text-white">
            {verificationStats.verificationPercentage}%
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">Verified</div>
        </div>
      </div>

      {/* Verification Stats */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3">
          <div className="flex items-center gap-2 text-green-600 dark:text-green-400 mb-1">
            <Check className="w-4 h-4" />
            <span className="text-sm font-medium">Verified</span>
          </div>
          <div className="text-2xl font-bold text-green-700 dark:text-green-300">
            {verificationStats.verifyCount}
          </div>
        </div>
        <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-3">
          <div className="flex items-center gap-2 text-red-600 dark:text-red-400 mb-1">
            <X className="w-4 h-4" />
            <span className="text-sm font-medium">Disagreed</span>
          </div>
          <div className="text-2xl font-bold text-red-700 dark:text-red-300">
            {verificationStats.disagreeCount}
          </div>
        </div>
      </div>

      {/* User Actions */}
      {onVerify && onDisagree && (
        <div className="flex gap-2 mb-4">
          <button
            onClick={onVerify}
            disabled={!!userVerification}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
              userVerification?.verification_type === 'verify'
                ? 'bg-green-600 text-white cursor-default'
                : 'bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-400 dark:hover:bg-green-900/50'
            }`}
          >
            <Check className="w-4 h-4" />
            Verify
          </button>
          <button
            onClick={onDisagree}
            disabled={!!userVerification}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
              userVerification?.verification_type === 'disagree'
                ? 'bg-red-600 text-white cursor-default'
                : 'bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-400 dark:hover:bg-red-900/50'
            }`}
          >
            <X className="w-4 h-4" />
            Disagree
          </button>
        </div>
      )}

      {/* Recent Verifications */}
      {verifications.length > 0 && (
        <div>
          <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Recent Verifications
          </div>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {verifications.slice(0, 5).map((verification) => (
              <div
                key={verification.id}
                className="flex items-start gap-3 p-2 rounded-lg bg-gray-50 dark:bg-gray-700/50"
              >
                <div
                  className={`mt-0.5 ${
                    verification.verification_type === 'verify'
                      ? 'text-green-500'
                      : 'text-red-500'
                  }`}
                >
                  {verification.verification_type === 'verify' ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <X className="w-4 h-4" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      {verification.profiles?.full_name || 'Anonymous'}
                    </span>
                    {verification.evidence_url && (
                      <Upload className="w-3 h-3 text-gray-400" />
                    )}
                  </div>
                  {verification.note && (
                    <div className="flex items-start gap-1 mt-1">
                      <MessageSquare className="w-3 h-3 text-gray-400 mt-0.5 flex-shrink-0" />
                      <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2">
                        {verification.note}
                      </p>
                    </div>
                  )}
                </div>
                <span className="text-xs text-gray-400 whitespace-nowrap">
                  {new Date(verification.created_at).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {verifications.length === 0 && (
        <div className="text-center py-4 text-gray-500 dark:text-gray-400 text-sm">
          No verifications yet. Be the first to verify this issue!
        </div>
      )}
    </div>
  );
}
