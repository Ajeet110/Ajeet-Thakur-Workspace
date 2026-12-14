import { auth, db, isFirebaseConfigured } from "./firebase-config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  collection,
  doc,
  getDoc,
  addDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

if (isFirebaseConfigured && auth && db) {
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
    activeUser = fbUser;
    activeProfile = snap.data();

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

  // Auto-log when user prints or saves PDF
  const origPrint = window.print;
  window.print = function () {
    recordAction("Printed / Saved PDF");
    return origPrint.apply(this, arguments);
  };

  window.ATWTracker = { log: recordAction };
}
