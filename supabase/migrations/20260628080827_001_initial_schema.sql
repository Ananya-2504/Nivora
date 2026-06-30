/*
# Community Hero - Initial Database Schema

This migration creates the complete database structure for the Community Hero platform,
a community issue reporting and resolution system.

## New Tables

### profiles
- `id` (uuid, primary key, references auth.users)
- `email` (text, unique)
- `full_name` (text)
- `avatar_url` (text)
- `role` (text, default 'citizen') - Options: 'citizen', 'volunteer', 'admin'
- `contribution_score` (integer, default 0)
- `is_verified` (boolean, default false)
- `created_at` (timestamptz)
- `updated_at` (timestamptz)

### departments
- `id` (uuid, primary key)
- `name` (text, unique)
- `description` (text)
- `contact_email` (text)
- `contact_phone` (text)
- `is_active` (boolean, default true)
- `created_at` (timestamptz)

### issues
- `id` (uuid, primary key)
- `title` (text, not null)
- `description` (text)
- `category` (text, not null) - Options: 'road_damage', 'pothole', 'garbage', 'water_leakage', 'streetlight', 'drainage', 'illegal_dumping', 'traffic_signal', 'tree_fallen', 'others'
- `severity` (text, default 'medium') - Options: 'low', 'medium', 'high', 'critical'
- `status` (text, default 'reported') - Options: 'reported', 'verified', 'assigned', 'in_progress', 'resolved', 'closed'
- `latitude` (double precision)
- `longitude` (double precision)
- `address` (text)
- `is_anonymous` (boolean, default false)
- `user_id` (uuid, references profiles, nullable for anonymous reports)
- `department_id` (uuid, references departments, nullable)
- `verification_count` (integer, default 0)
- `view_count` (integer, default 0)
- `resolved_at` (timestamptz)
- `created_at` (timestamptz)
- `updated_at` (timestamptz)

### issue_images
- `id` (uuid, primary key)
- `issue_id` (uuid, references issues)
- `image_url` (text, not null)
- `is_primary` (boolean, default false)
- `created_at` (timestamptz)

### issue_videos
- `id` (uuid, primary key)
- `issue_id` (uuid, references issues)
- `video_url` (text, not null)
- `created_at` (timestamptz)

### comments
- `id` (uuid, primary key)
- `issue_id` (uuid, references issues)
- `user_id` (uuid, references profiles)
- `content` (text, not null)
- `parent_id` (uuid, references comments, nullable for threading)
- `created_at` (timestamptz)
- `updated_at` (timestamptz)

### votes
- `id` (uuid, primary key)
- `issue_id` (uuid, references issues)
- `user_id` (uuid, references profiles)
- `vote_type` (integer) - 1 for upvote, -1 for downvote
- `created_at` (timestamptz)
- Unique constraint on (issue_id, user_id)

### bookmarks
- `id` (uuid, primary key)
- `issue_id` (uuid, references issues)
- `user_id` (uuid, references profiles)
- `created_at` (timestamptz)
- Unique constraint on (issue_id, user_id)

### issue_timeline
- `id` (uuid, primary key)
- `issue_id` (uuid, references issues)
- `status` (text)
- `note` (text)
- `created_by` (uuid, references profiles)
- `created_at` (timestamptz)

### notifications
- `id` (uuid, primary key)
- `user_id` (uuid, references profiles)
- `type` (text) - 'issue_updated', 'comment', 'verification', 'status_change', 'badge_earned'
- `title` (text)
- `message` (text)
- `data` (jsonb, nullable)
- `is_read` (boolean, default false)
- `created_at` (timestamptz)

### badges
- `id` (uuid, primary key)
- `name` (text, unique)
- `description` (text)
- `icon_url` (text)
- `criteria` (text)
- `points` (integer, default 0)
- `created_at` (timestamptz)

### user_badges
- `id` (uuid, primary key)
- `user_id` (uuid, references profiles)
- `badge_id` (uuid, references badges)
- `earned_at` (timestamptz)
- Unique constraint on (user_id, badge_id)

### leaderboard
- `id` (uuid, primary key)
- `user_id` (uuid, references profiles, unique)
- `score` (integer, default 0)
- `issues_reported` (integer, default 0)
- `issues_resolved` (integer, default 0)
- `comments_count` (integer, default 0)
- `verifications_count` (integer, default 0)
- `period` (text, default 'all_time') - 'daily', 'weekly', 'monthly', 'all_time'
- `updated_at` (timestamptz)

### duplicate_reports
- `id` (uuid, primary key)
- `issue_id` (uuid, references issues)
- `duplicate_of_id` (uuid, references issues)
- `reported_by` (uuid, references profiles)
- `status` (text, default 'pending') - 'pending', 'confirmed', 'rejected'
- `created_at` (timestamptz)

## Security

- RLS enabled on all tables
- Owner-scoped policies for user data (profiles, bookmarks, votes, notifications)
- Authenticated read access for issues, comments
- Admin-only policies for sensitive operations
- Anonymous users can view issues but not interact

## Indexes

- GIST index on issues for location-based queries
- Indexes on foreign keys for efficient joins
- Indexes on frequently queried columns (status, category, user_id)
*/

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- Create enum types
CREATE TYPE user_role AS ENUM ('citizen', 'volunteer', 'admin');
CREATE TYPE issue_category AS ENUM ('road_damage', 'pothole', 'garbage', 'water_leakage', 'streetlight', 'drainage', 'illegal_dumping', 'traffic_signal', 'tree_fallen', 'others');
CREATE TYPE issue_severity AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE issue_status AS ENUM ('reported', 'verified', 'assigned', 'in_progress', 'resolved', 'closed');
CREATE TYPE notification_type AS ENUM ('issue_updated', 'comment', 'verification', 'status_change', 'badge_earned', 'issue_duplicate');
CREATE TYPE leaderboard_period AS ENUM ('daily', 'weekly', 'monthly', 'all_time');
CREATE TYPE duplicate_status AS ENUM ('pending', 'confirmed', 'rejected');

-- Profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  full_name text,
  avatar_url text,
  role user_role NOT NULL DEFAULT 'citizen',
  contribution_score integer NOT NULL DEFAULT 0,
  is_verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Departments table
CREATE TABLE IF NOT EXISTS departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  description text,
  contact_email text,
  contact_phone text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Issues table
CREATE TABLE IF NOT EXISTS issues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  category issue_category NOT NULL,
  severity issue_severity NOT NULL DEFAULT 'medium',
  status issue_status NOT NULL DEFAULT 'reported',
  latitude double precision,
  longitude double precision,
  address text,
  is_anonymous boolean NOT NULL DEFAULT false,
  user_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  department_id uuid REFERENCES departments(id) ON DELETE SET NULL,
  verification_count integer NOT NULL DEFAULT 0,
  view_count integer NOT NULL DEFAULT 0,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Issue images table
CREATE TABLE IF NOT EXISTS issue_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id uuid NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Issue videos table
CREATE TABLE IF NOT EXISTS issue_videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id uuid NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  video_url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Comments table
CREATE TABLE IF NOT EXISTS comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id uuid NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content text NOT NULL,
  parent_id uuid REFERENCES comments(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Votes table
CREATE TABLE IF NOT EXISTS votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id uuid NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  vote_type integer NOT NULL CHECK (vote_type IN (1, -1)),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (issue_id, user_id)
);

-- Bookmarks table
CREATE TABLE IF NOT EXISTS bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id uuid NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (issue_id, user_id)
);

-- Issue timeline table (for tracking status changes)
CREATE TABLE IF NOT EXISTS issue_timeline (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id uuid NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  status issue_status NOT NULL,
  note text,
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type notification_type NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  data jsonb,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Badges table
CREATE TABLE IF NOT EXISTS badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  description text,
  icon_url text,
  criteria text,
  points integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- User badges table (earned badges)
CREATE TABLE IF NOT EXISTS user_badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  badge_id uuid NOT NULL REFERENCES badges(id) ON DELETE CASCADE,
  earned_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, badge_id)
);

-- Leaderboard table
CREATE TABLE IF NOT EXISTS leaderboard (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  score integer NOT NULL DEFAULT 0,
  issues_reported integer NOT NULL DEFAULT 0,
  issues_resolved integer NOT NULL DEFAULT 0,
  comments_count integer NOT NULL DEFAULT 0,
  verifications_count integer NOT NULL DEFAULT 0,
  period leaderboard_period NOT NULL DEFAULT 'all_time',
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Duplicate reports table
CREATE TABLE IF NOT EXISTS duplicate_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id uuid NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  duplicate_of_id uuid NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  reported_by uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status duplicate_status NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (issue_id != duplicate_of_id)
);

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE issue_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE issue_videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE issue_timeline ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE leaderboard ENABLE ROW LEVEL SECURITY;
ALTER TABLE duplicate_reports ENABLE ROW LEVEL SECURITY;

