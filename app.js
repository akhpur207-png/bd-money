import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  onAuthStateChanged,
  signOut,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const $ = (id) => document.getElementById(id);

let mode = "login";

function showMessage(message) {
  $("auth-message").textContent = message;
}

document.querySelectorAll(".tab").forEach(btn => {
  btn.addEventListener("click", () => {
    mode = btn.dataset.mode;

    document.querySelectorAll(".tab").forEach(tab => {
      tab.classList.toggle("active", tab === btn);
    });

    $("name").parentElement.hidden = mode !== "register";

    $("auth-submit").textContent =
      mode === "register" ? "Create Account" : "Login";

    showMessage("");
  });
});

$("name").parentElement.hidden = true;

$("auth-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  showMessage("Please wait...");

  const email = $("email").value.trim();
  const password = $("password").value;
  const name = $("name").value.trim() || "BD MONEY User";

  if (!email || !password) {
    showMessage("Email এবং Password লিখুন।");
    return;
  }

  if (password.length < 6) {
    showMessage("Password কমপক্ষে ৬ অক্ষরের হতে হবে।");
    return;
  }

  try {
    if (mode === "register") {

      const cred = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );

      await updateProfile(cred.user, {
        displayName: name
      });

      await setDoc(doc(db, "users", cred.user.uid), {
        displayName: name,
        email: email,
        role: "user",
        virtualCoins: 0,
        createdAt: serverTimestamp()
      });

      await sendEmailVerification(cred.user);

      showMessage(
        "Account created! Gmail inbox-এ verification link দেখুন।"
      );

    } else {

      await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

      showMessage("Login successful!");

    }

  } catch (err) {

    console.error("Firebase Error:", err);

    showMessage(
      "Firebase Error: " +
      (err.code || "unknown") +
      " - " +
      (err.message || "Please try again")
    );

  }
});

$("reset-password").addEventListener("click", async () => {

  const email = $("email").value.trim();

  if (!email) {
    showMessage("আগে Email লিখুন।");
    return;
  }

  try {

    await sendPasswordResetEmail(auth, email);

    showMessage("Password reset email পাঠানো হয়েছে।");

  } catch (err) {

    console.error(err);

    showMessage(
      "Firebase Error: " + err.code + " - " + err.message
    );

  }

});

$("logout-btn").addEventListener("click", async () => {

  try {
    await signOut(auth);
  } catch (err) {
    showMessage(err.message);
  }

});

onAuthStateChanged(auth, async (user) => {

  $("auth-view").hidden = !!user;
  $("app-view").hidden = !user;
  $("logout-btn").hidden = !user;

  if (!user) {
    $("user-label").textContent = "Guest";
    return;
  }

  $("user-label").textContent = user.email || "Signed in";

  $("display-name").textContent =
    user.displayName || "Player";

  try {

    const userSnap = await getDoc(
      doc(db, "users", user.uid)
    );

    if (userSnap.exists()) {

      const data = userSnap.data();

      $("display-name").textContent =
        data.displayName || user.displayName || "Player";

      $("coin-balance").textContent =
        Number(data.virtualCoins || 0).toLocaleString();

    }

    const adminSnap = await getDoc(
      doc(db, "admins", user.uid)
    );

    $("admin-panel").hidden = !(
      adminSnap.exists() &&
      adminSnap.data().role === "owner"
    );

  } catch (err) {

    console.error("Profile Error:", err);

  }

});

const panels = {

  games: [
    "🎮 Free Games",
    "বিনামূল্যের গেম খেলুন। কোনো বাজি বা নগদ পুরস্কার নেই।"
  ],

  shop: [
    "🛍️ Shop",
    "বৈধ পণ্য ও সেবা কিনুন।"
  ],

  bonus: [
    "🎁 Daily Bonus",
    "বিনামূল্যের Virtual Coins সংগ্রহ করুন।"
  ],

  referral: [
    "👥 Referral",
    "বন্ধুদের আমন্ত্রণ জানান।"
  ],

  history: [
    "📜 Game History",
    "আপনার গেমের ইতিহাস এখানে দেখা যাবে।"
  ],

  profile: [
    "👤 Profile",
    "আপনার অ্যাকাউন্টের তথ্য।"
  ]

};

document.querySelectorAll("[data-panel]").forEach(btn => {

  btn.addEventListener("click", () => {

    const panel = panels[btn.dataset.panel];

    if (!panel) return;

    const [title, body] = panel;

    $("content-panel").innerHTML =
      `<h2>${title}</h2><p class="muted">${body}</p>`;

  });

});
// BD MONEY Extra Menu

panels.deposit = [
  "💰 Deposit",
  "বৈধ Shop Payment-এর জন্য পেমেন্ট রিকোয়েস্ট করুন।"
];

panels.withdraw = [
  "💸 Withdraw",
  "অনুমোদিত Shop Refund Request করুন।"
];

panels.depositHistory = [
  "📜 Deposit History",
  "আপনার পেমেন্ট রিকোয়েস্টের ইতিহাস।"
];

panels.withdrawHistory = [
  "📜 Withdrawal History",
  "আপনার Refund Request-এর ইতিহাস।"
];
panels.deposit = ["💰 Deposit", "Shop Payment Request"];
panels.withdraw = ["💸 Withdraw", "Shop Refund Request"];
panels.depositHistory = ["📜 Deposit History", "Payment history"];
panels.withdrawHistory = ["📜 Withdrawal History", "Refund history"];
