import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../../hooks/useAuth";
import { checkPhoneRegistered } from "../../services/userApiService";
import { preSendOtp, recordOtpVerifyFailed } from "../../services/sessionService";
import { completeInitialPasswordSetup, fetchLoginNextStep } from "../../services/adminAuthService";
import { setPendingAdminPassword } from "../../services/adminSessionFlags";
import { isValidPhone, maskPhone, toE164 } from "../../utils/phone";
import {
  BUSINESS_PROFILE_SETUP_PATH,
  isBusinessProfileComplete,
} from "../../utils/businessProfileCompletion";
import { getUserProfile } from "../../services/profileService";
import { dashboardPathForRole } from "../../types/user";

const RESEND_COOLDOWN_SECONDS = 30;
const OTP_VALIDITY_SECONDS = 5 * 60;

type LoginStep = "phone" | "otp" | "adminPassword" | "setNewPassword";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    login,
    verifyPhoneOtp,
    finalizeAuthSession,
    finalizeAdminAuthSession,
    refreshUser,
    isAuthenticated,
    currentUser,
  } = useAuth();

  const [phoneNumber, setPhoneNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [step, setStep] = useState<LoginStep>("phone");
  const [accountFound, setAccountFound] = useState(false);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const [otpExpiresIn, setOtpExpiresIn] = useState(0);
  const [notFoundError, setNotFoundError] = useState(false);
  const [maskedPhone, setMaskedPhone] = useState("");

  useEffect(() => {
    if (currentUser?.mustChangePassword && isAuthenticated) {
      setStep("setNewPassword");
      if (currentUser.phone) {
        setMaskedPhone(maskPhone(currentUser.phone));
      }
    }
  }, [currentUser, isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated || !currentUser || currentUser.mustChangePassword) return;

    (async () => {
      if (currentUser.role === "business_owner") {
        const profile = await getUserProfile(currentUser.uid);
        navigate(
          isBusinessProfileComplete(profile) ? "/business" : BUSINESS_PROFILE_SETUP_PATH,
          { replace: true },
        );
      } else {
        navigate(dashboardPathForRole(currentUser.role), { replace: true });
      }
    })();
  }, [isAuthenticated, currentUser, navigate]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const id = window.setInterval(() => {
      setResendIn((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendIn]);

  useEffect(() => {
    if (otpExpiresIn <= 0) return;
    const id = window.setInterval(() => {
      setOtpExpiresIn((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [otpExpiresIn]);

  const resetToPhone = () => {
    setStep("phone");
    setOtp("");
    setAdminPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setAccountFound(false);
    setOtpExpiresIn(0);
    setPendingAdminPassword(false);
  };

  const handleGenerateOtp = async () => {
    if (sending) return;
    setNotFoundError(false);
    setAccountFound(false);

    if (!isValidPhone(phoneNumber)) {
      toast.error("Please enter a valid mobile number");
      return;
    }

    const e164 = toE164(phoneNumber);
    setSending(true);
    try {
      const { exists } = await checkPhoneRegistered(e164);
      if (!exists) {
        setNotFoundError(true);
        setStep("phone");
        return;
      }

      await preSendOtp(e164);
      await login(phoneNumber);
      setAccountFound(true);
      setMaskedPhone(maskPhone(e164));
      setStep("otp");
      setResendIn(RESEND_COOLDOWN_SECONDS);
      setOtpExpiresIn(OTP_VALIDITY_SECONDS);
      toast.success("OTP sent to your mobile number");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to send OTP";
      toast.error(message);
    } finally {
      setSending(false);
    }
  };

  const handleResend = async () => {
    if (resendIn > 0 || sending) return;
    await handleGenerateOtp();
  };

  const handleVerifyOtp = async () => {
    if (verifying) return;
    if (otpExpiresIn <= 0) {
      toast.error("OTP expired. Please generate a new one.");
      return;
    }
    if (!otp || otp.trim().length !== 6) {
      toast.error("Enter the 6-digit OTP from your SMS");
      return;
    }

    setVerifying(true);
    try {
      await verifyPhoneOtp(otp);

      const nextStep = await fetchLoginNextStep();
      if (nextStep === "admin_password") {
        setStep("adminPassword");
        toast.success("OTP verified. Enter your password to continue.");
        return;
      }

      const profile = await finalizeAuthSession();
      setPendingAdminPassword(false);
      toast.success("Welcome back!");

      let destination = dashboardPathForRole(profile.role);
      if (profile.role === "business_owner") {
        const businessProfile = await getUserProfile(profile.uid);
        if (!isBusinessProfileComplete(businessProfile)) {
          destination = BUSINESS_PROFILE_SETUP_PATH;
        }
      }

      const redirectTo =
        (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? destination;
      navigate(redirectTo, { replace: true });
    } catch (error: unknown) {
      void recordOtpVerifyFailed(toE164(phoneNumber));
      const message = error instanceof Error ? error.message : "Incorrect OTP. Please try again.";
      toast.error(message);
      setOtp("");
    } finally {
      setVerifying(false);
    }
  };

  const handleAdminPasswordLogin = async () => {
    if (verifying) return;
    if (!adminPassword.trim()) {
      toast.error("Enter your password");
      return;
    }

    setVerifying(true);
    try {
      const profile = await finalizeAdminAuthSession(adminPassword);
      if (profile.mustChangePassword) {
        toast.success("Password verified. Create your new password to continue.");
        setStep("setNewPassword");
        return;
      }
      toast.success("Welcome back!");
      navigate("/provider", { replace: true });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Incorrect password. Please try again.";
      toast.error(message);
      setAdminPassword("");
    } finally {
      setVerifying(false);
    }
  };

  const handleSetNewPassword = async () => {
    if (verifying) return;
    if (newPassword.length < 8) {
      toast.error("New password must be at least 8 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setVerifying(true);
    try {
      await completeInitialPasswordSetup(newPassword);
      await refreshUser();
      toast.success("Welcome! You are now signed in.");
      navigate("/provider", { replace: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Could not set password";
      toast.error(message);
    } finally {
      setVerifying(false);
    }
  };

  const signupHref = phoneNumber.trim()
    ? `/signup?phone=${encodeURIComponent(phoneNumber.trim())}`
    : "/signup";

  return (
    <div className="min-h-screen flex flex-col bg-white safe-y">
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-10">
        <div className="w-full max-w-sm">
          <div className="text-center mb-10">
            <div className="w-16 h-16 mx-auto bg-primary rounded-2xl flex items-center justify-center mb-6">
              <span className="text-3xl font-bold text-white">LM</span>
            </div>
            <h1 className="text-2xl font-semibold text-gray-900">LaSan Mart</h1>
            <p className="text-sm text-gray-500 mt-2">Sign in to your account</p>
          </div>

          {step === "phone" && (
            <div className="space-y-3">
              <label className="block text-sm font-medium text-gray-700">Mobile Number</label>
              <input
                type="tel"
                placeholder="Enter mobile number"
                value={phoneNumber}
                onChange={(e) => {
                  setPhoneNumber(e.target.value);
                  setNotFoundError(false);
                  setAccountFound(false);
                }}
                disabled={sending}
                inputMode="tel"
                autoComplete="tel"
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary disabled:opacity-60"
              />

              {accountFound && (
                <div className="rounded-lg bg-green-50 border border-green-100 px-4 py-3 text-sm text-green-800 font-medium">
                  Account found.
                </div>
              )}

              {notFoundError && (
                <div className="space-y-3">
                  <div className="rounded-lg bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-700">
                    Mobile number does not exist. Please sign up to create an account.
                  </div>
                  <Link
                    to={signupHref}
                    className="flex w-full items-center justify-center py-3 bg-primary text-white text-sm font-semibold rounded-lg hover:opacity-90 transition"
                  >
                    Sign Up
                  </Link>
                </div>
              )}

              {!notFoundError && (
                <button
                  type="button"
                  onClick={handleGenerateOtp}
                  disabled={sending || !isValidPhone(phoneNumber)}
                  className="w-full py-3 bg-primary text-white text-sm font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50"
                >
                  {sending ? "Checking..." : "Generate OTP"}
                </button>
              )}
            </div>
          )}

          {step === "otp" && (
            <div className="space-y-3">
              <div className="rounded-lg bg-green-50 border border-green-100 px-4 py-3 text-sm text-green-800 font-medium">
                Account found.
              </div>
              <p className="text-sm text-center text-gray-500">
                Enter the OTP sent to {maskedPhone}
              </p>
              {otpExpiresIn > 0 ? (
                <p className="text-xs text-center text-gray-400">
                  OTP expires in {Math.floor(otpExpiresIn / 60)}:
                  {String(otpExpiresIn % 60).padStart(2, "0")}
                </p>
              ) : (
                <p className="text-xs text-center text-red-500">OTP expired — generate a new one</p>
              )}
              <input
                type="text"
                placeholder="Enter 6-digit OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D+/g, ""))}
                maxLength={6}
                inputMode="numeric"
                autoComplete="one-time-code"
                disabled={verifying || otpExpiresIn <= 0}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-center text-xl tracking-widest focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-60"
              />
              <button
                type="button"
                onClick={handleVerifyOtp}
                disabled={verifying || otpExpiresIn <= 0}
                className="w-full py-3 bg-primary text-white text-sm font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50"
              >
                {verifying ? "Verifying..." : "Continue"}
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button type="button" onClick={resetToPhone} className="text-primary font-medium">
                  Change number
                </button>
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resendIn > 0 || sending}
                  className="text-primary font-medium disabled:text-gray-400"
                >
                  {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend OTP"}
                </button>
              </div>
            </div>
          )}

          {step === "adminPassword" && (
            <div className="space-y-3">
              <div className="rounded-lg bg-green-50 border border-green-100 px-4 py-3 text-sm text-green-800 font-medium">
                OTP verified. Enter the one-time password from your admin.
              </div>
              <p className="text-sm text-center text-gray-500">Signing in as {maskedPhone}</p>
              <div className="relative">
                <input
                  type={showAdminPassword ? "text" : "password"}
                  placeholder="One-time password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  disabled={verifying}
                  autoComplete="current-password"
                  className="w-full px-4 py-3 pr-12 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowAdminPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                >
                  {showAdminPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <button
                type="button"
                onClick={handleAdminPasswordLogin}
                disabled={verifying || !adminPassword.trim()}
                className="w-full py-3 bg-primary text-white text-sm font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50"
              >
                {verifying ? "Verifying..." : "Continue"}
              </button>
              <button
                type="button"
                onClick={resetToPhone}
                className="w-full text-xs text-primary font-medium pt-1"
              >
                Start over
              </button>
            </div>
          )}

          {step === "setNewPassword" && (
            <div className="space-y-3">
              <div className="rounded-lg bg-green-50 border border-green-100 px-4 py-3 text-sm text-green-800 font-medium">
                One-time password accepted. Create your personal password to finish signing in.
              </div>
              <p className="text-sm text-center text-gray-500">
                You will land on Home with only the tabs your admin allowed.
              </p>
              <div className="relative">
                <input
                  type={showNewPassword ? "text" : "password"}
                  placeholder="New password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={verifying}
                  autoComplete="new-password"
                  className="w-full px-4 py-3 pr-12 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                >
                  {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <input
                type="password"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={verifying}
                autoComplete="new-password"
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-60"
              />
              <button
                type="button"
                onClick={handleSetNewPassword}
                disabled={verifying || !newPassword.trim() || !confirmPassword.trim()}
                className="w-full py-3 bg-primary text-white text-sm font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50"
              >
                {verifying ? "Signing in..." : "Sign In"}
              </button>
            </div>
          )}

          {step === "phone" && !notFoundError && (
            <p className="text-center text-sm text-gray-600 mt-8">
              Don&apos;t have an account?{" "}
              <Link to={signupHref} className="text-primary font-semibold">
                Sign up
              </Link>
            </p>
          )}
        </div>
      </div>

      <p className="text-center text-xs text-gray-400 pb-6 px-6">
        By continuing, you agree to our Terms of Service and Privacy Policy
      </p>
    </div>
  );
}
