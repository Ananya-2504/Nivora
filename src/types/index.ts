export type UserRole = 'citizen' | 'volunteer' | 'admin';
export type IssueCategory = 'road_damage' | 'pothole' | 'garbage' | 'water_leakage' | 'streetlight' | 'drainage' | 'illegal_dumping' | 'traffic_signal' | 'tree_fallen' | 'others';
export type IssueSeverity = 'low' | 'medium' | 'high' | 'critical';
export type IssueStatus = 'reported' | 'verified' | 'assigned' | 'in_progress' | 'resolved' | 'closed';
export type NotificationType = 'issue_updated' | 'comment' | 'verification' | 'status_change' | 'badge_earned' | 'issue_duplicate';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  contribution_score: number;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface Department {
  id: string;
  name: string;
  description: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Issue {
  id: string;
  title: string;
  description: string | null;
  category: IssueCategory;
  severity: IssueSeverity;
  status: IssueStatus;
  latitude: number | null;
  longitude: number | null;
  address: string | null;
  is_anonymous: boolean;
  user_id: string | null;
  department_id: string | null;
  verification_count: number;
  view_count: number;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
  ai_summary: string | null;
  ai_keywords: Record<string, number> | null;
  ai_confidence: Record<string, number> | null;
  ai_department_recommendation: string | null;
  ai_priority_prediction: string | null;
  ai_is_spam: boolean;
  ai_tags: string[] | null;
  ai_analyzed_at: string | null;
  priority_score: number;
  ai_image_analysis: Record<string, unknown> | null;
  profiles?: Profile;
  departments?: Department;
  images?: IssueImage[];
  videos?: IssueVideo[];
  comments?: Comment[];
  votes?: Vote[];
  verifications?: IssueVerification[];
}

export interface IssueImage {
  id: string;
  issue_id: string;
  image_url: string;
  is_primary: boolean;
  created_at: string;
}

export interface IssueVideo {
  id: string;
  issue_id: string;
  video_url: string;
  created_at: string;
}

export interface Comment {
  id: string;
  issue_id: string;
  user_id: string;
  content: string;
  parent_id: string | null;
  created_at: string;
  updated_at: string;
  profiles?: Profile;
  replies?: Comment[];
}

export interface Vote {
  id: string;
  issue_id: string;
  user_id: string;
  vote_type: number;
  created_at: string;
}

export interface Bookmark {
  id: string;
  issue_id: string;
  user_id: string;
  created_at: string;
  issue?: Issue;
}

export interface IssueTimeline {
  id: string;
  issue_id: string;
  status: IssueStatus;
  note: string | null;
  created_by: string | null;
  created_at: string;
  profiles?: Profile;
}

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  data: Record<string, unknown> | null;
  is_read: boolean;
  created_at: string;
}

export interface Badge {
  id: string;
  name: string;
  description: string | null;
  icon_url: string | null;
  criteria: string | null;
  points: number;
  created_at: string;
}

export interface UserBadge {
  id: string;
  user_id: string;
  badge_id: string;
  earned_at: string;
  badges?: Badge;
}

export interface LeaderboardEntry {
  id: string;
  user_id: string;
  score: number;
  issues_reported: number;
  issues_resolved: number;
  comments_count: number;
  verifications_count: number;
  rank?: number | null;
  profiles?: Profile;
}

export type LeaderboardPeriod = 'all_time' | 'weekly' | 'monthly';

export interface DuplicateReport {
  id: string;
  issue_id: string;
  duplicate_of_id: string;
  reported_by: string;
  status: 'pending' | 'confirmed' | 'rejected';
  created_at: string;
}

export interface IssueVerification {
  id: string;
  issue_id: string;
  user_id: string;
  verification_type: 'verify' | 'disagree';
  evidence_url: string | null;
  note: string | null;
  created_at: string;
  profiles?: Profile;
}

export const ISSUE_CATEGORIES: { value: IssueCategory; label: string }[] = [
  { value: 'road_damage', label: 'Road Damage' },
  { value: 'pothole', label: 'Pothole' },
  { value: 'garbage', label: 'Garbage' },
  { value: 'water_leakage', label: 'Water Leakage' },
  { value: 'streetlight', label: 'Streetlight' },
  { value: 'drainage', label: 'Drainage' },
  { value: 'illegal_dumping', label: 'Illegal Dumping' },
  { value: 'traffic_signal', label: 'Traffic Signal' },
  { value: 'tree_fallen', label: 'Tree Fallen' },
  { value: 'others', label: 'Others' },
];

export const ISSUE_SEVERITIES: { value: IssueSeverity; label: string; color: string }[] = [
  { value: 'low', label: 'Low', color: 'green' },
  { value: 'medium', label: 'Medium', color: 'yellow' },
  { value: 'high', label: 'High', color: 'orange' },
  { value: 'critical', label: 'Critical', color: 'red' },
];

export const ISSUE_STATUSES: { value: IssueStatus; label: string; color: string }[] = [
  { value: 'reported', label: 'Reported', color: 'neutral' },
  { value: 'verified', label: 'Verified', color: 'blue' },
  { value: 'assigned', label: 'Assigned', color: 'purple' },
  { value: 'in_progress', label: 'In Progress', color: 'orange' },
  { value: 'resolved', label: 'Resolved', color: 'green' },
  { value: 'closed', label: 'Closed', color: 'gray' },
];
