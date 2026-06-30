-- Leaderboard scoring, badge awards, and period-based rankings

-- Point values (documented for maintainers)
-- Report issue: 10 | Issue resolved (reporter): 25 | Comment: 2 | Verify issue: 5

CREATE OR REPLACE FUNCTION ensure_leaderboard_row(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_user_id IS NULL THEN
    RETURN;
  END IF;

  INSERT INTO leaderboard (user_id)
  VALUES (p_user_id)
  ON CONFLICT (user_id) DO NOTHING;
END;
$$;

CREATE OR REPLACE FUNCTION try_award_badge(p_user_id uuid, p_badge_name text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_badge_id uuid;
  v_badge_points integer;
BEGIN
  IF p_user_id IS NULL THEN
    RETURN;
  END IF;

  SELECT id, points INTO v_badge_id, v_badge_points
  FROM badges
  WHERE name = p_badge_name;

  IF v_badge_id IS NULL THEN
    RETURN;
  END IF;

  IF EXISTS (
    SELECT 1 FROM user_badges
    WHERE user_id = p_user_id AND badge_id = v_badge_id
  ) THEN
    RETURN;
  END IF;

  INSERT INTO user_badges (user_id, badge_id)
  VALUES (p_user_id, v_badge_id);

  INSERT INTO notifications (user_id, type, title, message, data)
  VALUES (
    p_user_id,
    'badge_earned',
    'Badge earned!',
    'You earned the "' || p_badge_name || '" badge.',
    jsonb_build_object('badge_name', p_badge_name, 'badge_id', v_badge_id, 'points', v_badge_points)
  );
END;
$$;

CREATE OR REPLACE FUNCTION check_and_award_badges(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_lb leaderboard%ROWTYPE;
  v_verifications_on_reports integer;
BEGIN
  IF p_user_id IS NULL THEN
    RETURN;
  END IF;

  SELECT * INTO v_lb FROM leaderboard WHERE user_id = p_user_id;
  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF v_lb.issues_reported >= 1 THEN
    PERFORM try_award_badge(p_user_id, 'First Report');
  END IF;
  IF v_lb.issues_reported >= 10 THEN
    PERFORM try_award_badge(p_user_id, 'Community Reporter');
  END IF;
  IF v_lb.issues_reported >= 50 THEN
    PERFORM try_award_badge(p_user_id, 'Active Citizen');
  END IF;
  IF v_lb.comments_count >= 10 THEN
    PERFORM try_award_badge(p_user_id, 'Helpful Hand');
  END IF;
  IF v_lb.issues_resolved >= 5 THEN
    PERFORM try_award_badge(p_user_id, 'Problem Solver');
  END IF;

  SELECT COUNT(*)::integer INTO v_verifications_on_reports
  FROM issue_verifications iv
  JOIN issues i ON i.id = iv.issue_id
  WHERE i.user_id = p_user_id
    AND iv.verification_type = 'verify';

  IF v_verifications_on_reports >= 10 THEN
    PERFORM try_award_badge(p_user_id, 'Verified Reporter');
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION check_top_contributor_badges()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row RECORD;
BEGIN
  FOR v_row IN
    SELECT user_id
    FROM leaderboard
    WHERE score > 0
    ORDER BY score DESC
    LIMIT 10
  LOOP
    PERFORM try_award_badge(v_row.user_id, 'Top Contributor');
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION leaderboard_apply_delta(
  p_user_id uuid,
  p_score_delta integer DEFAULT 0,
  p_issues_reported_delta integer DEFAULT 0,
  p_issues_resolved_delta integer DEFAULT 0,
  p_comments_delta integer DEFAULT 0,
  p_verifications_delta integer DEFAULT 0
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_score integer;
BEGIN
  IF p_user_id IS NULL THEN
    RETURN;
  END IF;

  PERFORM ensure_leaderboard_row(p_user_id);

  UPDATE leaderboard
  SET
    score = GREATEST(0, score + p_score_delta),
    issues_reported = GREATEST(0, issues_reported + p_issues_reported_delta),
    issues_resolved = GREATEST(0, issues_resolved + p_issues_resolved_delta),
    comments_count = GREATEST(0, comments_count + p_comments_delta),
    verifications_count = GREATEST(0, verifications_count + p_verifications_delta),
    updated_at = now()
  WHERE user_id = p_user_id
  RETURNING score INTO v_score;

  UPDATE profiles
  SET contribution_score = COALESCE(v_score, 0)
  WHERE id = p_user_id;

  PERFORM check_and_award_badges(p_user_id);
  PERFORM check_top_contributor_badges();
END;
$$;

CREATE OR REPLACE FUNCTION recalculate_user_leaderboard(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_reported integer;
  v_resolved integer;
  v_comments integer;
  v_verifications integer;
  v_score integer;
BEGIN
  IF p_user_id IS NULL THEN
    RETURN;
  END IF;

  SELECT COUNT(*)::integer INTO v_reported
  FROM issues
  WHERE user_id = p_user_id;

  SELECT COUNT(*)::integer INTO v_resolved
  FROM issues
  WHERE user_id = p_user_id
    AND status IN ('resolved', 'closed');

  SELECT COUNT(*)::integer INTO v_comments
  FROM comments
  WHERE user_id = p_user_id;

  SELECT COUNT(*)::integer INTO v_verifications
  FROM issue_verifications
  WHERE user_id = p_user_id
    AND verification_type = 'verify';

  v_score := (v_reported * 10) + (v_resolved * 25) + (v_comments * 2) + (v_verifications * 5);

  INSERT INTO leaderboard (
    user_id,
    score,
    issues_reported,
    issues_resolved,
    comments_count,
    verifications_count,
    period
  )
  VALUES (
    p_user_id,
    v_score,
    v_reported,
    v_resolved,
    v_comments,
    v_verifications,
    'all_time'
  )
  ON CONFLICT (user_id) DO UPDATE SET
    score = EXCLUDED.score,
    issues_reported = EXCLUDED.issues_reported,
    issues_resolved = EXCLUDED.issues_resolved,
    comments_count = EXCLUDED.comments_count,
    verifications_count = EXCLUDED.verifications_count,
    updated_at = now();

  UPDATE profiles
  SET contribution_score = v_score
  WHERE id = p_user_id;

  PERFORM check_and_award_badges(p_user_id);
END;
$$;

CREATE OR REPLACE FUNCTION recalculate_all_leaderboards()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
BEGIN
  FOR v_user_id IN
    SELECT id FROM profiles
  LOOP
    PERFORM recalculate_user_leaderboard(v_user_id);
  END LOOP;

  PERFORM check_top_contributor_badges();
END;
$$;

-- Event triggers

CREATE OR REPLACE FUNCTION trg_leaderboard_issue_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.user_id IS NOT NULL THEN
    PERFORM leaderboard_apply_delta(NEW.user_id, 10, 1, 0, 0, 0);
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION trg_leaderboard_issue_resolve()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.user_id IS NOT NULL
     AND NEW.status IN ('resolved', 'closed')
     AND OLD.status NOT IN ('resolved', 'closed') THEN
    PERFORM leaderboard_apply_delta(NEW.user_id, 25, 0, 1, 0, 0);
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION trg_leaderboard_comment_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM leaderboard_apply_delta(NEW.user_id, 2, 0, 0, 1, 0);
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION trg_leaderboard_verification_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.verification_type = 'verify' THEN
      PERFORM leaderboard_apply_delta(NEW.user_id, 5, 0, 0, 0, 1);
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.verification_type IS DISTINCT FROM NEW.verification_type THEN
      IF OLD.verification_type = 'verify' AND NEW.verification_type <> 'verify' THEN
        PERFORM leaderboard_apply_delta(NEW.user_id, -5, 0, 0, 0, -1);
      ELSIF OLD.verification_type <> 'verify' AND NEW.verification_type = 'verify' THEN
        PERFORM leaderboard_apply_delta(NEW.user_id, 5, 0, 0, 0, 1);
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS leaderboard_on_issue_insert ON issues;
CREATE TRIGGER leaderboard_on_issue_insert
  AFTER INSERT ON issues
  FOR EACH ROW
  EXECUTE FUNCTION trg_leaderboard_issue_insert();

DROP TRIGGER IF EXISTS leaderboard_on_issue_resolve ON issues;
CREATE TRIGGER leaderboard_on_issue_resolve
  AFTER UPDATE OF status ON issues
  FOR EACH ROW
  EXECUTE FUNCTION trg_leaderboard_issue_resolve();

DROP TRIGGER IF EXISTS leaderboard_on_comment_insert ON comments;
CREATE TRIGGER leaderboard_on_comment_insert
  AFTER INSERT ON comments
  FOR EACH ROW
  EXECUTE FUNCTION trg_leaderboard_comment_insert();

DROP TRIGGER IF EXISTS leaderboard_on_verification_change ON issue_verifications;
CREATE TRIGGER leaderboard_on_verification_change
  AFTER INSERT OR UPDATE OF verification_type ON issue_verifications
  FOR EACH ROW
  EXECUTE FUNCTION trg_leaderboard_verification_change();

-- Create leaderboard row for new users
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

  INSERT INTO public.leaderboard (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Period-based leaderboard queries

CREATE OR REPLACE FUNCTION get_leaderboard(
  p_period text DEFAULT 'all_time',
  p_limit integer DEFAULT 50
)
RETURNS TABLE (
  id uuid,
  user_id uuid,
  score bigint,
  issues_reported bigint,
  issues_resolved bigint,
  comments_count bigint,
  verifications_count bigint,
  rank bigint,
  full_name text,
  avatar_url text,
  role user_role
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_since timestamptz;
BEGIN
  IF p_period = 'all_time' THEN
    RETURN QUERY
    SELECT
      l.id,
      l.user_id,
      l.score::bigint,
      l.issues_reported::bigint,
      l.issues_resolved::bigint,
      l.comments_count::bigint,
      l.verifications_count::bigint,
      RANK() OVER (ORDER BY l.score DESC, l.updated_at ASC)::bigint AS rank,
      p.full_name,
      p.avatar_url,
      p.role
    FROM leaderboard l
    JOIN profiles p ON p.id = l.user_id
    WHERE l.score > 0
    ORDER BY l.score DESC, l.updated_at ASC
    LIMIT p_limit;
    RETURN;
  END IF;

  v_since := CASE p_period
    WHEN 'weekly' THEN now() - interval '7 days'
    WHEN 'monthly' THEN now() - interval '30 days'
    WHEN 'daily' THEN now() - interval '1 day'
    ELSE now() - interval '100 years'
  END;

  RETURN QUERY
  WITH scored AS (
    SELECT
      p.id AS user_id,
      (
        COALESCE((
          SELECT COUNT(*)::integer * 10
          FROM issues i
          WHERE i.user_id = p.id AND i.created_at >= v_since
        ), 0)
        + COALESCE((
          SELECT COUNT(*)::integer * 25
          FROM issues i
          WHERE i.user_id = p.id
            AND i.created_at >= v_since
            AND i.status IN ('resolved', 'closed')
            AND COALESCE(i.resolved_at, i.updated_at) >= v_since
        ), 0)
        + COALESCE((
          SELECT COUNT(*)::integer * 2
          FROM comments c
          WHERE c.user_id = p.id AND c.created_at >= v_since
        ), 0)
        + COALESCE((
          SELECT COUNT(*)::integer * 5
          FROM issue_verifications iv
          WHERE iv.user_id = p.id
            AND iv.verification_type = 'verify'
            AND iv.created_at >= v_since
        ), 0)
      )::bigint AS score,
      COALESCE((
        SELECT COUNT(*)::bigint
        FROM issues i
        WHERE i.user_id = p.id AND i.created_at >= v_since
      ), 0) AS issues_reported,
      COALESCE((
        SELECT COUNT(*)::bigint
        FROM issues i
        WHERE i.user_id = p.id
          AND i.created_at >= v_since
          AND i.status IN ('resolved', 'closed')
          AND COALESCE(i.resolved_at, i.updated_at) >= v_since
      ), 0) AS issues_resolved,
      COALESCE((
        SELECT COUNT(*)::bigint
        FROM comments c
        WHERE c.user_id = p.id AND c.created_at >= v_since
      ), 0) AS comments_count,
      COALESCE((
        SELECT COUNT(*)::bigint
        FROM issue_verifications iv
        WHERE iv.user_id = p.id
          AND iv.verification_type = 'verify'
          AND iv.created_at >= v_since
      ), 0) AS verifications_count
    FROM profiles p
  )
  SELECT
    s.user_id AS id,
    s.user_id,
    s.score,
    s.issues_reported,
    s.issues_resolved,
    s.comments_count,
    s.verifications_count,
    RANK() OVER (ORDER BY s.score DESC)::bigint AS rank,
    p.full_name,
    p.avatar_url,
    p.role
  FROM scored s
  JOIN profiles p ON p.id = s.user_id
  WHERE s.score > 0
  ORDER BY s.score DESC
  LIMIT p_limit;
END;
$$;

CREATE OR REPLACE FUNCTION get_user_leaderboard_rank(
  p_user_id uuid,
  p_period text DEFAULT 'all_time'
)
RETURNS TABLE (
  id uuid,
  user_id uuid,
  score bigint,
  issues_reported bigint,
  issues_resolved bigint,
  comments_count bigint,
  verifications_count bigint,
  rank bigint,
  full_name text,
  avatar_url text,
  role user_role
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT g.*
  FROM get_leaderboard(p_period, 100000) g
  WHERE g.user_id = p_user_id

  UNION ALL

  SELECT
    p.id AS id,
    p.id AS user_id,
    0::bigint AS score,
    0::bigint AS issues_reported,
    0::bigint AS issues_resolved,
    0::bigint AS comments_count,
    0::bigint AS verifications_count,
    NULL::bigint AS rank,
    p.full_name,
    p.avatar_url,
    p.role
  FROM profiles p
  WHERE p.id = p_user_id
    AND NOT EXISTS (
      SELECT 1
      FROM get_leaderboard(p_period, 100000) g2
      WHERE g2.user_id = p_user_id
    )
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION get_leaderboard(text, integer) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION get_user_leaderboard_rank(uuid, text) TO anon, authenticated;

-- Backfill existing users and activity
SELECT recalculate_all_leaderboards();

INSERT INTO leaderboard (user_id)
SELECT id FROM profiles
ON CONFLICT (user_id) DO NOTHING;
