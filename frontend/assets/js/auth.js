

function showAuthError(message) {
  const banner = document.getElementById("authError");
  if (!banner) return;
  banner.textContent = message;
  banner.style.display = "block";
}

function hideAuthError() {
  const banner = document.getElementById("authError");
  if (banner) banner.style.display = "none";
}

function setSubmitting(button, isSubmitting, idleLabel) {
  button.disabled = isSubmitting;
  button.textContent = isSubmitting ? "Please wait…" : idleLabel;
}

function initLoginForm() {
  const form = document.getElementById("loginForm");
  if (!form) return;

  Finura.redirectIfLoggedIn();

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideAuthError();
    const button = form.querySelector("button[type=submit]");
    const email = form.email.value.trim();
    const password = form.password.value;

    setSubmitting(button, true, "Log in");
    try {
      const { token, user } = await Finura.post("/auth/login", { email, password });
      Finura.setSession(token, user);
      window.location.href = "dashboard.html";
    } catch (err) {
      showAuthError(err.message);
    } finally {
      setSubmitting(button, false, "Log in");
    }
  });
}

function initSignupForm() {
  const form = document.getElementById("signupForm");
  if (!form) return;

  Finura.redirectIfLoggedIn();

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideAuthError();
    const button = form.querySelector("button[type=submit]");

    const fullName = form.fullName.value.trim();
    const email = form.email.value.trim();
    const password = form.password.value;
    const confirmPassword = form.confirmPassword.value;

    if (password !== confirmPassword) {
      showAuthError("Passwords do not match");
      return;
    }
    if (password.length < 6) {
      showAuthError("Password must be at least 6 characters");
      return;
    }

    setSubmitting(button, true, "Create account");
    try {
      const { token, user } = await Finura.post("/auth/signup", {
        fullName,
        email,
        password,
        confirmPassword,
      });
      Finura.setSession(token, user);
      window.location.href = "dashboard.html";
    } catch (err) {
      showAuthError(err.message);
    } finally {
      setSubmitting(button, false, "Create account");
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initLoginForm();
  initSignupForm();
});
