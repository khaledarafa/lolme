import {
  auth,
  db,
  functions,
  httpsCallable,
  onAuthStateChanged,
  signOut,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  storage,
  ref,
  uploadBytes,
  getDownloadURL
} from "/js/firebase.js";

const $ = (id) => document.getElementById(id);

const status = $("account-status");
const details = $("account-details");
const email = $("account-email");
const provider = $("account-provider");
const logout = $("logout-button");

const displayNameInput = $("profile-display-name");
const bioInput = $("profile-bio");
const avatarImage = $("profile-avatar");
const avatarPlaceholder = $("avatar-placeholder");
const previewName = $("profile-preview-name");
const previewEmail = $("profile-preview-email");
const saveButton = $("save-profile-button");
const profileMessage = $("profile-message");
const fileInput = $("avatar-file-input");
const showAvatarPubliclyInput = $("show-avatar-publicly");

const profileCollection = "memberProfiles";
const getMyJokes = httpsCallable(functions, "getMyCommunityJokes");

const myJokesList = $("my-jokes-list");
const myJokesCount = $("my-jokes-count");
const refreshMyJokesButton = $("refresh-my-jokes");
const myJokesPagination = $("my-jokes-pagination");
const myJokesPrev = $("my-jokes-prev");
const myJokesNext = $("my-jokes-next");
const myJokesPageNumbers = $("my-jokes-page-numbers");

let myJokesData = [];
let currentJokesPage = 1;
const JOKES_PER_PAGE = 10;
let currentUser = null;
let selectedAvatar = {
  type: "preset",
  presetId: "avatar-01",
  imageUrl: null,
};

let isUploading = false;

const presetEmojis = {
  "avatar-01": "😎",
  "avatar-02": "🤠",
  "avatar-03": "🤓",
  "avatar-04": "🥸",
  "avatar-05": "😜",
  "avatar-06": "🤖",
  "avatar-07": "👽",
  "avatar-08": "🦊",
  "avatar-09": "🐵",
  "avatar-10": "🐼",
  "avatar-11": "🦁",
  "avatar-12": "🐸",
};

function showMessage(message, type = "info") {
  profileMessage.textContent = message;

  profileMessage.style.color =
    type === "success" ? "#4ade80" : type === "error" ? "#f87171" : "#94a3b8";
}

function renderAvatar() {
  if (
    (selectedAvatar.type === "upload" || selectedAvatar.type === "google") &&
    selectedAvatar.imageUrl
  ) {
    avatarImage.src = selectedAvatar.imageUrl;
    avatarImage.hidden = false;
    avatarPlaceholder.hidden = true;
    return;
  }

  avatarImage.hidden = true;
  avatarImage.removeAttribute("src");
  avatarPlaceholder.hidden = false;

  avatarPlaceholder.textContent = presetEmojis[selectedAvatar.presetId] || "😎";
}

function selectAvatar(type, values = {}) {
  selectedAvatar = {
    type,
    presetId: values.presetId || null,
    imageUrl: values.imageUrl || null,
  };

  document.querySelectorAll(".preset-avatar").forEach((button) => {
    button.classList.toggle(
      "selected",
      type === "preset" && button.dataset.avatar === selectedAvatar.presetId,
    );
  });

  renderAvatar();
}

function getDefaultDisplayName(user) {
  return user.displayName || user.email?.split("@")[0] || "عضو LOLME";
}

async function loadProfile(user) {
  const profileRef = doc(db, profileCollection, user.uid);
  const profileSnapshot = await getDoc(profileRef);

  if (profileSnapshot.exists()) {
    const profile = profileSnapshot.data();

    displayNameInput.value = profile.publicName || "عضو LOLME";

    showAvatarPubliclyInput.checked = profile.showAvatarPublicly === true;

    bioInput.value = profile.bio || "";

    if (profile.avatarType === "upload" && profile.avatarUrl) {
      selectAvatar("upload", {
        imageUrl: profile.avatarUrl,
      });
    } else if (profile.avatarType === "google" && user.photoURL) {
      selectAvatar("google", {
        imageUrl: user.photoURL,
      });
    } else {
      selectAvatar("preset", {
        presetId: profile.presetId || "avatar-01",
      });
    }
  } else {
    displayNameInput.value = "عضو LOLME";
    showAvatarPubliclyInput.checked = false;
    bioInput.value = "";

    if (user.photoURL) {
      selectAvatar("google", {
        imageUrl: user.photoURL,
      });
    } else {
      selectAvatar("preset", {
        presetId: "avatar-01",
      });
    }
  }

  updatePreview();
}

