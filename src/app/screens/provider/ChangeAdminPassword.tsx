import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../../../hooks/useAuth";
import {
  changeAdminPassword,
  completeInitialPasswordSetup,
} from "../../../services/adminAuthService";
import { preSendOtp, recordOtpVerifyFailed } from "../../../services/sessionService";
import { toE164 } from "../../../utils/phone";
import { signOut } from "firebase/auth";
import { auth } from "../../../firebase/config";

const RESEND_COOLDOWN_SECONDS = 30;
const OTP_VALIDITY_SECONDS = 5 * 60;

export default function ChangeAdminPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const required = searchParams.get("required") === "1";
  const { currentUser, login, verifyPhoneOtp, refreshUser } = useAuth();

  const phone = currentUser?.phone ?? "";
  const isFirstLoginSetup = required && Boolean(currentUser?.mustChangePassword);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpExpiresIn, setOtpExpiresIn] = useState(0);
  const [resendIn, setResendIn] = useState(0);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);

  useEffect(() => {
    if (!currentUser) return;
    if (!currentUser.canChangeAdminPassword && !isFirstLoginSetup) {
      navigate("/provider/profile", { replace: true });
    }
    if (required && !currentUser.mustChangePassword) {
      navigate("/provider", { replace: true });
    }
  }, [currentUser, isFirstLoginSetup, navigate, required]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const id = window.setInterval(() => setResendIn((p) => (p > 0 ? p - 1 : 0)), 1000);
    return () => window.clearInterval(id);
  }, [resendIn]);

  useEffect(() => {
    if (otpExpiresIn <= 0) return;
    const id = window.setInterval(() => setOtpExpiresIn((p) => (p > 0 ? p - 1 : 0)), 1000);
    return () => window.clearInterval(id);
  }, [otpExpiresIn]);

  const validateNewPasswords = (): boolean => {
    if (newPassword.length < 8) {
      toast.error("New password must be at least 8 characters");
      return false;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return false;
    }
    return true;
  };

  const validateProfileChangeForm = (): boolean => {
    if (!currentPassword.trim()) {
      toast.error("Enter your current password");
      return false;
    }
    if (!validateNewPasswords()) return false;
    if (!otpSent || otp.trim().length !== 6) {
      toast.error("Verify OTP before saving");
      return false;
    }
    if (otpExpiresIn <= 0) {
      toast.error("OTP expired. Please request a new one.");
      return false;
    }
    return true;
  };

  const handleSendOtp = async () => {
    if (!phone) return;
    setSendingOtp(true);
    try {
      await preSendOtp(phone);
      await login(phone.replace(/^\+91/, "").replace(/^\+/, ""));
      setOtpSent(true);
      setResendIn(RESEND_COOLDOWN_SECONDS);
      setOtpExpiresIn(OTP_VALIDITY_SECONDS);
      toast.success("OTP sent to your admin number");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to send OTP";
      toast.error(message);
    } finally {
      setSendingOtp(false);
    }
  };

  const handleFirstLoginSubmit = async () => {
    if (!validateNewPasswords()) return;
    setSubmitting(true);
    try {
      await completeInitialPasswordSetup(newPassword);
      await refreshUser();
      toast.success("Password set. Welcome!");
      navigate("/provider", { replace: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Could not set password";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleProfileChangeSubmit = async () => {
    if (!validateProfileChangeForm()) return;
    setSubmitting(true);
    try {
      await verifyPhoneOtp(otp);
      await changeAdminPassword(currentPassword, newPassword);
      await signOut(auth).catch(() => undefined);
      await refreshUser();
      toast.success("Password updated successfully");
      navigate("/provider/profile", { replace: true });
    } catch (error: unknown) {
      if (phone) void recordOtpVerifyFailed(toE164(phone));
      const message = error instanceof Error ? error.message : "Could not change password";
      toast.error(message);
      setOtp("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="sticky top-0 z-40 bg-gradient-to-br from-primary to-purple-700 text-white">
        <div className="px-4 py-4 flex items-center gap-3 safe-top">
          {!isFirstLoginSetup && (
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="p-2 hover:bg-white/10 rounded-xl transition"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <h1 className="text-xl font-bold">
            {isFirstLoginSetup ? "Create Your Password" : "Change Password"}
          </h1>
        </div>
      </div>

      <div className="px-4 py-6 space-y-4 max-w-md mx-auto">
        <p className="text-sm text-muted-foreground">
          {isFirstLoginSetup
            ? "You signed in with a one-time password. Choose a new password to continue. After this, you will see only the tabs your admin allowed."
            : "Enter your current password, verify OTP, then set a new password."}
        </p>

        {!isFirstLoginSetup && (
          <div>
            <label className="block text-sm font-medium mb-2">Current Password</label>
            <div className="relative">
              <input
                type={showCurrent ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-4 py-3 pr-12 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowCurrent((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              >
                {showCurrent ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium mb-2">New Password</label>
          <div className="relative">
            <input
              type={showNew ? "text" : "password"}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-4 py-3 pr-12 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
              autoComplete="new-password"
            />
            <button
              type="button"
              onClick={() => setShowNew((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            >
              {showNew ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Confirm New Password</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full px-4 py-3 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
            autoComplete="new-password"
          />
        </div>

        {!isFirstLoginSetup && (
          <div className="pt-2 border-t border-border">
            <p className="text-sm font-medium mb-2">OTP Verification</p>
            {!otpSent ? (
              <button
                type="button"
                onClick={handleSendOtp}
                disabled={sendingOtp}
                className="w-full py-3 bg-primary text-white rounded-xl font-semibold disabled:opacity-50"
              >
                {sendingOtp ? "Sending..." : "Send OTP to Verify"}
              </button>
            ) : (
              <div className="space-y-3">
                {otpExpiresIn > 0 ? (
                  <p className="text-xs text-muted-foreground text-center">
                    OTP expires in {Math.floor(otpExpiresIn / 60)}:
                    {String(otpExpiresIn % 60).padStart(2, "0")}
                  </p>
                ) : (
                  <p className="text-xs text-red-500 text-center">OTP expired</p>
                )}
                <input
                  type="text"
                  placeholder="Enter 6-digit OTP"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D+/g, ""))}
                  maxLength={6}
                  inputMode="numeric"
                  className="w-full px-4 py-3 border border-border rounded-xl text-center text-xl tracking-widest"
                />
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={resendIn > 0 || sendingOtp}
                  className="w-full text-sm text-primary font-medium disabled:text-muted-foreground"
                >
                  {resendIn > 0 ? `Resend OTP in ${resendIn}s` : "Resend OTP"}
                </button>
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={isFirstLoginSetup ? handleFirstLoginSubmit : handleProfileChangeSubmit}
          disabled={submitting}
          className="w-full py-3 bg-primary text-white rounded-xl font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
          {isFirstLoginSetup ? "Save & Continue to Home" : "Update Password"}
        </button>
      </div>
    </div>
  );
}
