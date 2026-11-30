// // public/js/login.js      ٣٠-١١-٢٠٢٦
import {
  auth,
  signInWithEmailAndPassword,
  signInWithPopup,
  linkWithPopup,
  EmailAuthProvider,
  linkWithCredential,
  googleProvider
} from "/js/firebase.js";

const form = document.getElementById("login-form");
const email = document.getElementById("login-email");
const password = document.getElementById("login-password");
const submit = document.getElementById("login-submit");
const googleBtn = document.getElementById("google-login");
const message = document.getElementById("auth-message");

if (form && email && password && submit && googleBtn && message) {
  function showError(error) {
    const errors = {
      "auth/invalid-credential": "البريد أو كلمة المرور غير صحيحة.",
      "auth/user-not-found": "لا يوجد حساب بهذا البريد.",
      "auth/wrong-password": "كلمة المرور غير صحيحة.",
      "auth/invalid-email": "البريد الإلكتروني غير صحيح.",
      "auth/popup-closed-by-user": "أغلقت نافذة Google قبل إكمال العملية.",
      "auth/popup-blocked": "اسمح بالنوافذ المنبثقة وحاول مجددًا.",
      "auth/too-many-requests": "محاولات كثيرة. انتظر قليلًا ثم حاول مجددًا.",
      "auth/credential-already-in-use": "هذا الحساب مرتبط بحساب آخر بالفعل.",
      "auth/email-already-in-use": "هذا البريد مستخدم بالفعل في حساب آخر.",
      "auth/provider-already-linked": "طريقة الدخول دي مرتبطة بحسابك بالفعل."
    };

    message.textContent =
      errors[error.code] || "تعذر تسجيل الدخول. حاول مرة أخرى.";
  }

  // تسجيل الدخول بالبريد أو ربط الحساب المجهول
  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    submit.disabled = true;
    googleBtn.disabled = true;
    message.textContent = "جاري تسجيل الدخول...";

    try {
      const currentUser = auth.currentUser;

      if (currentUser?.isAnonymous) {
        const credential = EmailAuthProvider.credential(
          email.value.trim(),
          password.value
        );

        await linkWithCredential(currentUser, credential);
      } else {
        await signInWithEmailAndPassword(
          auth,
          email.value.trim(),
          password.value
        );
      }

      window.location.href = "/account";
    } catch (error) {
      console.error("[LOLME Auth] Email login error:", error);
      showError(error);
    } finally {
      submit.disabled = false;
      googleBtn.disabled = false;
    }
  });

  // تسجيل الدخول بـ Google أو ربط الحساب المجهول
  googleBtn.addEventListener("click", async () => {
    googleBtn.disabled = true;
    submit.disabled = true;
    message.textContent = "جاري الاتصال بـ Google...";

    try {
      const currentUser = auth.currentUser;

      if (currentUser?.isAnonymous) {
        await linkWithPopup(currentUser, googleProvider);
      } else {
        await signInWithPopup(auth, googleProvider);
      }

      window.location.href = "/account";
    } catch (error) {
      console.error("[LOLME Auth] Google login error:", error);
      showError(error);
    } finally {
      googleBtn.disabled = false;
      submit.disabled = false;
    }
  });
}

























// // public/js/login.js

// import {
//   auth,
//   signInWithEmailAndPassword,
//   signInWithPopup,
//   googleProvider
// } from "/js/firebase.js";

// const form = document.getElementById("login-form");
// const email = document.getElementById("login-email");
// const password = document.getElementById("login-password");
// const submit = document.getElementById("login-submit");
// const googleBtn = document.getElementById("google-login");
// const message = document.getElementById("auth-message");

// if (form && email && password && submit && googleBtn && message) {
//   function showError(error) {
//     const errors = {
//       "auth/invalid-credential": "البريد أو كلمة المرور غير صحيحة.",
//       "auth/user-not-found": "لا يوجد حساب بهذا البريد.",
//       "auth/wrong-password": "كلمة المرور غير صحيحة.",
//       "auth/invalid-email": "البريد الإلكتروني غير صحيح.",
//       "auth/popup-closed-by-user": "أغلقت نافذة Google قبل إكمال العملية.",
//       "auth/popup-blocked": "اسمح بالنوافذ المنبثقة وحاول مجددًا.",
//       "auth/too-many-requests": "محاولات كثيرة. انتظر قليلًا ثم حاول مجددًا."
//     };

//     message.textContent =
//       errors[error.code] || "تعذر تسجيل الدخول. حاول مرة أخرى.";
//   }

//   form.addEventListener("submit", async (event) => {
//     event.preventDefault();
//     submit.disabled = true;
//     message.textContent = "جاري تسجيل الدخول...";

//     try {
//       await signInWithEmailAndPassword(
//         auth,
//         email.value.trim(),
//         password.value
//       );

//       window.location.href = "/account";
//     } catch (error) {
//       showError(error);
//     } finally {
//       submit.disabled = false;
//     }
//   });

//   googleBtn.addEventListener("click", async () => {
//     googleBtn.disabled = true;
//     message.textContent = "جاري الاتصال بـ Google...";

//     try {
//       await signInWithPopup(auth, googleProvider);
//       window.location.href = "/account";
//     } catch (error) {
//       showError(error);
//     } finally {
//       googleBtn.disabled = false;
//     }
//   });
// }