function updatePreview() {
  previewName.textContent = displayNameInput.value.trim() || "عضو LOLME";

  previewEmail.textContent = currentUser?.email || "";
}

function formatJokeDate(timestamp) {
  if (!timestamp) return "التاريخ غير متاح";

  return new Intl.DateTimeFormat("ar-EG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(timestamp));
}

function renderMyJokesPage() {
  const totalPages = Math.ceil(myJokesData.length / JOKES_PER_PAGE);

  currentJokesPage = Math.min(
    Math.max(currentJokesPage, 1),
    Math.max(totalPages, 1)
  );

  const startIndex = (currentJokesPage - 1) * JOKES_PER_PAGE;
  const pageJokes = myJokesData.slice(
    startIndex,
    startIndex + JOKES_PER_PAGE
  );

  myJokesList.innerHTML = "";

  pageJokes.forEach((joke) => {
    const card = document.createElement("article");
    card.className = "my-joke-card";

    const text = document.createElement("p");
    text.className = "my-joke-text";
    text.textContent = joke.text;

    const meta = document.createElement("div");
    meta.className = "my-joke-meta";
    meta.textContent = `📅 ${formatJokeDate(joke.createdAt)}`;

    const status = document.createElement("span");
    status.className = "my-joke-status";

    if (joke.status === "published") {
      status.classList.add("published");
      status.textContent = "✅ تمت الموافقة والنشر";
    } else if (joke.status === "rejected") {
      status.classList.add("rejected");
      status.textContent = "❌ تم رفض المشاركة";
    } else {
      status.classList.add("pending");
      status.textContent = "⏳ قيد المراجعة";
    }

    card.append(text, meta, status);

    if (joke.status === "rejected" && joke.rejectionReason) {
      const reason = document.createElement("div");
      reason.className = "my-joke-rejection";

      const reasonTitle = document.createElement("strong");
      reasonTitle.textContent = "سبب الرفض:";

      const reasonText = document.createElement("p");
      reasonText.textContent = joke.rejectionReason;

      reason.append(reasonTitle, reasonText);
      card.appendChild(reason);
    }

    myJokesList.appendChild(card);
  });

  // تحديث أزرار التنقل
  myJokesPagination.hidden = totalPages <= 1;
  myJokesPrev.disabled = currentJokesPage === 1;
  myJokesNext.disabled = currentJokesPage === totalPages;

  myJokesPageNumbers.innerHTML = "";

  for (let page = 1; page <= totalPages; page++) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = page;

    if (page === currentJokesPage) {
      button.classList.add("active");
      button.setAttribute("aria-current", "page");
    }

    button.addEventListener("click", () => {
      currentJokesPage = page;
      renderMyJokesPage();
    });

    myJokesPageNumbers.appendChild(button);
  }

  // توضيح عدد المشاركات المعروضة
  const visibleStart = startIndex + 1;
  const visibleEnd = Math.min(
    startIndex + JOKES_PER_PAGE,
    myJokesData.length
  );

  myJokesCount.textContent =
    `إجمالي مشاركاتك: ${myJokesData.length} — عرض ${visibleStart} إلى ${visibleEnd}`;
}

async function loadMyJokes() {
  if (!currentUser || !myJokesList) return;

  myJokesList.innerHTML = "<p>جاري تحميل مشاركاتك...</p>";
  myJokesCount.textContent = "جاري التحميل...";
  myJokesPagination.hidden = true;

  if (refreshMyJokesButton) {
    refreshMyJokesButton.disabled = true;
  }

  try {
    const result = await getMyJokes();
    myJokesData = result.data?.jokes || [];
    currentJokesPage = 1;

    if (!myJokesData.length) {
      myJokesCount.textContent = "إجمالي مشاركاتك: 0";

      myJokesList.innerHTML = `
        <div class="my-jokes-empty">
          😂 لسه ما أرسلتش أي نكت للمجتمع.
        </div>
      `;

      return;
    }

    renderMyJokesPage();

  } catch (error) {
    console.error("[My Community Jokes]", error);

    myJokesCount.textContent = "تعذر تحميل المشاركات";

    myJokesList.innerHTML = `
      <div class="my-jokes-empty">
        حدث خطأ أثناء تحميل مشاركاتك. حاول مرة أخرى.
      </div>
    `;
  } finally {
    if (refreshMyJokesButton) {
      refreshMyJokesButton.disabled = false;
    }
  }
}

