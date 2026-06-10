/**
 * Centered spinner used by route guards while the initial auth check resolves.
 * Kept visually consistent with the existing splash screen so the transition
 * doesn't feel jarring.
 */
export default function AuthLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
    </div>
  );
}
