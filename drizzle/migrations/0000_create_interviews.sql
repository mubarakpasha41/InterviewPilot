CREATE TABLE public.interviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  role_title text NOT NULL,
  level text NOT NULL,
  focus text NOT NULL DEFAULT 'Mixed',
  mode text NOT NULL DEFAULT 'voice',
  job_description text NOT NULL,
  questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  transcript jsonb NOT NULL DEFAULT '[]'::jsonb,
  feedback jsonb NOT NULL,
  overall_score integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX interviews_user_id_created_at_idx ON public.interviews (user_id, created_at DESC);

GRANT SELECT, INSERT, DELETE ON public.interviews TO authenticated;
GRANT ALL ON public.interviews TO service_role;

ALTER TABLE public.interviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read their own interviews" ON public.interviews
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users add their own interviews" ON public.interviews
  FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users delete their own interviews" ON public.interviews
  FOR DELETE TO authenticated USING (user_id = (select auth.uid()));