myJokesPrev?.addEventListener("click", () => {
  if (currentJokesPage > 1) {
    currentJokesPage--;
    renderMyJokesPage();
  }
});

myJokesNext?.addEventListener("click", () => {
  const totalPages = Math.ceil(myJokesData.length / JOKES_PER_PAGE);

  if (currentJokesPage < totalPages) {
    currentJokesPage++;
    renderMyJokesPage();
  }
});

refreshMyJokesButton?.addEventListener("click", loadMyJokes);

async function saveProfile() {
  if (!currentUser) return;

  const displayName = displayNameInput.value.trim();
  const bio = bioInput.value.trim();

  if (displayName.length < 2) {
    showMessage("الاسم التعريفي يجب ألا يقل عن حرفين.", "error");
    displayNameInput.focus();
    return;
  }

  if (displayName.length > 35) {
    showMessage("الاسم التعريفي طويل جدًا.", "error");
    return;
  }

  if (bio.length > 160) {
    showMessage("النبذة يجب ألا تتجاوز 160 حرفًا.", "error");
    return;
  }

  if (isUploading) return;

  saveButton.disabled = true;
  saveButton.textContent = "جارٍ حفظ الهوية...";
  showMessage("جارٍ حفظ بياناتك...");

  try {
    const profileData = {
      uid: currentUser.uid,
      publicName: displayName,
      showAvatarPublicly: showAvatarPubliclyInput.checked,
      bio,

      avatarType: selectedAvatar.type,
      presetId:
        selectedAvatar.type === "preset" ? selectedAvatar.presetId : null,

      avatarUrl:
        selectedAvatar.type === "upload" || selectedAvatar.type === "google"
          ? selectedAvatar.imageUrl
          : null,

      updatedAt: serverTimestamp(),
    };

    const profileRef = doc(db, profileCollection, currentUser.uid);

    await setDoc(profileRef, profileData, { merge: true });

    updatePreview();
    showMessage("تم حفظ هويتك الشخصية بنجاح 🎉", "success");
  } catch (error) {
    console.error("[LOLME ID] Save error:", error);

    showMessage("تعذر حفظ البيانات. تحقق من اتصالك وحاول مرة أخرى.", "error");
  } finally {
    saveButton.disabled = false;
    saveButton.textContent = "حفظ الهوية الشخصية";
  }
}

// اختيار أفاتار جاهز
document.querySelectorAll(".preset-avatar").forEach((button) => {
  button.addEventListener("click", () => {
    selectAvatar("preset", {
      presetId: button.dataset.avatar,
    });

    showMessage("تم اختيار الشخصية. اضغط حفظ الهوية لتأكيد الاختيار.");
  });
});

// استخدام صورة Google
$("use-google-avatar")?.addEventListener("click", () => {
  if (!currentUser?.photoURL) {
    showMessage(
      "لا توجد صورة Google متاحة لهذا الحساب. يمكنك رفع صورة من جهازك.",
      "error",
    );
    return;
  }

  selectAvatar("google", {
    imageUrl: currentUser.photoURL,
  });

  showMessage("تم اختيار صورة Google. اضغط حفظ الهوية لتأكيد الاختيار.");
});

// فتح نافذة رفع الصورة
$("upload-avatar-button")?.addEventListener("click", () => {
  fileInput?.click();
});

