-- AI Features Migration
-- Add AI-related fields to issues table

ALTER TABLE issues
ADD COLUMN IF NOT EXISTS ai_summary text,
ADD COLUMN IF NOT EXISTS ai_keywords jsonb,
ADD COLUMN IF NOT EXISTS ai_confidence jsonb,
ADD COLUMN IF NOT EXISTS ai_department_recommendation text,
ADD COLUMN IF NOT EXISTS ai_priority_prediction text,
ADD COLUMN IF NOT EXISTS ai_is_spam boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS ai_tags jsonb,
ADD COLUMN IF NOT EXISTS ai_analyzed_at timestamptz,
ADD COLUMN IF NOT EXISTS priority_score integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS ai_image_analysis jsonb;

-- Create issue_verifications table for community verification
CREATE TABLE IF NOT EXISTS issue_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id uuid NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  verification_type text NOT NULL CHECK (verification_type IN ('verify', 'disagree')),
  evidence_url text,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (issue_id, user_id)
);

-- Create indexes for AI features
CREATE INDEX IF NOT EXISTS idx_issues_priority_score ON issues(priority_score DESC);
CREATE INDEX IF NOT EXISTS idx_issues_ai_analyzed_at ON issues(ai_analyzed_at);
CREATE INDEX IF NOT EXISTS idx_issue_verifications_issue_id ON issue_verifications(issue_id);
CREATE INDEX IF NOT EXISTS idx_issue_verifications_user_id ON issue_verifications(user_id);

-- Enable RLS on issue_verifications
ALTER TABLE issue_verifications ENABLE ROW LEVEL SECURITY;

-- Policies for issue_verifications
DROP POLICY IF EXISTS "issue_verifications_select_all" ON issue_verifications;
CREATE POLICY "issue_verifications_select_all" ON issue_verifications FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "issue_verifications_insert_authenticated" ON issue_verifications;
CREATE POLICY "issue_verifications_insert_authenticated" ON issue_verifications FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "issue_verifications_delete_own" ON issue_verifications;
CREATE POLICY "issue_verifications_delete_own" ON issue_verifications FOR DELETE
  TO authenticated USING (auth.uid() = user_id);
