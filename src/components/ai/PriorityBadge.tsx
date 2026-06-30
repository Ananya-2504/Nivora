import { AlertCircle, AlertTriangle, Info, Zap } from 'lucide-react';

interface PriorityBadgeProps {
  score: number;
  size?: 'sm' | 'md' | 'lg';
}

export default function PriorityBadge({ score, size = 'md' }: PriorityBadgeProps) {
  const getPriorityLevel = (score: number) => {
    if (score >= 75) return { level: 'Critical', color: 'red', icon: Zap };
    if (score >= 50) return { level: 'High', color: 'orange', icon: AlertTriangle };
    if (score >= 25) return { level: 'Medium', color: 'yellow', icon: AlertCircle };
    return { level: 'Low', color: 'green', icon: Info };
  };

  const { level, color, icon: Icon } = getPriorityLevel(score);

  const sizeClasses = {
    sm: 'px-2 py-1 text-xs',
    md: 'px-3 py-1.5 text-sm',
    lg: 'px-4 py-2 text-base',
  };

  const colorClasses = {
    red: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-800',
    orange: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 border-orange-200 dark:border-orange-800',
    yellow: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400 border-yellow-200 dark:border-yellow-800',
    green: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-green-200 dark:border-green-800',
  };

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${sizeClasses[size]} ${colorClasses[color]}`}
    >
      <Icon className="w-3 h-3" />
      <span>{level}</span>
      <span className="opacity-70">({score})</span>
    </div>
  );
}