// رفع الصورة إلى Firebase Storage
fileInput?.addEventListener("change", async () => {
  const file = fileInput.files?.[0];

  if (!file || !currentUser) return;

  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

  if (!allowedTypes.includes(file.type)) {
    showMessage("اختر صورة بصيغة JPG أو PNG أو WebP.", "error");
    fileInput.value = "";
    return;
  }

  if (file.size > 3 * 1024 * 1024) {
    showMessage("حجم الصورة يجب ألا يتجاوز 3 ميجابايت.", "error");
    fileInput.value = "";
    return;
  }

  isUploading = true;

  const uploadButton = $("upload-avatar-button");
  uploadButton.disabled = true;
  uploadButton.textContent = "جارٍ رفع الصورة...";

  try {
    const extension =
      file.type === "image/png"
        ? "png"
        : file.type === "image/webp"
          ? "webp"
          : "jpg";

    const imageRef = ref(
      storage,
      `member-avatars/${currentUser.uid}/avatar.${extension}`,
    );

    await uploadBytes(imageRef, file, {
      contentType: file.type,
    });

    const imageUrl = await getDownloadURL(imageRef);

    selectAvatar("upload", { imageUrl });

    showMessage("تم رفع الصورة. اضغط حفظ الهوية لتأكيد بياناتك.", "success");
  } catch (error) {
    console.error("[LOLME ID] Upload error:", error);

    showMessage(
      "تعذر رفع الصورة. راجع صلاحيات التخزين وحاول مرة أخرى.",
      "error",
    );
  } finally {
    isUploading = false;
    uploadButton.disabled = false;
    uploadButton.textContent = "رفع صورة";
    fileInput.value = "";
  }
});

// تحديث معاينة الاسم
displayNameInput?.addEventListener("input", updatePreview);

// حفظ الهوية
saveButton?.addEventListener("click", saveProfile);

// التحقق من تسجيل الدخول
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.replace("/login");
    return;
  }

  currentUser = user;

  status.textContent = "تم تسجيل الدخول بنجاح.";

  email.textContent = user.email || "غير متاح";

  const providers = user.providerData.map((item) => {
    return item.providerId === "google.com"
      ? "Google"
      : item.providerId === "password"
        ? "البريد الإلكتروني"
        : item.providerId;
  });

  provider.textContent = providers.join("، ") || "غير معروف";

  previewEmail.textContent = user.email || "";

  try {
    await loadProfile(user);
  } catch (error) {
    console.error("[LOLME ID] Load profile error:", error);

    displayNameInput.value = getDefaultDisplayName(user);
    bioInput.value = "";

    if (user.photoURL) {
      selectAvatar("google", {
        imageUrl: user.photoURL,
      });
    } else {
      selectAvatar("preset", {
        presetId: "avatar-01",
      });
    }

    showMessage(
      "تعذر تحميل بيانات الهوية المحفوظة. يمكنك المحاولة لاحقًا.",
      "error",
    );
  }

  details.hidden = false;
  await loadMyJokes();
});

// تسجيل الخروج
logout?.addEventListener("click", async () => {
  logout.disabled = true;

  try {
    await signOut(auth);
    window.location.replace("/login");
  } catch (error) {
    console.error("Sign out error:", error);

    status.textContent = "تعذر تسجيل الخروج. حاول مرة أخرى.";
    logout.disabled = false;
  }
});

// // public/js/account.js
// import {
//   auth,
//   onAuthStateChanged,
//   signOut
// } from "/js/firebase.js";

// const status = document.getElementById("account-status");
// const details = document.getElementById("account-details");
// const email = document.getElementById("account-email");
// const provider = document.getElementById("account-provider");
// const logout = document.getElementById("logout-button");

// onAuthStateChanged(auth, (user) => {
//   if (!user) {
//     window.location.replace("/login");
//     return;
//   }

//   status.textContent = "تم تسجيل الدخول بنجاح.";
//   email.textContent = user.email || "غير متاح";

//   const providers = user.providerData.map((item) => {
//     return item.providerId === "google.com"
//       ? "Google"
//       : item.providerId === "password"
//         ? "البريد الإلكتروني"
//         : item.providerId;
//   });

//   provider.textContent = providers.join("، ") || "غير معروف";
//   details.hidden = false;
// });

// logout?.addEventListener("click", async () => {
//   logout.disabled = true;

//   try {
//     await signOut(auth);
//     window.location.replace("/login");
//   } catch (error) {
//     console.error("Sign out error:", error);
//     status.textContent = "تعذر تسجيل الخروج. حاول مرة أخرى.";
//     logout.disabled = false;
//   }
// });
