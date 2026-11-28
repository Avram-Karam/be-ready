import { DEFAULT_QUESTIONS } from "./data.js";
import { loadFaq, submitQuestion, configured } from "./firebase.js";

const COLORS = ["c0","c1","c2","c3","c4","c5"];
const ICON_FALLBACK = "💡";
let QUESTIONS = DEFAULT_QUESTIONS.map((x,i)=>({...x,order:i+1}));

// حماية من حقن HTML (المحتوى ممكن يجي من قاعدة البيانات)
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

const grid = document.getElementById("qgrid");
const modal = document.getElementById("modal");
const mbody = document.getElementById("mbody");
let cur = 0;

function cardHTML(x,i){
  return `<article class="card qcard show" data-i="${i}">
    <div class="img ${COLORS[i%6]}"><span class="num">${String(i+1).padStart(2,"0")}</span>${x.img?`<img src="${esc(x.img)}" alt="" loading="lazy">`:esc(x.icon||ICON_FALLBACK)}</div>
    <h3><span>${esc(x.q)}</span></h3></article>`;
}
function renderGrid(list=QUESTIONS){
  grid.innerHTML = list.length
    ? list.map(x=>cardHTML(x,QUESTIONS.indexOf(x))).join("")
    : `<p class="cap">مفيش نتيجة، جرّب كلمة تانية.</p>`;
  fitCards();
}

function openQ(i){
  cur = i;
  const x = QUESTIONS[i];
  const v = x.v || ["",""];
  mbody.innerHTML = `
    <div class="m-top ${COLORS[i%6]}"><span class="num">السؤال ${i+1} من ${QUESTIONS.length}</span>${x.img?`<img class="m-poster" src="${esc(x.img)}" alt="${esc(x.q)}">`:`<div class="m-icon">${esc(x.icon||ICON_FALLBACK)}</div>`}</div>
    <div class="m-content">
      <h2>${esc(x.q)}</h2>
      ${(x.a||[]).map(p=>`<p>${esc(p)}</p>`).join("")}
      ${v[0]?`<blockquote>“${esc(v[0])}” <cite>( ${esc(v[1])} )</cite></blockquote>`:""}
      <div class="m-nav">
        <button class="btn btn-outline" id="mprev">→ السابق</button>
        <button class="btn btn-solid" id="mnext">التالي ←</button>
      </div>
    </div>`;
  document.getElementById("mprev").onclick=()=>openQ((cur-1+QUESTIONS.length)%QUESTIONS.length);
  document.getElementById("mnext").onclick=()=>openQ((cur+1)%QUESTIONS.length);
  modal.classList.add("open"); document.body.style.overflow="hidden";
  mbody.scrollTop=0;
}
function closeQ(){modal.classList.remove("open");document.body.style.overflow=""}
grid.addEventListener("click",e=>{const c=e.target.closest(".qcard"); if(c) openQ(+c.dataset.i)});
document.getElementById("mclose").onclick=closeQ;
modal.addEventListener("click",e=>{if(e.target===modal)closeQ()});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeQ()});
document.getElementById("randomQ").onclick=()=>openQ(Math.floor(Math.random()*QUESTIONS.length));

// بحث
document.getElementById("search").addEventListener("input",e=>{
  const t=e.target.value.trim();
  renderGrid(t?QUESTIONS.filter(x=>x.q.includes(t)||(x.a||[]).join(" ").includes(t)):QUESTIONS);
});

// ملاءمة نص الكارت
function fitCards(){
  document.querySelectorAll(".card h3").forEach(h=>{
    let s=22; h.style.fontSize=s+"px";
    const sp=h.firstElementChild, max=h.clientHeight-16;
    while(sp.offsetHeight>max && s>12){s--; h.style.fontSize=s+"px";}
  });
}
window.addEventListener("resize",fitCards);
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(fitCards);

// إرسال سؤال من الزوار
const form = document.getElementById("askForm");
const msg = document.getElementById("askMsg");
form.addEventListener("submit", async e=>{
  e.preventDefault();
  const hp = form.querySelector('[name="website"]').value;       // فخ للروبوتات (مخفي)
  const text = form.querySelector('[name="q"]').value.trim().replace(/\s+/g," ");
  const last = +localStorage.getItem("km_last_ask")||0;
  const say = (t,ok)=>{msg.textContent=t;msg.className="ask-msg "+(ok?"ok":"bad")};
  if(hp) return say("شكرًا ليك! 🌟",true);                        // الروبوت يفتكر إنه نجح
  if(text.length<3||text.length>300) return say("اكتب سؤال من 3 لـ 300 حرف.",false);
  if(Date.now()-last<60000) return say("استنى دقيقة قبل ما تبعت سؤال تاني 🙂",false);
  const btn=form.querySelector("button"); btn.disabled=true;
  try{
    await submitQuestion(text);
    localStorage.setItem("km_last_ask",Date.now());
    form.reset(); say("وصلنا سؤالك، شكرًا ليك! 🌟",true);
  }catch(err){
    say(configured?"حصلت مشكلة، حاول تاني بعد شوية.":"استقبال الأسئلة لسه مش متفعّل.",false);
  }
  btn.disabled=false;
});

// ظهور تدريجي
const io = new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("show");io.unobserve(e.target)}}),{threshold:0,rootMargin:"0px 0px -5% 0px"});
document.querySelectorAll("h2,.step,.ask-box").forEach(el=>{el.classList.add("reveal");io.observe(el)});

// تحميل الأسئلة من قاعدة البيانات (لو متفعّلة)
renderGrid();
loadFaq().then(list=>{ if(list){ QUESTIONS=list; renderGrid(); } });
