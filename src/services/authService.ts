/**
 * Phone-OTP authentication helpers built on Firebase Auth.
 *
 * Flow:
 *   1. `sendOtp(phone)` lazily mounts an *invisible* reCAPTCHA (so the user
 *      sees nothing), then calls `signInWithPhoneNumber`. The returned
 *      `ConfirmationResult` is stashed in module scope so `verifyOtp` can use
 *      it without the caller having to track it.
 *   2. `verifyOtp(code)` calls `confirmation.confirm(code)` and returns the
 *      Firebase `User`. The caller (AuthContext) then looks up / creates the
 *      Firestore user document.
 *   3. `logout()` signs out and disposes the reCAPTCHA verifier so the next
 *      login starts cleanly.
 *
 * Errors are translated into a small, stable set of strings via
 * `friendlyAuthError` so the UI never has to grep Firebase error codes.
 */
import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signOut,
  type ConfirmationResult,
  type User as FirebaseUser,
} from "firebase/auth";
import { auth, persistenceReady } from "../firebase/config";

const RECAPTCHA_CONTAINER_ID = "recaptcha-container";

let recaptchaVerifier: RecaptchaVerifier | null = null;
let pendingConfirmation: ConfirmationResult | null = null;

/**
 * Get-or-create the singleton invisible reCAPTCHA verifier. The container div
 * is expected to exist in `index.html`; if it's somehow missing we create it
 * on the fly so the first login attempt still works.
 */
const getRecaptchaVerifier = (): RecaptchaVerifier => {
  if (recaptchaVerifier) return recaptchaVerifier;

  if (!document.getElementById(RECAPTCHA_CONTAINER_ID)) {
    const div = document.createElement("div");
    div.id = RECAPTCHA_CONTAINER_ID;
    document.body.appendChild(div);
  }

  recaptchaVerifier = new RecaptchaVerifier(auth, RECAPTCHA_CONTAINER_ID, {
    size: "invisible",
    callback: () => {
      /* solved — Firebase auto-continues */
    },
    "expired-callback": () => {
      // Force a fresh verifier next time so we don't get stuck on an expired token.
      resetRecaptcha();
    },
  });

  return recaptchaVerifier;
};

const resetRecaptcha = (): void => {
  try {
    recaptchaVerifier?.clear();
  } catch {
    /* no-op */
  }
  recaptchaVerifier = null;
  // Wipe the container so a fresh widget can mount on the next attempt.
  const container = document.getElementById(RECAPTCHA_CONTAINER_ID);
  if (container) {
    container.innerHTML = "";
  }
};

/**
 * Send an OTP to the given E.164 phone number.
 *
 * @param phoneE164  Must already be in E.164 format (see `@/utils/phone`).
 */
export const sendOtp = async (phoneE164: string): Promise<void> => {
  await persistenceReady;
  try {
    const verifier = getRecaptchaVerifier();
    // signInWithPhoneNumber renders reCAPTCHA internally — do NOT call render() here.
    pendingConfirmation = await signInWithPhoneNumber(auth, phoneE164, verifier);
  } catch (error: unknown) {
    // A failed send invalidates the current widget; rebuild on next attempt.
    resetRecaptcha();
    if (import.meta.env.DEV) {
      console.error("[auth] sendOtp failed:", error);
    }
    throw new Error(friendlyAuthError(error));
  }
};

/**
 * Verify the user-entered 6-digit code. Resolves with the Firebase user on
 * success and clears the pending confirmation so the verifier is fresh next
 * time.
 */
export const verifyOtp = async (code: string): Promise<FirebaseUser> => {
  if (!pendingConfirmation) {
    throw new Error("No OTP request in progress. Please request a new code.");
  }
    if (!/^\d{6}$/.test(code.trim())) {
      throw new Error("Please enter the 6-digit code from your SMS.");
    }

  try {
    const result = await pendingConfirmation.confirm(code.trim());
    pendingConfirmation = null;
    resetRecaptcha();
    return result.user;
  } catch (error: unknown) {
    throw new Error(friendlyAuthError(error));
  }
};

/**
 * Sign the user out and reset all transient auth state.
 */
export const logout = async (): Promise<void> => {
  pendingConfirmation = null;
  resetRecaptcha();
  await signOut(auth);
};

/**
 * Whether an OTP send has happened that hasn't yet been confirmed.
 * Used by the AuthContext to decide if a "Resend OTP" call must rebuild the
 * verifier.
 */
export const hasPendingOtp = (): boolean => pendingConfirmation !== null;

/**
 * Map Firebase auth error codes onto messages safe to surface in the UI.
 */
export const friendlyAuthError = (error: unknown): string => {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code ?? "")
      : "";
  const message =
    typeof error === "object" && error !== null && "message" in error
      ? String((error as { message?: unknown }).message ?? "")
      : "";

  switch (code) {
    case "auth/invalid-phone-number":
      return "That phone number doesn't look right. Please check and try again.";
    case "auth/missing-phone-number":
      return "Please enter your phone number.";
    case "auth/quota-exceeded":
      return "Too many OTP requests right now. Try again in a few minutes.";
    case "auth/too-many-requests":
      return "Too many attempts from this device. Please wait a bit before retrying.";
    case "auth/invalid-verification-code":
      return "Incorrect OTP. Please check the code and try again.";
    case "auth/code-expired":
      return "This OTP has expired. Please request a new one.";
    case "auth/network-request-failed":
      return "Network error. Check your connection and try again.";
    case "auth/invalid-api-key":
    case "auth/app-not-authorized":
      return "Firebase is not configured correctly. Please contact support.";
    case "auth/captcha-check-failed":
    case "auth/invalid-app-credential":
      return "reCAPTCHA verification failed. Reload the page and try again. If it keeps failing, add a test phone number in Firebase Console → Authentication → Phone.";
    case "auth/billing-not-enabled":
      return "Phone OTP requires the Firebase Blaze plan for real numbers. Either upgrade billing, or add a test phone number in Firebase Console → Authentication → Phone → Phone numbers for testing.";
    case "auth/operation-not-allowed":
      if (message.toLowerCase().includes("region")) {
        return "SMS to your country is not enabled yet. In Firebase Console go to Authentication → Settings → SMS region policy → Allow → add India (+91), then Save.";
      }
      return "Phone sign-in is not enabled. In Firebase Console go to Authentication → Sign-in method → Phone and click Save.";
    default:
      if (message.toLowerCase().includes("recaptcha") && message.toLowerCase().includes("already been rendered")) {
        return "Please reload the page and try again.";
      }
      return message || "Something went wrong. Please try again.";
  }
};
