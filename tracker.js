import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  addDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAeqmNFReoj3hkQYpI3gvrGYlWZH8r_fE0",
  authDomain: "ajeetoffice-b77e8.firebaseapp.com",
  projectId: "ajeetoffice-b77e8",
  storageBucket: "ajeetoffice-b77e8.firebasestorage.app",
  messagingSenderId: "102434750693",
  appId: "1:102434750693:web:c178f03f090988399d940c",
  measurementId: "G-BP7Y1C1733"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const match = window.location.pathname.match(/version([1-7])/i);
const versionId = match ? "v" + match[1] : null;

let activeUser = null;
let activeProfile = null;
let toolName = versionId ? versionId.toUpperCase() : "Tool";

onAuthStateChanged(auth, async (fbUser) => {
  if (!fbUser) {
    window.location.replace("../index.html");
    return;
  }

  const snap = await getDoc(doc(db, "users", fbUser.uid));
  if (!snap.exists() || snap.data().status === "blocked") {
    window.location.replace("../index.html");
    return;
  }

  const profile = snap.data();
  const allowed = profile.role === "admin"
    ? ["v1", "v2", "v3", "v4", "v5", "v6", "v7"]
    : (Array.isArray(profile.allowedVersions) ? profile.allowedVersions : ["v4"]);

  // Block direct URL access if user does not have permission for this version
  if (versionId && !allowed.includes(versionId)) {
    document.body.innerHTML = `
      <div style="min-height:100vh; display:grid; place-items:center; font-family:sans-serif; background:#f5f7fc; padding:24px;">
        <div style="max-width:440px; background:#fff; border:1px solid #e2e8f0; border-radius:20px; padding:32px; text-align:center;">
          <h2 style="margin:0 0 10px; color:#dc2626;">Access Restricted (${versionId.toUpperCase()})</h2>
          <p style="color:#475569; margin:0 0 20px;">You don't have permission to open this version. Contact Admin to unlock it.</p>
          <a href="../index.html" style="display:inline-block; padding:10px 20px; background:#4f46e5; color:#fff; border-radius:10px; text-decoration:none; font-weight:600;">Go Back to Workshop</a>
        </div>
      </div>
    `;
    return;
  }

  activeUser = fbUser;
  activeProfile = profile;

  if (versionId) {
    const tSnap = await getDoc(doc(db, "tools", versionId));
    if (tSnap.exists()) toolName = tSnap.data().name || toolName;
  }
});

async function recordAction(action) {
  if (!activeUser || !activeProfile || !versionId) return;
  try {
    await addDoc(collection(db, "logs"), {
      userId: activeUser.uid,
      userName: activeProfile.name,
      userEmail: activeProfile.email,
      versionId,
      toolName,
      action,
      createdAt: serverTimestamp()
    });
  } catch (e) {
    console.error("Log error:", e);
  }
}

async function saveSharedData(title, details) {
  if (!activeUser || !activeProfile) return;
  await addDoc(collection(db, "shared_data"), {
    title,
    versionTag: versionId || "general",
    details,
    createdByUid: activeUser.uid,
    createdByName: activeProfile.name,
    createdAt: serverTimestamp()
  });
}

const origPrint = window.print;
window.print = function () {
  recordAction("Printed / Saved PDF");
  return origPrint.apply(this, arguments);
};

window.ATWTracker = { log: recordAction, saveSharedData };
