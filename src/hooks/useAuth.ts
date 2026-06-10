/**
 * Public accessor for the auth context.
 *
 * Throws when used outside `<AuthProvider>` — that's a programming bug, not a
 * runtime condition, so failing loudly during development is the right call.
 */
import { useContext } from "react";
import { AuthContext, type AuthContextValue } from "../contexts/AuthContext";

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth() must be called inside <AuthProvider>");
  }
  return ctx;
};
