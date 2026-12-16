import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, doc, getDoc, addDoc, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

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

let activeUser = null, activeProfile = null, toolName = versionId ? versionId.toUpperCase() : "Tool";
let siteMaint = false, siteMaintMsg = "", toolMaint = false, adminBypassed = false, unsubs = [];

function backToWorkshop() {
  if (window.self !== window.top) {
    window.parent.postMessage({ type: "ATW_CLOSE_STUDIO" }, window.location.origin);
  } else {
    window.location.replace("../index.html");
  }
}

function updateLockOverlay() {
  const existing = document.getElementById("atwMaintLock");
  const isAdmin = activeProfile?.role === "admin";
  const locked = (siteMaint || toolMaint) && !(isAdmin && adminBypassed);

  if (!locked) {
    if (existing) existing.remove();
    document.documentElement.style.overflow = "";
    return;
  }

  document.documentElement.style.overflow = "hidden";
  const title = siteMaint ? "Site Under Maintenance" : `${toolName} Under Maintenance`;
  const msg = siteMaint
    ? (siteMaintMsg || "Poori website abhi maintenance par hai. Kripya kuch der baad dobara try karein.")
    : "Admin ne is tool ko abhi maintenance par rakha hai. Kripya baad mein try karein.";

  let box = existing;
  if (!box) {
    box = document.createElement("div");
    box.id = "atwMaintLock";
    box.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:#f5f7fc;display:grid;place-items:center;padding:20px;";
    document.body.appendChild(box);
  }
  box.innerHTML = `
    <div style="max-width:460px;width:100%;background:#fff;border:1px solid #e2e8f0;border-radius:22px;padding:34px 28px;text-align:center;box-shadow:0 20px 50px rgba(15,23,42,.15);font-family:system-ui,sans-serif;">
      <div style="font-size:44px;margin-bottom:10px;">🔧</div>
      <h2 style="margin:0 0 10px;color:#d97706;font-size:22px;">${title}</h2>
      <p style="color:#475569;margin:0 0 22px;font-size:14.5px;line-height:1.6;">${msg}</p>
      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
        <button id="atwMaintBackBtn" type="button" style="padding:11px 20px;background:#4f46e5;color:#fff;border:none;border-radius:11px;font-weight:700;font-size:14px;cursor:pointer;">← Workshop Par Wapas Jaayein</button>
        ${isAdmin ? `<button id="atwAdminBypassBtn" type="button" style="padding:11px 18px;background:#f1f5f9;color:#0f172a;border:1px solid #cbd5e1;border-radius:11px;font-weight:700;font-size:13px;cursor:pointer;">👁 Admin Preview</button>` : ""}
      </div>
    </div>
  `;
  const backBtn = document.getElementById("atwMaintBackBtn");
  if (backBtn) backBtn.onclick = backToWorkshop;
  const bypassBtn = document.getElementById("atwAdminBypassBtn");
  if (bypassBtn) bypassBtn.onclick = () => { adminBypassed = true; updateLockOverlay(); };
}

onAuthStateChanged(auth, async (fbUser) => {
  unsubs.forEach(fn => { try { fn(); } catch {} }); unsubs = [];
  if (!fbUser) { backToWorkshop(); return; }

  const snap = await getDoc(doc(db, "users", fbUser.uid));
  if (!snap.exists() || snap.data().status === "blocked") { backToWorkshop(); return; }

  const profile = snap.data();
  const allowed = profile.role === "admin"
    ? ["v1","v2","v3","v4","v5","v6","v7"]
    : (Array.isArray(profile.allowedVersions) ? profile.allowedVersions : ["v4"]);

  if (versionId && !allowed.includes(versionId)) {
    document.body.innerHTML = `
      <div style="min-height:100vh;display:grid;place-items:center;font-family:sans-serif;background:#f5f7fc;padding:24px;">
        <div style="max-width:440px;background:#fff;border:1px solid #e2e8f0;border-radius:20px;padding:32px;text-align:center;">
          <h2 style="margin:0 0 10px;color:#dc2626;">Access Restricted (${versionId.toUpperCase()})</h2>
          <p style="color:#475569;margin:0 0 20px;">You don't have permission to open this version. Contact Admin.</p>
          <button id="atwDenyBackBtn" type="button" style="padding:10px 20px;background:#4f46e5;color:#fff;border:none;border-radius:10px;font-weight:600;cursor:pointer;">Go Back to Workshop</button>
        </div>
      </div>`;
    const dbBtn = document.getElementById("atwDenyBackBtn");
    if (dbBtn) dbBtn.onclick = backToWorkshop;
    return;
  }

  activeUser = fbUser;
  activeProfile = profile;

  unsubs.push(
    onSnapshot(doc(db, "settings", "workspace"), ws => {
      const d = ws.exists() ? ws.data() : {};
      siteMaint = Boolean(d.siteMaintenance);
      siteMaintMsg = d.siteMaintenanceMsg || "";
      updateLockOverlay();
    })
  );

  if (versionId) {
    unsubs.push(
      onSnapshot(doc(db, "tools", versionId), ts => {
        if (ts.exists()) {
          toolName = ts.data().name || toolName;
          toolMaint = ts.data().status === "maintenance";
        } else {
          toolMaint = false;
        }
        updateLockOverlay();
      })
    );
  }
});

async function recordAction(action) {
  if (!activeUser || !activeProfile || !versionId) return;
  try {
    await addDoc(collection(db, "logs"), {
      userId: activeUser.uid, userName: activeProfile.name, userEmail: activeProfile.email,
      versionId, toolName, action, createdAt: serverTimestamp()
    });
  } catch {}
}

async function saveSharedData(title, details) {
  if (!activeUser || !activeProfile) return;
  await addDoc(collection(db, "shared_data"), {
    title, versionTag: versionId || "general", details,
    createdByUid: activeUser.uid, createdByName: activeProfile.name, createdAt: serverTimestamp()
  });
}

const origPrint = window.print;
window.print = function () { recordAction("Printed / Saved PDF"); return origPrint.apply(this, arguments); };
window.ATWTracker = { log: recordAction, saveSharedData };
