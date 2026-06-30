-- Fix infinite recursion in RLS policies
-- Replace circular profile queries with auth.jwt() checks

-- Drop and recreate profiles policies without circular references
DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
CREATE POLICY "profiles_select_own" ON profiles FOR SELECT
  TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
CREATE POLICY "profiles_insert_own" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Add a policy for admins to view all profiles
DROP POLICY IF EXISTS "profiles_admin_select_all" ON profiles;
CREATE POLICY "profiles_admin_select_all" ON profiles FOR SELECT
  TO authenticated USING (
    auth.jwt() ->> 'role' = 'admin'
  );

-- Update departments policies to use auth.jwt() instead of querying profiles
DROP POLICY IF EXISTS "departments_admin_write" ON departments;
CREATE POLICY "departments_admin_write" ON departments FOR ALL
  TO authenticated USING (auth.jwt() ->> 'role' = 'admin')
  WITH CHECK (auth.jwt() ->> 'role' = 'admin');

-- Update issues policies to use auth.jwt() for admin checks
DROP POLICY IF EXISTS "issues_update_authenticated" ON issues;
CREATE POLICY "issues_update_authenticated" ON issues FOR UPDATE
  TO authenticated USING (user_id = auth.uid() OR auth.jwt() ->> 'role' IN ('admin', 'volunteer'))
  WITH CHECK (user_id = auth.uid() OR auth.jwt() ->> 'role' IN ('admin', 'volunteer'));

DROP POLICY IF EXISTS "issues_delete_own" ON issues;
CREATE POLICY "issues_delete_own" ON issues FOR DELETE
  TO authenticated USING (user_id = auth.uid() OR auth.jwt() ->> 'role' = 'admin');

-- Update issue_images policies
DROP POLICY IF EXISTS "issue_images_delete_issue_owner" ON issue_images;
CREATE POLICY "issue_images_delete_issue_owner" ON issue_images FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM issues WHERE issues.id = issue_images.issue_id AND 
      (issues.user_id = auth.uid() OR auth.jwt() ->> 'role' = 'admin')));

-- Update issue_videos policies
DROP POLICY IF EXISTS "issue_videos_delete_issue_owner" ON issue_videos;
CREATE POLICY "issue_videos_delete_issue_owner" ON issue_videos FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM issues WHERE issues.id = issue_videos.issue_id AND 
      (issues.user_id = auth.uid() OR auth.jwt() ->> 'role' = 'admin')));

-- Update comments policies
DROP POLICY IF EXISTS "comments_delete_own" ON comments;
CREATE POLICY "comments_delete_own" ON comments FOR DELETE
  TO authenticated USING (auth.uid() = user_id OR auth.jwt() ->> 'role' = 'admin');

-- Update votes policies
DROP POLICY IF EXISTS "votes_delete_own" ON votes;
CREATE POLICY "votes_delete_own" ON votes FOR DELETE
  TO authenticated USING (auth.uid() = user_id OR auth.jwt() ->> 'role' = 'admin');

-- Update bookmarks policies
DROP POLICY IF EXISTS "bookmarks_delete_own" ON bookmarks;
CREATE POLICY "bookmarks_delete_own" ON bookmarks FOR DELETE
  TO authenticated USING (auth.uid() = user_id OR auth.jwt() ->> 'role' = 'admin');

-- Update issue_timeline policies
DROP POLICY IF EXISTS "issue_timeline_delete_own" ON issue_timeline;
CREATE POLICY "issue_timeline_delete_own" ON issue_timeline FOR DELETE
  TO authenticated USING (auth.jwt() ->> 'role' = 'admin');

-- Update notifications policies
DROP POLICY IF EXISTS "notifications_delete_own" ON notifications;
CREATE POLICY "notifications_delete_own" ON notifications FOR DELETE
  TO authenticated USING (auth.uid() = user_id OR auth.jwt() ->> 'role' = 'admin');

-- Update user_badges policies
DROP POLICY IF EXISTS "user_badges_delete_own" ON user_badges;
CREATE POLICY "user_badges_delete_own" ON user_badges FOR DELETE
  TO authenticated USING (auth.uid() = user_id OR auth.jwt() ->> 'role' = 'admin');

-- Update leaderboard policies
DROP POLICY IF EXISTS "leaderboard_delete_own" ON leaderboard;
CREATE POLICY "leaderboard_delete_own" ON leaderboard FOR DELETE
  TO authenticated USING (auth.jwt() ->> 'role' = 'admin');

-- Update duplicate_reports policies
DROP POLICY IF EXISTS "duplicate_reports_delete_own" ON duplicate_reports;
CREATE POLICY "duplicate_reports_delete_own" ON duplicate_reports FOR DELETE
  TO authenticated USING (auth.jwt() ->> 'role' = 'admin');
