import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";
import { useAuth } from "../../hooks/useAuth";
import { checkPhoneRegistered } from "../../services/userApiService";
import { preSendOtp, recordOtpVerifyFailed } from "../../services/sessionService";
import { isValidPhone, maskPhone, toE164 } from "../../utils/phone";
import { BUSINESS_PROFILE_SETUP_PATH } from "../../utils/businessProfileCompletion";

const RESEND_COOLDOWN_SECONDS = 30;
const OTP_VALIDITY_SECONDS = 5 * 60;

export default function Signup() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    login,
    verifyOTP,
    completeRoleSelection,
    finalizeAuthSession,
    isAuthenticated,
    currentUser,
  } = useAuth();

  const [phoneNumber, setPhoneNumber] = useState(searchParams.get("phone") ?? "");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const [otpExpiresIn, setOtpExpiresIn] = useState(0);
  const [alreadyExistsError, setAlreadyExistsError] = useState(false);
  const [maskedPhone, setMaskedPhone] = useState("");

  useEffect(() => {
    if (isAuthenticated && currentUser) {
      navigate(BUSINESS_PROFILE_SETUP_PATH, { replace: true });
    }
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

  const handleGenerateOtp = async () => {
    if (sending) return;
    setAlreadyExistsError(false);

    if (!isValidPhone(phoneNumber)) {
      toast.error("Please enter a valid mobile number");
      return;
    }

    const e164 = toE164(phoneNumber);
    setSending(true);
    try {
      const { exists } = await checkPhoneRegistered(e164);
      if (exists) {
        setAlreadyExistsError(true);
        setOtpSent(false);
        return;
      }

      await preSendOtp(e164);
      await login(phoneNumber);
      setMaskedPhone(maskPhone(e164));
      setOtpSent(true);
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

  const handleVerifyAndSignup = async () => {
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
      const profile = await verifyOTP(otp);

      if (profile?.role === "business_owner") {
        await finalizeAuthSession();
        toast.success("Welcome back! Complete your profile to continue.");
        navigate(BUSINESS_PROFILE_SETUP_PATH, { replace: true });
        return;
      }

      if (profile && profile.role !== "business_owner") {
        toast.error("This number is already registered. Please log in instead.");
        navigate("/login", { replace: true });
        return;
      }

      await completeRoleSelection("business_owner");
      await finalizeAuthSession();

      toast.success("Account created! Complete your profile to continue.");
      navigate(BUSINESS_PROFILE_SETUP_PATH, { replace: true });
    } catch (error: unknown) {
      void recordOtpVerifyFailed(toE164(phoneNumber));
      const message = error instanceof Error ? error.message : "Incorrect OTP. Please try again.";
      toast.error(message);
      setOtp("");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white safe-y">
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-10">
        <div className="w-full max-w-sm">
          <div className="text-center mb-10">
            <div className="w-16 h-16 mx-auto bg-primary rounded-2xl flex items-center justify-center mb-6">
              <span className="text-3xl font-bold text-white">LM</span>
            </div>
            <h1 className="text-2xl font-semibold text-gray-900">Create account</h1>
            <p className="text-sm text-gray-500 mt-2">Sign up as a business owner</p>
          </div>

          {!otpSent ? (
            <div className="space-y-3">
              <label className="block text-sm font-medium text-gray-700">Mobile Number</label>
              <input
                type="tel"
                placeholder="Enter mobile number"
                value={phoneNumber}
                onChange={(e) => {
                  setPhoneNumber(e.target.value);
                  setAlreadyExistsError(false);
                }}
                disabled={sending}
                inputMode="tel"
                autoComplete="tel"
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary disabled:opacity-60"
              />

              {alreadyExistsError && (
                <div className="space-y-3">
                  <div className="rounded-lg bg-amber-50 border border-amber-100 px-4 py-3 text-sm text-amber-800">
                    This mobile number is already registered.
                  </div>
                  <Link
                    to="/login"
                    className="flex w-full items-center justify-center py-3 bg-primary text-white text-sm font-semibold rounded-lg hover:opacity-90 transition"
                  >
                    Log In
                  </Link>
                </div>
              )}

              {!alreadyExistsError && (
                <button
                  type="button"
                  onClick={handleGenerateOtp}
                  disabled={sending || !isValidPhone(phoneNumber)}
                  className="w-full py-3 bg-primary text-white text-sm font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50"
                >
                  {sending ? "Sending..." : "Generate OTP"}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-center text-gray-500">
                Verify your mobile number — OTP sent to {maskedPhone}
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
                onClick={handleVerifyAndSignup}
                disabled={verifying || otpExpiresIn <= 0}
                className="w-full py-3 bg-primary text-white text-sm font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50"
              >
                {verifying ? "Creating account..." : "Verify & Sign Up"}
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setOtpSent(false);
                    setOtp("");
                    setOtpExpiresIn(0);
                  }}
                  className="text-primary font-medium"
                >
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

          <p className="text-center text-sm text-gray-600 mt-8">
            Already have an account?{" "}
            <Link to="/login" className="text-primary font-semibold">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