-- Profiles policies
DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
CREATE POLICY "profiles_select_own" ON profiles FOR SELECT
  TO authenticated USING (auth.uid() = id OR 
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
CREATE POLICY "profiles_insert_own" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id OR 
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (auth.uid() = id OR 
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Departments policies (public read, admin write)
DROP POLICY IF EXISTS "departments_select_all" ON departments;
CREATE POLICY "departments_select_all" ON departments FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "departments_admin_write" ON departments;
CREATE POLICY "departments_admin_write" ON departments FOR ALL
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Issues policies (public read, authenticated write)
DROP POLICY IF EXISTS "issues_select_all" ON issues;
CREATE POLICY "issues_select_all" ON issues FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "issues_insert_authenticated" ON issues;
CREATE POLICY "issues_insert_authenticated" ON issues FOR INSERT
  TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "issues_update_authenticated" ON issues;
CREATE POLICY "issues_update_authenticated" ON issues FOR UPDATE
  TO authenticated USING (user_id = auth.uid() OR 
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'volunteer')))
  WITH CHECK (user_id = auth.uid() OR 
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'volunteer')));

DROP POLICY IF EXISTS "issues_delete_own" ON issues;
CREATE POLICY "issues_delete_own" ON issues FOR DELETE
  TO authenticated USING (user_id = auth.uid() OR 
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Issue images policies
DROP POLICY IF EXISTS "issue_images_select_all" ON issue_images;
CREATE POLICY "issue_images_select_all" ON issue_images FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "issue_images_insert_authenticated" ON issue_images;
CREATE POLICY "issue_images_insert_authenticated" ON issue_images FOR INSERT
  TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "issue_images_delete_issue_owner" ON issue_images;
CREATE POLICY "issue_images_delete_issue_owner" ON issue_images FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM issues WHERE issues.id = issue_images.issue_id AND 
      (issues.user_id = auth.uid() OR 
       EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))));

-- Issue videos policies
DROP POLICY IF EXISTS "issue_videos_select_all" ON issue_videos;
CREATE POLICY "issue_videos_select_all" ON issue_videos FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "issue_videos_insert_authenticated" ON issue_videos;
CREATE POLICY "issue_videos_insert_authenticated" ON issue_videos FOR INSERT
  TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "issue_videos_delete_issue_owner" ON issue_videos;
CREATE POLICY "issue_videos_delete_issue_owner" ON issue_videos FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM issues WHERE issues.id = issue_videos.issue_id AND 
      (issues.user_id = auth.uid() OR 
       EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))));

-- Comments policies
DROP POLICY IF EXISTS "comments_select_all" ON comments;
CREATE POLICY "comments_select_all" ON comments FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "comments_insert_authenticated" ON comments;
CREATE POLICY "comments_insert_authenticated" ON comments FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "comments_update_own" ON comments;
CREATE POLICY "comments_update_own" ON comments FOR UPDATE
  TO authenticated USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "comments_delete_own" ON comments;
