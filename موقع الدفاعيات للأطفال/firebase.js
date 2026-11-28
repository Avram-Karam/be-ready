import { firebaseConfig } from "./firebase-config.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, query, orderBy, serverTimestamp }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export const configured = !!firebaseConfig.projectId && !String(firebaseConfig.apiKey).startsWith("YOUR");
let db = null;
if (configured) db = getFirestore(initializeApp(firebaseConfig));

// الأسئلة المنشورة (لو مفيش اتصال أو مفيش بيانات يرجع null والموقع يستخدم الأسئلة الافتراضية)
export async function loadFaq() {
  if (!configured) return null;
  try {
    const snap = await getDocs(query(collection(db, "faq"), orderBy("order")));
    const list = snap.docs.map(d => ({ docId: d.id, ...d.data() }));
    return list.length ? list : null;
  } catch (e) { console.warn("faq load failed", e); return null; }
}

// إرسال سؤال جديد لصندوق الوارد (الإدارة بس هي اللي تقدر تقراه)
export async function submitQuestion(text) {
  if (!configured) throw new Error("not-configured");
  await addDoc(collection(db, "questions_inbox"), {
    text, createdAt: serverTimestamp(), status: "new"
  });
}
