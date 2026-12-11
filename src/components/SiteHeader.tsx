import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";

import { Logo } from "./Logo";
import { btnGhost, btnPrimary } from "./styles";

export function SiteHeader() {
  const { ready, session } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  return (
    <header className="mx-auto grid w-full max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-5">
      <Link to="/" className="min-w-0" aria-label="InterviewPilot home">
        <Logo />
      </Link>
      <nav className="flex items-center gap-1">
        {!ready ? null : session ? (
          <>
            <Link to="/dashboard" className={btnGhost}>
              My interviews
            </Link>
            <button type="button" onClick={handleSignOut} className={btnGhost}>
              Sign out
            </button>
          </>
        ) : (
          <Link to="/auth" className={btnPrimary}>
            Sign in
          </Link>
        )}
      </nav>
    </header>
  );
}
