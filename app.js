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
  games: ["🎮 Free Games", "বিনামূল্যে গেম খেলুন।"],
  shop: ["🛍️ Shop", "বৈধ পণ্য ও সেবা কিনুন।"],
  bonus: ["🎁 Daily Bonus", "Virtual Coins বোনাস।"],
  referral: ["👥 Referral", "বন্ধুদের আমন্ত্রণ জানান।"],
  history: ["📜 Game History", "গেমের ইতিহাস।"],
  profile: ["👤 Profile", "আপনার অ্যাকাউন্টের তথ্য।"],
  withdraw: ["💸 Withdraw", "অনুমোদিত Refund ব্যবস্থা এখনো চালু হয়নি।"],
  withdrawHistory: ["📤 Refund History", "Refund-এর ইতিহাস।"],
  adminApproval: ["👑 Admin Approval", "অ্যাডমিন অনুমোদন ব্যবস্থা।"]
};

const content = $("content-panel");

function showDeposit() {
  content.innerHTML = `
    <h2>💰 Deposit</h2>
    <p class="muted">পেমেন্ট পদ্ধতি নির্বাচন করুন।</p>

    <form id="deposit-form">
      <label>Payment Method</label>
      <select id="deposit-method" required>
        <option value="bKash">bKash</option>
        <option value="Nagad">Nagad</option>
      </select>

      <label>Amount (BDT)</label>
      <input
        id="deposit-amount"
        type="number"
        min="10"
        max="50000"
        step="1"
        placeholder="টাকার পরিমাণ লিখুন"
        required
      >

      <p class="muted">
        bKash ও Nagad Merchant অনুমোদন এখনো সম্পন্ন হয়নি।
      </p>

      <button type="submit" class="primary">
        Check Payment Availability
      </button>

      <p id="deposit-message" class="message" aria-live="polite"></p>
    </form>
  `;

  $("deposit-form").addEventListener("submit", (e) => {
    e.preventDefault();

    const method = $("deposit-method").value;
    const amount = Number($("deposit-amount").value);

    if (!Number.isInteger(amount) || amount < 10 || amount > 50000) {
      $("deposit-message").textContent =
        "১০ থেকে ৫০,০০০ টাকার মধ্যে পূর্ণ সংখ্যা লিখুন।";
      return;
    }

    $("deposit-message").textContent =
      method + " Merchant অনুমোদন ও Payment API পাওয়ার পর Deposit চালু হবে। এখন কোনো টাকা পাঠাবেন না।";
  });
}

function showDepositHistory() {
  content.innerHTML = `
    <h2>📜 Deposit History</h2>
    <p class="muted">
      এখনো কোনো যাচাইকৃত Deposit লেনদেন নেই।
    </p>
  `;
}

document.querySelectorAll("[data-panel]").forEach(btn => {
  btn.addEventListener("click", () => {
    const key = btn.dataset.panel;

    if (key === "deposit") {
      showDeposit();
      return;
    }

    if (key === "depositHistory") {
      showDepositHistory();
      return;
    }

    const panel = panels[key];

    if (!panel) return;

    content.innerHTML = `
      <h2>${panel[0]}</h2>
      <p class="muted">${panel[1]}</p>
    `;

    content.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  });
});
