import { firebaseConfig } from "./firebase-config.js";
import { DEFAULT_QUESTIONS } from "./data.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, getDocs, getDoc, doc, addDoc, setDoc, updateDoc, deleteDoc, query, orderBy }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

if (String(firebaseConfig.apiKey).startsWith("YOUR")) {
  $("loginMsg").textContent = "لسه ما حطّيتش بيانات Firebase في firebase-config.js";
  $("loginForm").querySelector("button").disabled = true;
  throw new Error("firebase not configured");
}
const app = initializeApp(firebaseConfig);
const auth = getAuth(app), db = getFirestore(app);

// ---- دخول ----
$("loginForm").addEventListener("submit", async e => {
  e.preventDefault(); $("loginMsg").textContent = "";
  try { await signInWithEmailAndPassword(auth, $("email").value, $("pass").value); }
  catch { $("loginMsg").textContent = "البريد أو كلمة المرور غلط."; }
});
$("logout").onclick = () => signOut(auth);

onAuthStateChanged(auth, async user => {
  let ok = false;
  if (user) {
    try { ok = (await getDoc(doc(db, "admins", user.uid))).exists(); } catch {}
    if (!ok) { $("loginMsg").textContent = "الحساب ده مش مسجّل كأدمن."; await signOut(auth); return; }
  }
  $("loginBox").hidden = ok; $("panel").hidden = !ok; $("logout").hidden = !ok;
  if (ok) { loadInbox(); loadFaq(); }
});

// ---- تبويبات ----
document.querySelectorAll(".a-tabs button").forEach(b => b.onclick = () => {
  document.querySelectorAll(".a-tabs button").forEach(x => x.classList.toggle("on", x === b));
  document.querySelectorAll(".a-tab").forEach(t => t.hidden = t.id !== "tab-" + b.dataset.tab);
});

// ---- الوارد ----
async function loadInbox() {
  const snap = await getDocs(query(collection(db, "questions_inbox"), orderBy("createdAt", "desc")));
  const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  $("newCount").textContent = items.filter(i => i.status === "new").length || "";
  $("inboxList").innerHTML = items.length ? items.map(i => `
    <div class="a-item ${i.status}">
      <p>${esc(i.text)}</p>
      <small>${i.createdAt?.toDate ? i.createdAt.toDate().toLocaleString("ar-EG") : ""} · ${i.status === "new" ? "جديد" : "تم"}</small>
      <div class="a-actions">
        <button data-act="answer" data-id="${i.id}" data-text="${esc(i.text)}">✍️ جاوب وانشر</button>
        <button data-act="done" data-id="${i.id}">✔ تم</button>
        <button data-act="del" data-id="${i.id}" class="danger">🗑 حذف</button>
      </div>
    </div>`).join("") : "<p>مفيش أسئلة جديدة.</p>";
}
$("inboxList").addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return;
  const id = b.dataset.id;
  if (b.dataset.act === "answer") openEditor({ q: b.dataset.text, inboxId: id });
  if (b.dataset.act === "done") { await updateDoc(doc(db, "questions_inbox", id), { status: "done" }); loadInbox(); }
  if (b.dataset.act === "del" && confirm("حذف السؤال ده؟")) { await deleteDoc(doc(db, "questions_inbox", id)); loadInbox(); }
});

// ---- المنشور ----
let faq = [];
async function loadFaq() {
  const snap = await getDocs(query(collection(db, "faq"), orderBy("order")));
  faq = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  $("faqList").innerHTML = faq.length ? faq.map(f => `
    <div class="a-item">
      <p><b>${f.order}.</b> ${esc(f.icon)} ${esc(f.q)}</p>
      <div class="a-actions">
        <button data-act="edit" data-id="${f.id}">✏️ تعديل</button>
        <button data-act="del" data-id="${f.id}" class="danger">🗑 حذف</button>
      </div></div>`).join("") : "<p>مفيش أسئلة منشورة. اضغط «استيراد» لإضافة الأسئلة الحالية.</p>";
}
$("faqList").addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return;
  const f = faq.find(x => x.id === b.dataset.id);
  if (b.dataset.act === "edit") openEditor(f);
  if (b.dataset.act === "del" && confirm("حذف السؤال ده من الموقع؟")) { await deleteDoc(doc(db, "faq", f.id)); loadFaq(); }
});
$("newFaq").onclick = () => openEditor({});
$("importDefaults").onclick = async () => {
  if (faq.length && !confirm("فيه أسئلة منشورة بالفعل. تضيف الأسئلة الافتراضية برضه؟")) return;
  let n = faq.length;
  for (const q of DEFAULT_QUESTIONS) await addDoc(collection(db, "faq"), { order: ++n, q: q.q, a: q.a, v: q.v, icon: q.icon, cat: q.cat, img: q.img });
  loadFaq();
};

// ---- المحرر ----
let editing = null;
function openEditor(f) {
  editing = f; $("edMsg").textContent = "";
  $("edQ").value = f.q || ""; $("edIcon").value = f.icon || "💡";
  $("edA").value = (f.a || []).join("\n"); $("edV").value = f.v?.[0] || ""; $("edR").value = f.v?.[1] || "";
  $("edO").value = f.order || faq.length + 1;
  $("edTitle").textContent = f.id ? "تعديل سؤال" : "سؤال جديد";
  $("editor").classList.add("open");
}
$("edClose").onclick = () => $("editor").classList.remove("open");
$("edSave").onclick = async () => {
  const data = {
    q: $("edQ").value.trim(), icon: $("edIcon").value.trim() || "💡",
    a: $("edA").value.split("\n").map(s => s.trim()).filter(Boolean),
    v: [$("edV").value.trim(), $("edR").value.trim()], order: +$("edO").value || 1, cat: editing.cat || "bible", img: editing.img || ""
  };
  if (!data.q || !data.a.length) { $("edMsg").textContent = "اكتب السؤال والإجابة."; return; }
  try {
    if (editing.id) await setDoc(doc(db, "faq", editing.id), data);
    else await addDoc(collection(db, "faq"), data);
    if (editing.inboxId) await updateDoc(doc(db, "questions_inbox", editing.inboxId), { status: "done" });
    $("editor").classList.remove("open"); loadFaq(); loadInbox();
  } catch { $("edMsg").textContent = "فشل الحفظ. اتأكد إنك أدمن."; }
};
