import { useEffect } from "react";
import { useNavigate } from "react-router";
import { motion } from "motion/react";
import { useAuth } from "../../hooks/useAuth";
import { DEV_SKIP_AUTH, getDevRole } from "../../config/devAuth";
import { dashboardPathForRole } from "../../types/user";
import { getUserProfile } from "../../services/profileService";
import {
  BUSINESS_PROFILE_SETUP_PATH,
  isBusinessProfileComplete,
} from "../../utils/businessProfileCompletion";
import { hasPendingAdminPassword } from "../../services/adminSessionFlags";

export default function SplashScreen() {
  const navigate = useNavigate();
  const { loading, firebaseUser, currentUser, isAuthenticated } = useAuth();

  useEffect(() => {
    if (DEV_SKIP_AUTH) {
      navigate(dashboardPathForRole(getDevRole()), { replace: true });
      return;
    }

    const minDelay = new Promise<void>((resolve) => setTimeout(resolve, 2500));

    (async () => {
      await minDelay;
      if (loading) {
        navigate("/login", { replace: true });
        return;
      }

      if (isAuthenticated && currentUser) {
        if (currentUser.mustChangePassword) {
          navigate("/login", { replace: true });
          return;
        }
        if (currentUser.role === "business_owner") {
          const profile = await getUserProfile(currentUser.uid);
          navigate(
            isBusinessProfileComplete(profile) ? "/business" : BUSINESS_PROFILE_SETUP_PATH,
            { replace: true },
          );
        } else {
          navigate(dashboardPathForRole(currentUser.role), { replace: true });
        }
      } else if (firebaseUser && !currentUser) {
        navigate(hasPendingAdminPassword() ? "/login" : "/signup", { replace: true });
      } else {
        navigate("/login", { replace: true });
      }
    })();
  }, [loading, firebaseUser, currentUser, isAuthenticated, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary via-purple-700 to-purple-900 safe-y">
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6 }}
        className="text-center"
      >
        <motion.div
          initial={{ y: -20 }}
          animate={{ y: 0 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="mb-6"
        >
          <div className="w-24 h-24 mx-auto bg-white rounded-3xl flex items-center justify-center shadow-2xl">
            <span className="text-5xl font-bold text-primary">LM</span>
          </div>
        </motion.div>
        <motion.h1
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.5 }}
          className="text-4xl font-bold text-white mb-3"
        >
          LaSan Mart
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9, duration: 0.5 }}
          className="text-xl text-white/90"
        >
          Book. Track. Grow.
        </motion.p>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2, duration: 0.5 }}
          className="mt-8"
        >
          <div className="w-12 h-12 mx-auto border-4 border-white/30 border-t-white rounded-full animate-spin" />
        </motion.div>
      </motion.div>
    </div>
  );
}