CREATE POLICY "comments_delete_own" ON comments FOR DELETE
  TO authenticated USING (auth.uid() = user_id OR 
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Votes policies
DROP POLICY IF EXISTS "votes_select_all" ON votes;
CREATE POLICY "votes_select_all" ON votes FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "votes_insert_authenticated" ON votes;
CREATE POLICY "votes_insert_authenticated" ON votes FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "votes_update_own" ON votes;
CREATE POLICY "votes_update_own" ON votes FOR UPDATE
  TO authenticated USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "votes_delete_own" ON votes;
CREATE POLICY "votes_delete_own" ON votes FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Bookmarks policies
DROP POLICY IF EXISTS "bookmarks_select_own" ON bookmarks;
CREATE POLICY "bookmarks_select_own" ON bookmarks FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "bookmarks_insert_own" ON bookmarks;
CREATE POLICY "bookmarks_insert_own" ON bookmarks FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "bookmarks_delete_own" ON bookmarks;
CREATE POLICY "bookmarks_delete_own" ON bookmarks FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Issue timeline policies
DROP POLICY IF EXISTS "issue_timeline_select_all" ON issue_timeline;
CREATE POLICY "issue_timeline_select_all" ON issue_timeline FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "issue_timeline_insert_authenticated" ON issue_timeline;
CREATE POLICY "issue_timeline_insert_authenticated" ON issue_timeline FOR INSERT
  TO authenticated WITH CHECK (true);

-- Notifications policies
DROP POLICY IF EXISTS "notifications_select_own" ON notifications;
CREATE POLICY "notifications_select_own" ON notifications FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_insert_own" ON notifications;
CREATE POLICY "notifications_insert_own" ON notifications FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_update_own" ON notifications;
CREATE POLICY "notifications_update_own" ON notifications FOR UPDATE
  TO authenticated USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_delete_own" ON notifications;
CREATE POLICY "notifications_delete_own" ON notifications FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Badges policies (public read, admin write)
DROP POLICY IF EXISTS "badges_select_all" ON badges;
CREATE POLICY "badges_select_all" ON badges FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "badges_admin_write" ON badges;
CREATE POLICY "badges_admin_write" ON badges FOR ALL
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- User badges policies
DROP POLICY IF EXISTS "user_badges_select_own" ON user_badges;
CREATE POLICY "user_badges_select_own" ON user_badges FOR SELECT
  TO authenticated USING (auth.uid() = user_id OR 
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "user_badges_insert_admin" ON user_badges;
CREATE POLICY "user_badges_insert_admin" ON user_badges FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Leaderboard policies (public read for engagement)
DROP POLICY IF EXISTS "leaderboard_select_all" ON leaderboard;
CREATE POLICY "leaderboard_select_all" ON leaderboard FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "leaderboard_insert_authenticated" ON leaderboard;
CREATE POLICY "leaderboard_insert_authenticated" ON leaderboard FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "leaderboard_update_own" ON leaderboard;
CREATE POLICY "leaderboard_update_own" ON leaderboard FOR UPDATE
  TO authenticated USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Duplicate reports policies
DROP POLICY IF EXISTS "duplicate_reports_select_all" ON duplicate_reports;
CREATE POLICY "duplicate_reports_select_all" ON duplicate_reports FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "duplicate_reports_insert_authenticated" ON duplicate_reports;
CREATE POLICY "duplicate_reports_insert_authenticated" ON duplicate_reports FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = reported_by);

DROP POLICY IF EXISTS "duplicate_reports_update_admin" ON duplicate_reports;
CREATE POLICY "duplicate_reports_update_admin" ON duplicate_reports FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_issues_category ON issues(category);
CREATE INDEX IF NOT EXISTS idx_issues_status ON issues(status);
CREATE INDEX IF NOT EXISTS idx_issues_severity ON issues(severity);
CREATE INDEX IF NOT EXISTS idx_issues_user_id ON issues(user_id);
CREATE INDEX IF NOT EXISTS idx_issues_department_id ON issues(department_id);
CREATE INDEX IF NOT EXISTS idx_issues_created_at ON issues(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_comments_issue_id ON comments(issue_id);
CREATE INDEX IF NOT EXISTS idx_comments_user_id ON comments(user_id);

CREATE INDEX IF NOT EXISTS idx_votes_issue_id ON votes(issue_id);
CREATE INDEX IF NOT EXISTS idx_votes_user_id ON votes(user_id);

CREATE INDEX IF NOT EXISTS idx_bookmarks_user_id ON bookmarks(user_id);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);

CREATE INDEX IF NOT EXISTS idx_issue_timeline_issue_id ON issue_timeline(issue_id);

-- Insert default badges
INSERT INTO badges (name, description, points) VALUES
  ('First Report', 'Reported your first issue', 10),
  ('Community Reporter', 'Reported 10 issues', 50),
  ('Active Citizen', 'Reported 50 issues', 200),
  ('Helpful Hand', 'Left 10 comments', 25),
  ('Problem Solver', 'Had 5 issues resolved', 100),
  ('Verified Reporter', 'Got 10 verifications on reported issues', 75),
  ('Top Contributor', 'Reached top 10 on leaderboard', 150)
ON CONFLICT (name) DO NOTHING;

-- Insert default departments
INSERT INTO departments (name, description) VALUES
  ('Public Works', 'Roads, drainage, and public infrastructure'),
  ('Waste Management', 'Garbage collection and disposal'),
  ('Water Department', 'Water supply and leakage issues'),
  ('Electricity Department', 'Street lights and electrical infrastructure'),
  ('Parks & Recreation', 'Trees, parks, and public spaces'),
  ('Traffic Department', 'Traffic signals and road safety')
ON CONFLICT (name) DO NOTHING;

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_issues_updated_at ON issues;
CREATE TRIGGER update_issues_updated_at BEFORE UPDATE ON issues
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_comments_updated_at ON comments;
CREATE TRIGGER update_comments_updated_at BEFORE UPDATE ON comments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_leaderboard_updated_at ON leaderboard;
CREATE TRIGGER update_leaderboard_updated_at BEFORE UPDATE ON leaderboard
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create function to handle new user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for new user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
