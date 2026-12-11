import { createContext, useContext } from "react";
import type { Session } from "@supabase/supabase-js";

/** Session state owned by the single auth listener in src/routes/__root.tsx. */
export type AuthState = { ready: boolean; session: Session | null };

export const AuthContext = createContext<AuthState>({ ready: false, session: null });

export function useAuth() {
  return useContext(AuthContext);
}
