/**
 * Modular Authentication Views:
 * Login (Email/Password + Mobile OTP + Google Sign-In), Registration,
 * Email & SMS Verification, Forgot Password & Password Reset.
 */

import {
  forgotPassword,
  googleSignIn,
  loginPassword,
  registerAccount,
  resetPassword,
  sendOtp,
  verifyOtp,
} from "../authApi.js";
import { KARNATAKA_DISTRICTS } from "../data/karnatakaLocations.js";

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function createInitialAuthUiState() {
  return {
    mode: "login", // "login" | "register" | "forgot" | "reset" | "verify"
    loginMethod: "password", // "password" | "otp" | "google"
    otpTarget: "",
    otpChannel: "sms",
    otpPurpose: "mobile_login",
    otpSent: false,
    devHint: "",
    error: "",
    success: "",
    busy: false,
    resetIdentifier: "",
  };
}

export function renderAuthViews(container, { authUi, authConfig, currentUser, returnLabel, onUiChange, onAuthSuccess, onBack }) {
  const isDevMode = !authConfig || authConfig.mode !== "production";

  container.innerHTML = `
    <div class="auth-shell">
      <div class="auth-topbar">
        <button type="button" id="auth-back-btn" class="btn-secondary">← Back${returnLabel ? ` to ${escapeHtml(returnLabel)}` : ""}</button>
        <div class="auth-mode-pills" role="tablist" aria-label="Authentication pages">
          <button type="button" class="chip-btn ${authUi.mode === "login" ? "is-active" : ""}" data-auth-mode="login">Login</button>
          <button type="button" class="chip-btn ${authUi.mode === "register" ? "is-active" : ""}" data-auth-mode="register">Register</button>
          <button type="button" class="chip-btn ${authUi.mode === "forgot" || authUi.mode === "reset" ? "is-active" : ""}" data-auth-mode="forgot">Reset Password</button>
          ${
            currentUser
              ? `<button type="button" class="chip-btn ${authUi.mode === "verify" ? "is-active" : ""}" data-auth-mode="verify">Verify Email / SMS</button>`
              : ""
          }
        </div>
      </div>

      <section class="card auth-card" aria-label="Account Authentication">
        <div class="auth-card-head">
          <div class="section-kicker">AgroGuide Account · Secure Farmer Access</div>
          <h1 class="card-title" style="font-size:1.45rem;">
            ${
              authUi.mode === "register"
                ? "Create Your AgroGuide Account"
                : authUi.mode === "forgot"
                ? "Forgot Password"
                : authUi.mode === "reset"
                ? "Set a New Password"
                : authUi.mode === "verify"
                ? "Verify Email or Mobile Number"
                : "Sign In to AgroGuide"
            }
          </h1>
          <p style="color:var(--ink-secondary);margin:0;">
            ${
              authUi.mode === "register"
                ? "Register with email/mobile to save your farm dashboard and sync crop preferences."
                : authUi.mode === "forgot"
                ? "Enter your registered email or mobile number to receive a password reset code."
                : authUi.mode === "reset"
                ? "Enter your reset code and choose a new password (minimum 8 characters)."
                : authUi.mode === "verify"
                ? "Confirm your email address or mobile number with a 6-digit verification code."
                : "Choose Email/Password, Mobile OTP, or Google Sign-In to open your Farm Dashboard."
            }
          </p>
        </div>

        ${
          authUi.error
            ? `<div class="alert-item danger" role="alert"><span class="alert-title">Authentication Error</span><span>${escapeHtml(authUi.error)}</span></div>`
            : ""
        }
        ${
          authUi.success
            ? `<div class="alert-item info" role="status"><span class="alert-title">Notice</span><span>${escapeHtml(authUi.success)}</span></div>`
            : ""
        }
        ${
          authUi.devHint
            ? `<div class="auth-dev-banner" role="note"><strong>🛠️ Development Mode Preview:</strong> ${escapeHtml(authUi.devHint)}</div>`
            : ""
        }

        ${
          authUi.mode === "login"
            ? `
          <div class="segmented" style="margin:1rem 0;">
            <button type="button" class="seg-btn ${authUi.loginMethod === "password" ? "is-active" : ""}" data-login-method="password">Email / Password</button>
            <button type="button" class="seg-btn ${authUi.loginMethod === "otp" ? "is-active" : ""}" data-login-method="otp">Mobile OTP</button>
            <button type="button" class="seg-btn ${authUi.loginMethod === "google" ? "is-active" : ""}" data-login-method="google">Google Sign-In</button>
          </div>

          ${
            authUi.loginMethod === "password"
              ? `
            <form id="auth-login-form">
              <div class="form-group">
                <label class="field-label" for="login-identifier">Email or Mobile Number</label>
                <input id="login-identifier" type="text" class="input-control" placeholder="e.g., farmer@example.com or 9876543210" required />
              </div>
              <div class="form-group">
                <label class="field-label" for="login-password">Password</label>
                <input id="login-password" type="password" class="input-control" placeholder="Enter your password" required />
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;flex-wrap:wrap;gap:0.5rem;">
                <button type="button" class="auth-text-link" data-auth-mode="forgot">Forgot password?</button>
                <button type="button" class="auth-text-link" data-auth-mode="register">New farmer? Register here →</button>
              </div>
              <button type="submit" class="btn-primary" ${authUi.busy ? "disabled" : ""}>
                ${authUi.busy ? "Signing In..." : "Sign In"}
              </button>
            </form>
          `
              : authUi.loginMethod === "otp"
              ? `
            <form id="auth-otp-login-form">
              <div class="form-group">
                <label class="field-label" for="otp-login-mobile">Mobile Number</label>
                <input id="otp-login-mobile" type="tel" class="input-control" placeholder="e.g., 9876543210" value="${escapeHtml(authUi.otpTarget)}" required />
              </div>
              ${
                authUi.otpSent
                  ? `
                <div class="form-group">
                  <label class="field-label" for="otp-login-code">6-Digit SMS OTP</label>
                  <input id="otp-login-code" type="text" inputmode="numeric" maxlength="6" class="input-control" placeholder="Enter 6-digit code" required />
                </div>
                <div class="form-group">
                  <label class="field-label" for="otp-login-name">Your Name (for first-time mobile sign-in)</label>
                  <input id="otp-login-name" type="text" class="input-control" placeholder="e.g., Ramesh Gowda" />
                </div>
                <div style="display:flex;gap:0.6rem;flex-wrap:wrap;">
                  <button type="submit" class="btn-primary" style="flex:1;" ${authUi.busy ? "disabled" : ""}>Verify OTP &amp; Sign In</button>
                  <button type="button" id="btn-resend-login-otp" class="btn-secondary">Resend OTP</button>
                </div>
              `
                  : `
                <button type="submit" class="btn-primary" ${authUi.busy ? "disabled" : ""}>Send SMS OTP</button>
              `
              }
            </form>
          `
              : `
            <form id="auth-google-form">
              <p style="font-size:0.88rem;color:var(--ink-secondary);margin-bottom:0.85rem;">
                ${
                  isDevMode
                    ? "Local development mode is active (no GOOGLE_CLIENT_ID configured). Enter a Google account email and name to test Google Sign-In linking and session creation."
                    : "Sign in securely using your Google account."
                }
              </p>
              <div class="form-group">
                <label class="field-label" for="google-dev-email">Google Email</label>
                <input id="google-dev-email" type="email" class="input-control" placeholder="farmer.name@gmail.com" required />
              </div>
              <div class="form-group">
                <label class="field-label" for="google-dev-name">Google Display Name</label>
                <input id="google-dev-name" type="text" class="input-control" placeholder="e.g., Asha Patil" />
              </div>
              <button type="submit" class="btn-primary" ${authUi.busy ? "disabled" : ""}>
                <span aria-hidden="true">G</span> Continue with Google
              </button>
            </form>
          `
          }
        `
            : ""
        }

        ${
          authUi.mode === "register"
            ? `
          <form id="auth-register-form" style="margin-top:1rem;">
            <div class="form-row-2">
              <div class="form-group">
                <label class="field-label" for="reg-name">Full Name</label>
                <input id="reg-name" type="text" class="input-control" placeholder="e.g., Manjunath Gowda" required />
              </div>
              <div class="form-group">
                <label class="field-label" for="reg-mobile">Mobile Number</label>
                <input id="reg-mobile" type="tel" class="input-control" placeholder="e.g., 9876543210" />
              </div>
            </div>
            <div class="form-row-2">
              <div class="form-group">
                <label class="field-label" for="reg-email">Email Address</label>
                <input id="reg-email" type="email" class="input-control" placeholder="farmer@example.com" />
              </div>
              <div class="form-group">
                <label class="field-label" for="reg-password">Password (min 8 chars)</label>
                <input id="reg-password" type="password" minlength="8" class="input-control" placeholder="Create a strong password" required />
              </div>
            </div>
            <div class="form-row-2">
              <div class="form-group">
                <label class="field-label" for="reg-district">District (Optional)</label>
                <select id="reg-district" class="select-control">
                  <option value="">-- Select District --</option>
                  ${KARNATAKA_DISTRICTS.map((d) => `<option value="${escapeHtml(d.district)}">${escapeHtml(d.district)}</option>`).join("")}
                </select>
              </div>
              <div class="form-group">
                <label class="field-label" for="reg-taluk">Taluk (Optional)</label>
                <input id="reg-taluk" type="text" class="input-control" placeholder="e.g., Sagara" />
              </div>
            </div>
            <button type="submit" class="btn-primary" ${authUi.busy ? "disabled" : ""}>
              ${authUi.busy ? "Creating Account..." : "Register Account"}
            </button>
          </form>
        `
            : ""
        }

        ${
          authUi.mode === "forgot"
            ? `
          <form id="auth-forgot-form" style="margin-top:1rem;">
            <div class="form-group">
              <label class="field-label" for="forgot-identifier">Registered Email or Mobile Number</label>
              <input id="forgot-identifier" type="text" class="input-control" placeholder="farmer@example.com or 9876543210" value="${escapeHtml(authUi.resetIdentifier)}" required />
            </div>
            <button type="submit" class="btn-primary" ${authUi.busy ? "disabled" : ""}>Send Password Reset Code</button>
          </form>
        `
            : ""
        }

        ${
          authUi.mode === "reset"
            ? `
          <form id="auth-reset-form" style="margin-top:1rem;">
            <div class="form-group">
              <label class="field-label" for="reset-identifier">Email or Mobile Number</label>
              <input id="reset-identifier" type="text" class="input-control" value="${escapeHtml(authUi.resetIdentifier)}" required />
            </div>
            <div class="form-group">
              <label class="field-label" for="reset-code">6-Digit Reset Code</label>
              <input id="reset-code" type="text" maxlength="6" class="input-control" placeholder="Enter 6-digit reset code" required />
            </div>
            <div class="form-group">
              <label class="field-label" for="reset-new-password">New Password (min 8 chars)</label>
              <input id="reset-new-password" type="password" minlength="8" class="input-control" placeholder="Enter new password" required />
            </div>
            <button type="submit" class="btn-primary" ${authUi.busy ? "disabled" : ""}>Update Password</button>
          </form>
        `
            : ""
        }

        ${
          authUi.mode === "verify"
            ? `
          <form id="auth-verify-form" style="margin-top:1rem;">
            <div class="form-row-2">
              <div class="form-group">
                <label class="field-label" for="verif-channel">Verification Channel</label>
                <select id="verif-channel" class="select-control">
                  <option value="email" ${authUi.otpChannel === "email" ? "selected" : ""}>Email Verification</option>
                  <option value="sms" ${authUi.otpChannel === "sms" ? "selected" : ""}>SMS / Mobile Verification</option>
                </select>
              </div>
              <div class="form-group">
                <label class="field-label" for="verif-target">Email or Mobile</label>
                <input
                  id="verif-target"
                  type="text"
                  class="input-control"
                  value="${escapeHtml(
                    authUi.otpTarget ||
                      (authUi.otpChannel === "email" ? currentUser?.email || "" : currentUser?.mobile_number || "")
                  )}"
                  required
                />
              </div>
            </div>
            <div class="form-group">
              <label class="field-label" for="verif-code">6-Digit Verification Code</label>
              <div style="display:flex;gap:0.6rem;flex-wrap:wrap;">
                <input id="verif-code" type="text" maxlength="6" class="input-control" style="flex:1;min-width:180px;" placeholder="Enter 6-digit code" />
                <button type="button" id="btn-send-verif-code" class="btn-secondary">Send Code</button>
              </div>
            </div>
            <button type="submit" class="btn-primary" ${authUi.busy ? "disabled" : ""}>Confirm Verification</button>
          </form>
        `
            : ""
        }
      </section>
    </div>
  `;

  // Navigation & mode switches
  container.querySelector("#auth-back-btn")?.addEventListener("click", onBack);

  container.querySelectorAll("[data-auth-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      onUiChange({
        ...authUi,
        mode: btn.dataset.authMode,
        error: "",
        success: "",
      });
    });
  });

  container.querySelectorAll("[data-login-method]").forEach((btn) => {
    btn.addEventListener("click", () => {
      onUiChange({
        ...authUi,
        loginMethod: btn.dataset.loginMethod,
        otpSent: false,
        devHint: "",
        error: "",
        success: "",
      });
    });
  });

  // 1. Password Login
  container.querySelector("#auth-login-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const identifier = container.querySelector("#login-identifier").value.trim();
    const password = container.querySelector("#login-password").value;
    onUiChange({ ...authUi, busy: true, error: "", success: "" });
    try {
      const res = await loginPassword({ identifier, password });
      onAuthSuccess(res.user);
    } catch (err) {
      onUiChange({ ...authUi, busy: false, error: err.message });
    }
  });

  // 2. Mobile OTP Login
  const handleSendLoginOtp = async () => {
    const mobile = container.querySelector("#otp-login-mobile").value.trim();
    onUiChange({ ...authUi, busy: true, error: "", success: "", otpTarget: mobile });
    try {
      const res = await sendOtp({ channel: "sms", purpose: "mobile_login", target: mobile });
      onUiChange({
        ...authUi,
        busy: false,
        otpSent: true,
        otpTarget: res.target,
        success: `OTP generated for ${res.target}.`,
        devHint: res.dev_code ? `SMS OTP Code: ${res.dev_code}` : "",
      });
    } catch (err) {
      onUiChange({ ...authUi, busy: false, error: err.message });
    }
  };

  container.querySelector("#btn-resend-login-otp")?.addEventListener("click", handleSendLoginOtp);

  container.querySelector("#auth-otp-login-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!authUi.otpSent) {
      await handleSendLoginOtp();
      return;
    }
    const mobile = container.querySelector("#otp-login-mobile").value.trim();
    const code = container.querySelector("#otp-login-code").value.trim();
    const fullName = container.querySelector("#otp-login-name")?.value.trim() || "";
    onUiChange({ ...authUi, busy: true, error: "", success: "" });
    try {
      const res = await verifyOtp({
        channel: "sms",
        purpose: "mobile_login",
        target: mobile,
        code,
        full_name: fullName,
      });
      onAuthSuccess(res.user);
    } catch (err) {
      onUiChange({ ...authUi, busy: false, error: err.message });
    }
  });

  // 3. Google Sign-In
  container.querySelector("#auth-google-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = container.querySelector("#google-dev-email").value.trim();
    const full_name = container.querySelector("#google-dev-name").value.trim();
    onUiChange({ ...authUi, busy: true, error: "", success: "" });
    try {
      const res = await googleSignIn({ email, full_name });
      onAuthSuccess(res.user);
    } catch (err) {
      onUiChange({ ...authUi, busy: false, error: err.message });
    }
  });

  // 4. Registration
  container.querySelector("#auth-register-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = {
      full_name: container.querySelector("#reg-name").value.trim(),
      mobile_number: container.querySelector("#reg-mobile").value.trim(),
      email: container.querySelector("#reg-email").value.trim(),
      password: container.querySelector("#reg-password").value,
      district: container.querySelector("#reg-district").value,
      taluk: container.querySelector("#reg-taluk").value.trim(),
    };
    onUiChange({ ...authUi, busy: true, error: "", success: "" });
    try {
      const res = await registerAccount(payload);
      const hints = [];
      if (res.dev_codes?.email_verification_code) {
        hints.push(`Email Code: ${res.dev_codes.email_verification_code}`);
      }
      if (res.dev_codes?.sms_verification_code) {
        hints.push(`SMS Code: ${res.dev_codes.sms_verification_code}`);
      }
      onAuthSuccess(res.user, {
        stayOnVerify: hints.length > 0,
        devHint: hints.join(" | "),
        otpChannel: res.dev_codes?.email_verification_code ? "email" : "sms",
        otpTarget: res.user.email || res.user.mobile_number || "",
        success: "Account created! You can verify your email/SMS below or proceed to your Dashboard.",
      });
    } catch (err) {
      onUiChange({ ...authUi, busy: false, error: err.message });
    }
  });

  // 5. Forgot Password
  container.querySelector("#auth-forgot-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const identifier = container.querySelector("#forgot-identifier").value.trim();
    onUiChange({ ...authUi, busy: true, error: "", success: "", resetIdentifier: identifier });
    try {
      const res = await forgotPassword({ identifier });
      onUiChange({
        ...authUi,
        busy: false,
        mode: "reset",
        resetIdentifier: identifier,
        success: res.message,
        devHint: res.dev_reset_code ? `Password Reset Code: ${res.dev_reset_code}` : "",
      });
    } catch (err) {
      onUiChange({ ...authUi, busy: false, error: err.message });
    }
  });

  // 6. Reset Password
  container.querySelector("#auth-reset-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const identifier = container.querySelector("#reset-identifier").value.trim();
    const reset_code = container.querySelector("#reset-code").value.trim();
    const new_password = container.querySelector("#reset-new-password").value;
    onUiChange({ ...authUi, busy: true, error: "", success: "" });
    try {
      const res = await resetPassword({ identifier, reset_code, new_password });
      onUiChange({
        ...authUi,
        busy: false,
        mode: "login",
        loginMethod: "password",
        devHint: "",
        success: res.message,
      });
    } catch (err) {
      onUiChange({ ...authUi, busy: false, error: err.message });
    }
  });

  // 7. Email & SMS Verification
  container.querySelector("#verif-channel")?.addEventListener("change", (e) => {
    const ch = e.target.value;
    onUiChange({
      ...authUi,
      otpChannel: ch,
      otpTarget: ch === "email" ? currentUser?.email || "" : currentUser?.mobile_number || "",
      error: "",
    });
  });

  container.querySelector("#btn-send-verif-code")?.addEventListener("click", async () => {
    const ch = container.querySelector("#verif-channel").value;
    const target = container.querySelector("#verif-target").value.trim();
    onUiChange({ ...authUi, busy: true, error: "", success: "", otpChannel: ch, otpTarget: target });
    try {
      const res = await sendOtp({
        channel: ch,
        purpose: ch === "email" ? "verify_email" : "verify_sms",
        target,
      });
      onUiChange({
        ...authUi,
        busy: false,
        otpChannel: ch,
        otpTarget: res.target,
        success: `Verification code sent to ${res.target}.`,
        devHint: res.dev_code ? `${ch.toUpperCase()} Verification Code: ${res.dev_code}` : "",
      });
    } catch (err) {
      onUiChange({ ...authUi, busy: false, error: err.message });
    }
  });

  container.querySelector("#auth-verify-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const ch = container.querySelector("#verif-channel").value;
    const target = container.querySelector("#verif-target").value.trim();
    const code = container.querySelector("#verif-code").value.trim();
    onUiChange({ ...authUi, busy: true, error: "", success: "" });
    try {
      const res = await verifyOtp({
        channel: ch,
        purpose: ch === "email" ? "verify_email" : "verify_sms",
        target,
        code,
      });
      onAuthSuccess(res.user, {
        success: `${ch === "email" ? "Email" : "Mobile number"} verified successfully!`,
      });
    } catch (err) {
      onUiChange({ ...authUi, busy: false, error: err.message });
    }
  });
}
