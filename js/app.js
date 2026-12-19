import { initializeApp } from "https://www.gstatic.com/firebasejs/12.15.0/firebase-app.js";
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signOut, reauthenticateWithCredential, updatePassword, EmailAuthProvider,
  sendPasswordResetEmail, verifyBeforeUpdateEmail
} from "https://www.gstatic.com/firebasejs/12.15.0/firebase-auth.js";
import {
  getFirestore, doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc, getDocs,
  collection, query, where, orderBy, onSnapshot, arrayUnion, arrayRemove, writeBatch, increment
} from "https://www.gstatic.com/firebasejs/12.15.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAGvZlrTMy8JLZR3KA2R11NMF-V7ADpZRw",
  authDomain: "taskmanager-3d350.firebaseapp.com",
  projectId: "taskmanager-3d350",
  storageBucket: "taskmanager-3d350.firebasestorage.app",
  messagingSenderId: "138623495374",
  appId: "1:138623495374:web:4a771e3142e3a89c35f49f",
  measurementId: "G-6E008L9V83"
};
const fbApp = initializeApp(firebaseConfig);
const auth = getAuth(fbApp);
const db = getFirestore(fbApp);

(()=>{
document.addEventListener('langchange',()=>{
  if(!currentUser) return;
  renderAll();
  if(currentPage==='groups') renderGroupsPage();
  if(currentPage==='groupDetail'&&currentGroup){ renderGroupDetail(); }
});

// ══════════════════════════════════
//  UTILS
// ══════════════════════════════════
const $ = id => document.getElementById(id);
const esc = s => { const d=document.createElement('div'); d.textContent=s; return d.innerHTML; };
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const pad = n => String(n).padStart(2,'0');
const toISO = (y,m,d) => `${y}-${pad(m+1)}-${pad(d)}`;
const sanitize = html => {
  const allowed=['B','I','U','STRONG','EM','UL','OL','LI','BR','P','SPAN','DIV'];
  const t=document.createElement('div'); t.innerHTML=html;
  t.querySelectorAll('*').forEach(el=>{
    if(!allowed.includes(el.tagName)) el.replaceWith(document.createTextNode(el.textContent));
    else Array.from(el.attributes).forEach(a=>el.removeAttribute(a.name));
  });
  return t.innerHTML;
};
const today = () => new Date().toISOString().slice(0,10);
const formatDate = iso => {
  if(!iso) return 'No date';
  const d=new Date(iso+'T00:00:00'), t=new Date(); t.setHours(0,0,0,0);
  const diff=Math.round((d-t)/86400000);
  if(diff===0) return 'Today'; if(diff===1) return 'Tomorrow'; if(diff===-1) return 'Yesterday';
  return d.toLocaleDateString(LOC(),{month:'short',day:'numeric',year:d.getFullYear()!==t.getFullYear()?'numeric':undefined});
};
const isOverdue = t => !t.completed && t.due && t.due < today();
const pRank = {high:0,medium:1,low:2};

// ══════════════════════════════════
//  SVG ICONS (replace emoji glyphs so rendering is consistent across devices)
// ══════════════════════════════════
const ICONS = {
  alertTriangle:'<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  clock:'<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  calendar:'<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  checkCircle:'<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
  copy:'<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  fileText:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>',
  clipboard:'<rect x="8" y="2" width="8" height="4" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
  users:'<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'
};
function svgIcon(path,size=16){
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;vertical-align:middle;">${path}</svg>`;
}

const GROUP_ICON_PATHS = {
  '🚀':'<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
  '💡':'<line x1="9" y1="18" x2="15" y2="18"/><line x1="10" y1="22" x2="14" y2="22"/><path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5.487.487.85 1 1.5 2.5"/>',
  '🎯':'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  '🛠️':'<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  '📋':ICONS.clipboard,
  '🎨':'<circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
  '📊':'<line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/>',
  '💬':'<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
  '⚡':'<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  '🌍':'<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  '🏆':'<circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/>',
  '🔥':'<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  '👥':ICONS.users
};
function groupIconSvg(emoji,size=18){
  return svgIcon(GROUP_ICON_PATHS[emoji]||GROUP_ICON_PATHS['👥'],size);
}

// ══════════════════════════════════
//  STATE
// ══════════════════════════════════
let currentUser = null;
let tasks = [];
let myGroups = [];
let groupTasksMap = new Map();
let groupTaskUnsubs = new Map();
let groupChatMsgs = [];
let userCache = new Map();
let unsubTasks = null, unsubGroups = null, unsubChat = null;
let sortMode = 'date';
let filterCat = 'all', filterPrio = 'all', filterStatus = 'all';
let viewMode = 'list';
let searchQ = '';
let currentPage = 'overview';
let currentGroup = null;
const openComments = new Set();
let groupSearchQ = '';

// ══════════════════════════════════
//  FIRESTORE HELPERS
// ══════════════════════════════════
async function getUserDoc(uid){
  if(userCache.has(uid)) return userCache.get(uid);
  const snap = await getDoc(doc(db,'users',uid));
  const data = snap.exists() ? {id:uid, ...snap.data()} : {id:uid, username:'Unknown', displayName:'Unknown', email:''};
  userCache.set(uid,data);
  return data;
}

function getMyGroups(){ return myGroups; }
function getGroupTasks(gid){ return groupTasksMap.get(gid)||[]; }

function reconcileGroupTaskListeners(){
  const currentIds = new Set(myGroups.map(g=>g.id));
  for(const [gid,unsub] of groupTaskUnsubs){
    if(!currentIds.has(gid)){ unsub(); groupTaskUnsubs.delete(gid); groupTasksMap.delete(gid); }
  }
  myGroups.forEach(g=>{
    if(groupTaskUnsubs.has(g.id)) return;
    const unsub = onSnapshot(collection(db,'groups',g.id,'tasks'), snap=>{
      groupTasksMap.set(g.id, snap.docs.map(d=>({id:d.id,...d.data()})));
      renderAll();
      if(currentGroup && currentGroup.id===g.id) renderGroupTasks();
    });
    groupTaskUnsubs.set(g.id, unsub);
  });
}

function subscribePersonalTasks(uid){
  if(unsubTasks) unsubTasks();
  unsubTasks = onSnapshot(collection(db,'users',uid,'tasks'), snap=>{
    tasks = snap.docs.map(d=>({id:d.id,...d.data()}));
    renderAll();
  });
}

function subscribeGroups(uid){
  if(unsubGroups) unsubGroups();
  const q = query(collection(db,'groups'), where('members','array-contains',uid));
  unsubGroups = onSnapshot(q, snap=>{
    myGroups = snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(a.createdAt||0)-(b.createdAt||0));
    reconcileGroupTaskListeners();
    renderGroupsSidebar();
    if(currentPage==='groups') renderGroupsPage();
    if(currentPage==='overview') renderOverview();
    if(currentPage==='groupDetail' && currentGroup){
      const updated = myGroups.find(g=>g.id===currentGroup.id);
      if(updated){ currentGroup=updated; renderGroupDetail(); } else { showPage('groups'); }
    }
  });
}

function subscribeGroupChat(gid){
  if(unsubChat) unsubChat();
  const q = query(collection(db,'groups',gid,'chat'), orderBy('createdAt','asc'));
  unsubChat = onSnapshot(q, snap=>{
    groupChatMsgs = snap.docs.map(d=>({id:d.id,...d.data()}));
    renderGroupChat();
  });
}
function unsubscribeGroupChat(){ if(unsubChat){ unsubChat(); unsubChat=null; } groupChatMsgs=[]; }

function teardownAllSubscriptions(){
  if(unsubTasks){ unsubTasks(); unsubTasks=null; }
  if(unsubGroups){ unsubGroups(); unsubGroups=null; }
  unsubscribeGroupChat();
  groupTaskUnsubs.forEach(unsub=>unsub());
  groupTaskUnsubs.clear();
  groupTasksMap.clear();
  userCache.clear();
}

// ══════════════════════════════════
//  THEME
// ══════════════════════════════════
const THEME_ICONS = {
  dark:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
  light:'<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"/>'
};
function applyTheme(t){
  document.body.setAttribute('data-theme',t);
  $('themeIcon').innerHTML = t==='dark'?THEME_ICONS.dark:THEME_ICONS.light;
  $('themeLabel').textContent = t==='dark'?'Dark mode':'Light mode';
  localStorage.setItem('lr-theme',t);
}
function initTheme(){
  const s=localStorage.getItem('lr-theme');
  applyTheme(s||(window.matchMedia('(prefers-color-scheme:light)').matches?'light':'dark'));
}
// Theme switch: the new theme spreads out from the toggle like an ink drop (View Transitions API).
// Browsers without it, or with reduced motion, switch instantly.
$('themeBtn').addEventListener('click',()=>{
  const next=document.body.getAttribute('data-theme')==='dark'?'light':'dark';
  const ico=$('themeIcon'); ico.classList.remove('spin'); void ico.offsetWidth; ico.classList.add('spin');
  if(!document.startViewTransition||window.matchMedia('(prefers-reduced-motion:reduce)').matches){ applyTheme(next); return; }
  const r=$('themeIcon').getBoundingClientRect();
  const x=r.left+r.width/2, y=r.top+r.height/2;
  const R=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
  const D=Math.ceil(R/0.34);                          // ink blob fills ~68% of its box, so scale until it covers the far corner
  const root=document.documentElement;
  root.classList.add('theme-wipe');
  const vt=document.startViewTransition(()=>applyTheme(next));
  vt.ready.then(()=>{
    const from={maskSize:'0px 0px',maskPosition:`${x}px ${y}px`,webkitMaskSize:'0px 0px',webkitMaskPosition:`${x}px ${y}px`};
    const to={maskSize:`${D}px ${D}px`,maskPosition:`${x-D/2}px ${y-D/2}px`,webkitMaskSize:`${D}px ${D}px`,webkitMaskPosition:`${x-D/2}px ${y-D/2}px`};
    root.animate([from,to],{duration:850,easing:'cubic-bezier(.45,0,.12,1)',fill:'forwards',pseudoElement:'::view-transition-new(root)'});
  }).catch(()=>{});
  vt.finished.finally(()=>root.classList.remove('theme-wipe'));
});

// ══════════════════════════════════
//  AUTH
// ══════════════════════════════════
$('tabLogin').addEventListener('click',()=>{
  $('tabLogin').classList.add('active'); $('tabRegister').classList.remove('active');
  $('loginForm').style.display=''; $('registerForm').style.display='none';
});
$('tabRegister').addEventListener('click',()=>{
  $('tabRegister').classList.add('active'); $('tabLogin').classList.remove('active');
  $('registerForm').style.display=''; $('loginForm').style.display='none';
});
const SYNTHETIC_DOMAIN='@ledger.local';
$('loginBtn').addEventListener('click',async ()=>{
  const username=$('loginUsername').value.trim();
  const password=$('loginPassword').value;
  if(!username||!password){ $('loginErr').textContent='Please fill all fields.'; return; }
  $('loginErr').textContent='';
  try{
    await signInWithEmailAndPassword(auth, username.includes('@')?username:username.toLowerCase()+SYNTHETIC_DOMAIN, password);   // email, or legacy username accounts
  }catch(err){
    $('loginErr').textContent='Invalid email or password.';
  }
});

// ── Forgot password ──
function showAuthPanel(which){   // 'login' | 'reset'
  $('loginForm').style.display=which==='login'?'':'none';
  $('resetForm').style.display=which==='reset'?'':'none';
  document.querySelector('.auth-tabs').style.display=which==='reset'?'none':'';
  if(which==='reset'){ $('resetEmail').value=$('loginUsername').value.includes('@')?$('loginUsername').value.trim():''; $('resetMsg').textContent=''; $('resetForm').classList.remove('sent'); setTimeout(()=>$('resetEmail').focus(),50); }
}
$('forgotLink').addEventListener('click',()=>showAuthPanel('reset'));
$('resetBack').addEventListener('click',()=>showAuthPanel('login'));
$('resetBtn').addEventListener('click',async ()=>{
  const email=$('resetEmail').value.trim(), msg=$('resetMsg');
  if(!email||!email.includes('@')){ msg.textContent='Enter a valid email.'; return; }
  $('resetBtn').disabled=true;
  try{
    await sendPasswordResetEmail(auth,email);
    msg.textContent=''; $('resetSentTo').textContent=email; $('resetForm').classList.add('sent');
  }catch(err){
    msg.textContent = err.code==='auth/invalid-email' ? 'Enter a valid email.' : err.code==='auth/too-many-requests' ? 'Too many attempts. Try again later.' : 'Could not send the email. Try again.';
  }
  $('resetBtn').disabled=false;
});
[$('resetEmail')].forEach(el=>el.addEventListener('keydown',e=>e.key==='Enter'&&$('resetBtn').click()));

// Older accounts signed in with username@ledger.local: ask Firebase to verify their real email so password reset works
function maybeMigrateEmail(fbUser){
  if(!fbUser.email||!fbUser.email.endsWith(SYNTHETIC_DOMAIN)) return;
  const real=currentUser&&currentUser.email;
  if(!real||!real.includes('@')||real.endsWith(SYNTHETIC_DOMAIN)) return;
  if(Date.now()-(currentUser.migrateMailAt||0)<864e5) return;
  verifyBeforeUpdateEmail(fbUser,real).then(()=>{
    updateDoc(doc(db,'users',fbUser.uid),{migrateMailAt:Date.now()}).catch(()=>{});
    currentUser.migrateMailAt=Date.now();
    showToast('soon',ICONS.checkCircle,t('Check your email'),t(`Confirm ${real} to enable password reset and email sign-in`));
  }).catch(()=>{});
}
$('registerBtn').addEventListener('click',async ()=>{
  const username=$('regUsername').value.trim();
  const email=$('regEmail').value.trim();
  const password=$('regPassword').value;
  if(!username||!email||!password){ $('registerErr').textContent='Please fill all fields.'; return; }
  if(password.length<6){ $('registerErr').textContent='Password must be at least 6 characters.'; return; }
  if(!/^[a-zA-Z0-9_]+$/.test(username)){ $('registerErr').textContent='Username can only contain letters, numbers and underscores.'; return; }
  $('registerErr').textContent='';
  const usernameLower=username.toLowerCase();
  try{
    const unameSnap=await getDoc(doc(db,'usernames',usernameLower));
    if(unameSnap.exists()){ $('registerErr').textContent='Username already taken.'; return; }
    const cred=await createUserWithEmailAndPassword(auth, email, password);
    await setDoc(doc(db,'users',cred.user.uid),{username,email,displayName:username,bio:'',avatarColor:AVATAR_COLORS[0],photoURL:null,createdAt:Date.now()});
    await setDoc(doc(db,'usernames',usernameLower),{uid:cred.user.uid});
  }catch(err){
    $('registerErr').textContent = err.code==='auth/email-already-in-use' ? 'This email is already registered.' : err.code==='auth/invalid-email' ? 'Enter a valid email.' : (err.message||'Registration failed.');
  }
});
[$('loginUsername'),$('loginPassword')].forEach(el=>el.addEventListener('keydown',e=>e.key==='Enter'&&$('loginBtn').click()));
[$('regUsername'),$('regEmail'),$('regPassword')].forEach(el=>el.addEventListener('keydown',e=>e.key==='Enter'&&$('registerBtn').click()));

$('logoutBtn').addEventListener('click',async ()=>{ stopPresence(); await goOffline(); unwatchPresence(); signOut(auth); });

onAuthStateChanged(auth, async (fbUser)=>{
  teardownAllSubscriptions();
  if(!fbUser){
    document.body.classList.remove('lobby','lobby-open'); setSidebarCollapsed(sbCollapsedPref());
    currentUser=null; tasks=[]; myGroups=[];
    $('app').style.display='none'; $('fab').style.display='none';
    $('authScreen').style.display='flex';
    $('loginPassword').value=''; $('loginErr').textContent='';
    return;
  }
  currentUser = await getUserDoc(fbUser.uid);
  enterLobby();
  $('authScreen').style.display='none';
  $('app').style.display='block';
  $('fab').style.display='flex';
  startPresence();
  setTimeout(()=>maybeMigrateEmail(fbUser),4000);
  subscribePersonalTasks(fbUser.uid);
  subscribeGroups(fbUser.uid);
  initNotifications();
  updateSidebarUser();
  showPage('overview');
});

// ══════════════════════════════════
//  NAVIGATION
// ══════════════════════════════════
function showPage(page, groupId){
  currentPage=page;
  if(page!=='groupDetail'){ unsubscribeGroupChat(); unwatchPresence(); }
  closeChatPanel();
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  $('groupDetail').classList.remove('active'); $('groupDetail').style.display='none';
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
  document.querySelectorAll('.group-nav-item').forEach(n=>n.classList.remove('active'));
  $('fab').style.display='flex';

  if(page==='overview'){
    $('pageOverview').classList.add('active');
    $('navOverview').classList.add('active');
    $('topbarTitle').textContent='Overview';
    ovEnter=true;
    renderOverview();
    playOverviewIntro();
  } else if(page==='myTasks'){
    $('pageMyTasks').classList.add('active');
    $('navMyTasks').classList.add('active');
    $('topbarTitle').textContent='My Tasks';
    renderAll();
    playStatsIntro();
  } else if(page==='calendar'){
    $('pageCalendar').classList.add('active');
    $('navCalendar').classList.add('active');
    $('topbarTitle').textContent='Calendar';
    renderCalendarPage();
    playPageIntro('pageCalendar');
  } else if(page==='focus'){
    $('pageFocus').classList.add('active');
    $('navFocus').classList.add('active');
    $('topbarTitle').textContent='Focus';
    $('fab').style.display='none';
    fcRender();
    playPageIntro('pageFocus');
  } else if(page==='stats'){
    $('pageStats').classList.add('active');
    $('navStats').classList.add('active');
    $('topbarTitle').textContent='Statistics';
    $('fab').style.display='none';
    ['stStreak','stWeek','stRate','stFocus'].forEach(id=>{ $(id).dataset.val='0'; $(id).textContent='0'; });
    renderStatsPage();
    playPageIntro('pageStats');
  } else if(page==='groups'){
    $('pageGroups').classList.add('active');
    $('navGroups').classList.add('active');
    $('topbarTitle').textContent='Groups';
    $('fab').style.display='none';
    renderGroupsPage();
  } else if(page==='groupDetail' && groupId){
    currentGroup=myGroups.find(g=>g.id===groupId);
    if(!currentGroup) return showPage('groups');
    $('fab').style.display='none';
    $('groupDetail').style.display='flex';
    $('groupDetail').classList.add('active');
    document.querySelectorAll('.group-nav-item[data-gid="'+groupId+'"]').forEach(n=>n.classList.add('active'));
    $('topbarTitle').textContent=currentGroup.name;
    subscribeGroupChat(groupId);
    renderGroupDetail();
  }
  closeSidebar();
}

$('navOverview').addEventListener('click',()=>showPage('overview'));
$('navMyTasks').addEventListener('click',()=>showPage('myTasks'));
$('navGroups').addEventListener('click',()=>showPage('groups'));
$('navCalendar').addEventListener('click',()=>showPage('calendar'));
$('navFocus').addEventListener('click',()=>showPage('focus'));
$('navStats').addEventListener('click',()=>showPage('stats'));
$('backToGroups').addEventListener('click',()=>showPage('groups'));

// ══════════════════════════════════
//  SIDEBAR (MOBILE)
// ══════════════════════════════════
function openSidebar(){ $('sidebar').classList.add('open'); $('sidebarBackdrop').classList.add('open'); }
function closeSidebar(){ $('sidebar').classList.remove('open'); $('sidebarBackdrop').classList.remove('open'); }
$('mobileMenuBtn').addEventListener('click', openSidebar);
// ── Show / hide password (eye button on every password field) ──
(function(){
  const EYE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const OFF='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 19c-7 0-11-7-11-7a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 7 11 7a18.5 18.5 0 0 1-2.16 3.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
  document.querySelectorAll('input[type="password"]').forEach(inp=>{
    const wrap=document.createElement('div'); wrap.className='pw-wrap';
    inp.parentNode.insertBefore(wrap,inp); wrap.appendChild(inp);
    const btn=document.createElement('button');
    btn.type='button'; btn.className='pw-eye'; btn.tabIndex=-1;
    btn.innerHTML=EYE; btn.title='Show password'; btn.setAttribute('aria-label','Show password');
    btn.addEventListener('mousedown',e=>e.preventDefault());
    btn.addEventListener('click',()=>{
      const show=inp.type==='password';
      inp.type=show?'text':'password';
      btn.innerHTML=show?OFF:EYE;
      const label=show?'Hide password':'Show password';
      btn.title=label; btn.setAttribute('aria-label',label);
      btn.classList.toggle('on',show);
    });
    wrap.appendChild(btn);
  });
})();

// Sidebar: collapsible rail + "lobby" (centered rail shown right after login)
const sbCollapsedPref = ()=>{ try{ return localStorage.getItem('lr-sidebar')==='collapsed'; }catch(e){ return false; } };
function setSidebarCollapsed(col){
  $('sidebar').classList.toggle('collapsed',col);
  $('sbToggle').title=$('sbToggle').ariaLabel=col?'Expand menu':'Collapse menu';
}
setSidebarCollapsed(sbCollapsedPref());
$('sbToggle').addEventListener('click',()=>{
  const col=!$('sidebar').classList.contains('collapsed');
  try{ localStorage.setItem('lr-sidebar',col?'collapsed':'expanded'); }catch(e){}
  setSidebarCollapsed(col);
});
const lobbyOK = ()=>true;   // desktop and phone
function enterLobby(){
  if(!lobbyOK()) return;
  document.body.classList.add('lobby');
  setSidebarCollapsed(true);
}
function exitLobby(){
  if(!document.body.classList.contains('lobby')) return;
  clearTimeout(lobbyTimer);
  const doExit=()=>{ setSidebarCollapsed(false); document.body.classList.remove('lobby','lobby-open'); };
  if(window.matchMedia('(max-width:768px)').matches){   // phone: the rail fades out, then the page shows (menu becomes the slide-in drawer)
    const sb=$('sidebar'); sb.classList.add('sb-leaving');
    setTimeout(()=>{ doExit(); closeSidebar(); requestAnimationFrame(()=>requestAnimationFrame(()=>sb.classList.remove('sb-leaving'))); },180);
  } else doExit();
}
let lobbyTimer=null;
const lobbyOn = ()=>document.body.classList.contains('lobby');
function lobbyOpen(open){
  document.body.classList.toggle('lobby-open',open);
  setSidebarCollapsed(!open);
}
document.querySelector('.sidebar-brand').addEventListener('click',()=>{   // logo -> back to the centered rail
  if(lobbyOn()||!lobbyOK()) return;
  closeSidebar();
  document.body.classList.remove('lobby-open');
  enterLobby();
});
$('sidebar').addEventListener('mouseenter',()=>{
  if(!lobbyOn()) return;
  clearTimeout(lobbyTimer); lobbyTimer=setTimeout(()=>lobbyOpen(true),120);   // hover opens the menu, in place
});
$('sidebar').addEventListener('mouseleave',()=>{
  if(!lobbyOn()) return;
  clearTimeout(lobbyTimer); lobbyTimer=setTimeout(()=>lobbyOpen(false),250);
});
$('sidebar').addEventListener('click',e=>{
  if(!lobbyOn()) return;
  if(!document.body.classList.contains('lobby-open')){ lobbyOpen(true); e.stopPropagation(); e.preventDefault(); return; }  // touch: first tap opens
  if(e.target.closest('.lang-sw,#themeBtn,#logoutBtn,#groupsFold')) return;   // language, theme and sign-out work right in the centered menu
  if(e.target.closest('.nav-item,.group-nav-item,#userCard')) exitLobby();   // choosing something goes to the page
  else { e.stopPropagation(); e.preventDefault(); }
},true);

$('sidebarBackdrop').addEventListener('click', closeSidebar);
document.addEventListener('click',e=>{   // tap/click outside the open lobby menu folds it back to the rail
  if(lobbyOn()&&document.body.classList.contains('lobby-open')&&!e.target.closest('#sidebar')) lobbyOpen(false);
});

function openChatPanel(){ $('groupChatPanel').classList.add('open'); $('chatBackdrop').classList.add('open'); }
function closeChatPanel(){ $('groupChatPanel').classList.remove('open'); $('chatBackdrop').classList.remove('open'); }
$('toggleChatBtn').addEventListener('click', ()=>{
  $('groupChatPanel').classList.contains('open') ? closeChatPanel() : openChatPanel();
});
$('chatBackdrop').addEventListener('click', closeChatPanel);

// ══════════════════════════════════
//  TASKS — MY TASKS
// ══════════════════════════════════
function getAssignedGroupTasks(){
  if(!currentUser) return [];
  return getMyGroups().flatMap(g=>{
    return getGroupTasks(g.id)
      .filter(t=> t.assignedTo===currentUser.id || t.assignedTo==='all')
      .map(t=>({...t, _fromGroup:g.name, _groupId:g.id}));
  });
}

function getAllMyTasks(){
  const personal=tasks;
  const assigned=getAssignedGroupTasks();
  const ids=new Set(personal.map(t=>t.id));
  return [...personal, ...assigned.filter(t=>!ids.has(t.id))];
}

function getFiltered(){
  const q=searchQ.toLowerCase();
  return getAllMyTasks().filter(t=>{
    if(q && !t.title.toLowerCase().includes(q) && !(t.description||'').toLowerCase().includes(q)) return false;
    if(filterCat!=='all' && t.category!==filterCat) return false;
    if(filterPrio!=='all' && t.priority!==filterPrio) return false;
    if(filterStatus==='pending' && (t.completed||isOverdue(t))) return false;
    if(filterStatus==='completed' && !t.completed) return false;
    if(filterStatus==='overdue' && !isOverdue(t)) return false;
    return true;
  }).sort((a,b)=>{
    if(a.completed!==b.completed) return a.completed?1:-1;
    if(sortMode==='priority') return pRank[a.priority]-pRank[b.priority]||(a.due||'9')<(b.due||'9')?-1:1;
    const ad=a.due||'9999', bd=b.due||'9999';
    return ad<bd?-1:ad>bd?1:pRank[a.priority]-pRank[b.priority];
  });
}

function animNum(el, to, suffix='', duration=1200, delay=0){
  const from=parseFloat(el.dataset.val||'0')||0;
  el.dataset.val=to;
  const tok=el._tok=(el._tok||0)+1;          // a newer call cancels the running one
  if(document.body.classList.contains('intro')||from===to){ el.textContent=to+suffix; return; }
  const ease=x=>1-Math.pow(1-x,4);
  const begin=performance.now()+delay;
  const tick=now=>{
    if(el._tok!==tok) return;
    const p=Math.max(0,Math.min((now-begin)/duration,1));
    el.textContent=Math.round(from+(to-from)*ease(p))+suffix;
    if(p<1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function renderStats(intro){
  const all=getAllMyTasks();
  const total=all.length, done=all.filter(t=>t.completed).length;
  const overdue=all.filter(isOverdue).length, pending=total-done;
  const prog=total?Math.round(done/total*100):0;
  const d=i=>intro?260+i*80:0;
  animNum($('sTotal'),total,'',1000,d(0)); animNum($('sDone'),done,'',1000,d(1));
  animNum($('sPending'),pending,'',1000,d(2)); animNum($('sOverdue'),overdue,'',1000,d(3));
  animNum($('sProgress'),prog,'%',1000,d(4));
  [['bDone',total?done/total*100:0,1],['bPending',total?pending/total*100:0,2],['bOverdue',total?overdue/total*100:0,3],['bProgress',prog,4]].forEach(([id,w,i])=>{
    const b=$(id); b.style.transitionDelay=intro?(d(i)+'ms'):''; b.style.width=w+'%';
  });
  const badge=$('myTasksBadge');
  if(pending>0){badge.textContent=pending;badge.style.display='';}else badge.style.display='none';
}
// Replays the number count-up, pop-in and bar growth (when My Tasks is opened / after the intro)
function playStatsIntro(){
  if(document.body.classList.contains('intro')) return;
  const nums=['sTotal','sDone','sPending','sOverdue','sProgress'].map($);
  const bars=['bDone','bPending','bOverdue','bProgress'].map($);
  nums.forEach((el,i)=>{ el.dataset.val='0'; el.textContent=i===4?'0%':'0'; el.classList.remove('pop'); el.style.setProperty('--d',(260+i*80)+'ms'); });
  bars.forEach(b=>{ b.style.transition='none'; b.style.transitionDelay=''; b.style.width='0%'; });
  void document.body.offsetWidth;
  bars.forEach(b=>{ b.style.transition=''; });
  nums.forEach(el=>el.classList.add('pop'));
  renderStats(true);
}
new MutationObserver(()=>{ if(!document.body.classList.contains('intro')&&currentPage==='myTasks') playStatsIntro(); })
  .observe(document.body,{attributes:true,attributeFilter:['class']});

function renderCategories(){
  const cats=[...new Set(tasks.map(t=>t.category).filter(Boolean))].sort();
  const panel=$('csCatPanel');
  const cur=filterCat;
  panel.innerHTML=[{val:'all',label:'All categories'},...cats.map(c=>({val:c,label:c}))].map(o=>
    `<div class="cs-option${o.val===cur?' sel':''}" data-val="${esc(o.val)}">${esc(o.label)}</div>`).join('');
  panel.querySelectorAll('.cs-option').forEach(o=>o.addEventListener('click',()=>{
    filterCat=o.dataset.val;
    $('csCatTrigger').childNodes[0].textContent=(filterCat==='all'?'All categories':filterCat)+' ';
    panel.querySelectorAll('.cs-option').forEach(x=>x.classList.toggle('sel',x.dataset.val===filterCat));
    closeAllCS(); renderTaskList();
  }));
  const dl=$('catList');
  dl.innerHTML=cats.map(c=>`<option value="${esc(c)}">`).join('');
}

function renderTaskList(){
  const list=getFiltered();
  const container=$('taskList');
  container.className='task-list'+(viewMode==='grid'?' grid-mode':'');
  if(!list.length){
    container.innerHTML=`<div class="empty"><div class="icon">${svgIcon(ICONS.fileText,32)}</div><div style="font-family:Unbounded,sans-serif;font-size:15px;font-weight:600;margin-bottom:4px">No tasks found</div><div>Try adjusting filters or add a new task.</div></div>`;
    return;
  }
  container.innerHTML=list.map((t,i)=>`
  <div class="task-card${t.completed?' completed':''}${isOverdue(t)?' overdue':''}" data-id="${t.id}" style="transition-delay:${Math.min(i*40,400)}ms">
    <button class="chk${t.completed?' done':''}" data-action="toggle"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></button>
    <div class="task-body">
      <div class="task-title">${esc(t.title)}</div>
      ${t.description?`<div class="task-desc-preview">${sanitize(t.description)}</div>`:''}
      <div class="task-meta">
        <span class="chip p${t.priority[0]}">${t.priority}</span>
        ${t.category?`<span class="chip cat">${esc(t.category)}</span>`:''}
        <span class="chip due${isOverdue(t)?' od':''}">${formatDate(t.due)}</span>
        ${t._fromGroup?`<span class="chip" style="background:var(--teal-dim);color:#A8F0E5;border-color:var(--teal-dim);display:inline-flex;align-items:center;gap:3px;">${svgIcon(ICONS.users,11)} ${esc(t._fromGroup)}</span>`:''}
      </div>
    </div>
    <div class="task-actions-wrap">
      <button class="more-btn" data-action="more"><svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg></button>
      <div class="more-menu">
        <button class="more-item" data-action="edit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z"/></svg> Edit</button>
        <button class="more-item del" data-action="delete"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg> Delete</button>
      </div>
    </div>
  </div>`).join('');
  requestAnimationFrame(()=>requestAnimationFrame(()=>container.querySelectorAll('.task-card').forEach(c=>c.classList.add('in'))));
}

function renderAll(){
  renderStats();
  renderCategories();
  $('taskList').style.display = viewMode==='calendar' ? 'none' : '';
  $('calView').style.display = viewMode==='calendar' ? 'block' : 'none';
  if(viewMode==='calendar') renderCalView();
  else renderTaskList();
  renderNotifPanel();
  if(currentPage==='overview') renderOverview();
  else if(currentPage==='calendar') renderCalendarPage();
  else if(currentPage==='stats') renderStatsPage();
  else if(currentPage==='focus') fcRender();
}

let ovEnter=false;
function playOverviewIntro(){
  const pg=$('pageOverview');
  pg.classList.remove('anim'); void pg.offsetWidth;
  pg.querySelectorAll('.ov-hero,.ov-ringcard,.ov-card').forEach((el,i)=>el.style.setProperty('--i',i));
  pg.classList.add('anim');
}
function renderOverview(){
  if(!currentUser) return;
  const all=getAllMyTasks();
  const total=all.length, done=all.filter(t=>t.completed).length;
  const overdue=all.filter(isOverdue), pending=total-done;
  const prog=total?Math.round(done/total*100):0;
  const td=today();
  const h=new Date().getHours();
  const hello=h<12?'Good morning':h<18?'Good afternoon':'Good evening';
  $('ovDateLine').textContent=new Date().toLocaleDateString(LOC(),{weekday:'long',month:'long',day:'numeric'});
  $('ovGreeting').textContent=`${hello}, ${currentUser.displayName||currentUser.username}`;
  const dueToday=all.filter(t=>!t.completed&&t.due===td).length;
  $('ovSub').textContent=pending
    ? `You have ${pending} pending task${pending!==1?'s':''}${dueToday?`, ${dueToday} due today`:''}${overdue.length?` and ${overdue.length} overdue`:''}.`
    : (total?'All caught up — nothing pending.':'No tasks yet. Create your first one from My Tasks.');

  // progress ring
  const C=2*Math.PI*52, arc=$('ovRingArc');
  arc.style.strokeDasharray=C; arc.style.strokeDashoffset=C*(1-prog/100);
  if(ovEnter) animNum($('ovRingPct'),prog,'%',1300); else $('ovRingPct').textContent=prog+'%';
  const legendAnim=ovEnter; ovEnter=false;
  $('ovLegend').innerHTML=
    `<div><i style="background:var(--teal)"></i><span>Completed</span><b>${done}</b></div>`+
    `<div><i style="background:var(--amber)"></i><span>Pending</span><b>${pending}</b></div>`+
    `<div><i style="background:#EF4444"></i><span>Overdue</span><b>${overdue.length}</b></div>`;
  if(legendAnim) $('ovLegend').querySelectorAll('b').forEach(b=>animNum(b,+b.textContent,'',1100));

  // next 7 days bars
  const days=[...Array(7)].map((_,i)=>{ const d=new Date(Date.now()+i*864e5); return {iso:d.toISOString().slice(0,10),label:d.toLocaleDateString(LOC(),{weekday:'short'}),n:0}; });
  all.forEach(t=>{ if(t.completed||!t.due) return; const d=days.find(x=>x.iso===t.due); if(d) d.n++; });
  const mx=Math.max(1,...days.map(d=>d.n));
  $('ovWeek').innerHTML=days.map((d,i)=>`<div class="ov-day${i===0?' today':''}"><span class="n">${d.n||''}</span><div class="bar"><i style="height:${d.n?Math.max(10,d.n/mx*100):4}%"></i></div><span class="l">${i===0?'Today':d.label}</span></div>`).join('');

  // priority
  const pend=all.filter(t=>!t.completed);
  const pr=[['High','#FF6B4A','high'],['Medium','#F5B942','medium'],['Low','#2DD4BF','low']].map(([l,c,k])=>({l,c,n:pend.filter(t=>t.priority===k).length}));
  const pmx=Math.max(1,...pr.map(x=>x.n));
  $('ovPrio').innerHTML=pend.length?pr.map(x=>`<div class="ov-hbar"><span>${x.l}</span><div class="trk"><i style="width:${x.n/pmx*100}%;background:${x.c}"></i></div><b>${x.n}</b></div>`).join(''):'<div class="ov-empty">Nothing pending.</div>';

  // categories
  const cm=new Map(); all.forEach(t=>{ if(t.category) cm.set(t.category,(cm.get(t.category)||0)+1); });
  const cats=[...cm.entries()].sort((a,b)=>b[1]-a[1]).slice(0,4); const cmx=Math.max(1,...cats.map(c=>c[1]));
  $('ovCats').innerHTML=cats.length?cats.map(([n,v])=>`<div class="ov-hbar"><span>${esc(n)}</span><div class="trk"><i style="width:${v/cmx*100}%;background:var(--violet)"></i></div><b>${v}</b></div>`).join(''):'<div class="ov-empty">No categories yet.</div>';

  const row=t=>`<div class="ov-row" data-goto="${t._groupId?'group:'+t._groupId:'myTasks'}">
      <span class="ov-dot p${t.priority?t.priority[0]:'m'}"></span>
      <span class="ov-title">${esc(t.title)}</span>
      <span class="ov-date${isOverdue(t)?' od':''}">${formatDate(t.due)}</span></div>`;
  const byDue=(a,b)=>(a.due||'9').localeCompare(b.due||'9')||(pRank[a.priority]??1)-(pRank[b.priority]??1);
  const attn=all.filter(t=>!t.completed&&t.due&&t.due<=td).sort(byDue).slice(0,6);
  $('ovAttention').innerHTML=attn.length?attn.map(row).join(''):'<div class="ov-empty">Nothing overdue or due today.</div>';
  const end=days[6].iso;
  const up=all.filter(t=>!t.completed&&t.due&&t.due>td&&t.due<=end).sort(byDue).slice(0,6);
  $('ovUpcoming').innerHTML=up.length?up.map(row).join(''):'<div class="ov-empty">No tasks due in the next 7 days.</div>';
  $('ovGroups').innerHTML=myGroups.length?`<div class="ov-groups">`+myGroups.map(g=>{
    const gt=getGroupTasks(g.id), gd=gt.filter(t=>t.completed).length, gp=gt.length?Math.round(gd/gt.length*100):0;
    return `<div class="ov-group" data-goto="group:${g.id}"><b>${esc(g.name)}</b><span>${gt.length} task${gt.length!==1?'s':''} · ${gd} done · ${(g.members||[]).length} member${(g.members||[]).length!==1?'s':''}</span><div class="ov-bar"><i style="width:${gp}%"></i></div></div>`;
  }).join('')+`</div>`:'<div class="ov-empty">You are not in any group yet.</div>';
}

// quick add
let quickToday=false;
$('ovQuickToday').addEventListener('click',()=>{
  quickToday=!quickToday; const b=$('ovQuickToday');
  b.classList.toggle('on',quickToday); b.setAttribute('aria-pressed',quickToday);
  b.classList.remove('pop'); void b.offsetWidth; if(quickToday) b.classList.add('pop');
});
$('ovQuick').addEventListener('submit',async e=>{
  e.preventDefault();
  const title=$('ovQuickInput').value.trim(); if(!title||!currentUser) return;
  $('ovQuickInput').value='';
  await addDoc(collection(db,'users',currentUser.id,'tasks'),{completed:false,createdAt:Date.now(),title,description:'',category:'',priority:'medium',due:quickToday?today():'',assignedTo:null});
  $('ovQuickInput').focus();
});
$('pageOverview').addEventListener('click',e=>{
  const el=e.target.closest('[data-goto]'); if(!el) return;
  const g=el.dataset.goto;
  if(g.startsWith('group:')) showPage('groupDetail',g.slice(6)); else showPage(g);
});

// Task list interactions
$('taskList').addEventListener('click', async e=>{
  const btn=e.target.closest('[data-action]'); if(!btn) return;
  const card=e.target.closest('.task-card');
  const id=card?.dataset.id;
  const task=getAllMyTasks().find(t=>t.id===id);
  const action=btn.dataset.action;

  if(action==='toggle'&&task){
    await setTaskDone(task,!task.completed);
  }
  else if(action==='more'){
    const wrap=btn.closest('.task-actions-wrap');
    const isOpen=wrap.classList.contains('open');
    document.querySelectorAll('.task-actions-wrap.open').forEach(w=>{w.classList.remove('open');card?.classList.remove('menu-open');});
    if(!isOpen){wrap.classList.add('open');card.classList.add('menu-open');}
  }
  else if(action==='edit'&&task){ openTaskModal(task, task._groupId||null); }
  else if(action==='delete'&&task){
    card.classList.add('removing');
    card.style.transitionDelay='0ms';
    setTimeout(()=>{
      if(task._groupId) deleteDoc(doc(db,'groups',task._groupId,'tasks',id));
      else deleteDoc(doc(db,'users',currentUser.id,'tasks',id));
    },200);
  }
});
document.addEventListener('click', e=>{
  if(!e.target.closest('.task-actions-wrap')){
    document.querySelectorAll('.task-actions-wrap.open').forEach(w=>{
      w.classList.remove('open');
      w.closest('.task-card')?.classList.remove('menu-open');
    });
  }
});

// Filters / search / sort
$('searchInput').addEventListener('input',e=>{ searchQ=e.target.value; renderTaskList(); });
['sortDate','sortPrio'].forEach(id=>{
  $(id).addEventListener('click',()=>{
    sortMode=id==='sortDate'?'date':'priority';
    $('sortDate').classList.toggle('active',sortMode==='date');
    $('sortPrio').classList.toggle('active',sortMode==='priority');
    renderTaskList();
  });
});
let calendarViewMonth = new Date();

['viewList','viewGrid','viewCalendar'].forEach(id=>{
  $(id)&&$(id).addEventListener('click',()=>{
    viewMode=id==='viewList'?'list':id==='viewGrid'?'grid':'calendar';
    $('viewList').classList.toggle('active',viewMode==='list');
    $('viewGrid').classList.toggle('active',viewMode==='grid');
    $('viewCalendar').classList.toggle('active',viewMode==='calendar');
    $('taskList').style.display=viewMode==='calendar'?'none':'';
    $('calView').style.display=viewMode==='calendar'?'block':'none';
    if(viewMode==='calendar') renderCalView();
    else renderTaskList();
  });
});

function renderCalView(){
  const y=calendarViewMonth.getFullYear(), m=calendarViewMonth.getMonth();
  $('calViewTitle').textContent=MONTHS[m]+' '+y;
  $('calViewWeekdays').innerHTML=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>`<div style="text-align:center;font-size:11px;font-family:'Unbounded',sans-serif;font-weight:700;color:var(--text-faint);text-transform:uppercase">${d}</div>`).join('');
  let off=new Date(y,m,1).getDay()-1; if(off<0)off=6;
  const dim=new Date(y,m+1,0).getDate();
  const prev=new Date(y,m,0).getDate();
  const td=today();
  const taskMap={};
  getAllMyTasks().forEach(t=>{ if(t.due){ if(!taskMap[t.due])taskMap[t.due]=[]; taskMap[t.due].push(t); } });
  let cells=[];
  for(let i=off;i>0;i--) cells.push({d:prev-i+1,muted:true});
  for(let d=1;d<=dim;d++) cells.push({d,iso:toISO(y,m,d)});
  while(cells.length%7) cells.push({d:cells.length-off-dim+1,muted:true});
  const grid=$('calViewGrid');
  grid.innerHTML=cells.map(c=>{
    const dayTasks=(!c.muted&&c.iso&&taskMap[c.iso])||[];
    const isToday=c.iso===td;
    const vis=dayTasks.slice(0,3), extra=dayTasks.length-vis.length;
    return `<div class="cv-cell${c.muted?' cv-muted':''}${isToday?' cv-today':''}${dayTasks.length?' has-tasks':''}">
      <div class="cv-day-num">${c.d}</div>
      ${vis.map(t=>`<div class="cv-task-chip p${t.priority[0]}${t.completed?' done':''}" data-id="${t.id}" title="${esc(t.title)}">${esc(t.title)}</div>`).join('')}
      ${extra>0?`<div class="cv-more">+${extra} more</div>`:''}
    </div>`;
  }).join('');
  grid.querySelectorAll('.cv-task-chip[data-id]').forEach(el=>{
    el.addEventListener('click',e=>{ e.stopPropagation(); const t=getAllMyTasks().find(x=>x.id===el.dataset.id); if(t) openTaskModal(t, t._groupId||null); });
  });
}

$('calViewPrev').addEventListener('click',()=>{ calendarViewMonth.setMonth(calendarViewMonth.getMonth()-1); renderCalView(); });
$('calViewNext').addEventListener('click',()=>{ calendarViewMonth.setMonth(calendarViewMonth.getMonth()+1); renderCalView(); });

// Custom selects (priority & status)
[['csCategory','csCatTrigger','csCatPanel','filterCat'],['csPriority','csPrioTrigger','csPrioPanel','filterPrio'],['csStatus','csStatusTrigger','csStatusPanel','filterStatus']].forEach(([wrapId,trigId,panId,varName])=>{
  const wrap=$(wrapId), trig=$(trigId), panel=$(panId);
  trig.addEventListener('click', e=>{ e.stopPropagation(); closeAllCS(wrap); wrap.classList.toggle('open'); });
  panel.addEventListener('click', e=>{
    const opt=e.target.closest('.cs-option'); if(!opt) return;
    const val=opt.dataset.val;
    if(varName==='filterPrio') filterPrio=val;
    else if(varName==='filterStatus') filterStatus=val;
    else if(varName==='filterCat') filterCat=val;
    trig.childNodes[0].textContent=opt.textContent+' ';
    panel.querySelectorAll('.cs-option').forEach(o=>o.classList.toggle('sel',o.dataset.val===val));
    closeAllCS(); renderTaskList();
  });
});
function closeAllCS(except){
  document.querySelectorAll('.cs-wrap.open').forEach(w=>{ if(w!==except) w.classList.remove('open'); });
}
document.addEventListener('click', e=>{ if(!e.target.closest('.cs-wrap')) closeAllCS(); });

// Modal priority custom dropdown
const fPrioWrap=$('fPrioWrap'), fPrioTrig=$('fPrioTrigger'), fPrioPanel=$('fPrioPanel');
fPrioTrig.addEventListener('click', e=>{ e.stopPropagation(); closeAllCS(fPrioWrap); fPrioWrap.classList.toggle('open'); });
fPrioPanel.querySelectorAll('.cs-option').forEach(opt=>{
  opt.addEventListener('click',()=>{
    const val=opt.dataset.val;
    $('fPriority').value=val;
    $('fPrioLabel').textContent=opt.textContent;
    fPrioPanel.querySelectorAll('.cs-option').forEach(o=>o.classList.toggle('sel',o.dataset.val===val));
    fPrioWrap.classList.remove('open');
  });
});

// ══════════════════════════════════
//  TASK MODAL
// ══════════════════════════════════
let editingTaskId=null, editingGroupId=null;
async function openTaskModal(task, groupId){
  editingTaskId=task?task.id:null;
  editingGroupId=groupId||null;
  $('taskModalTitle').textContent=task?'Edit task':'New task';
  $('taskSave').textContent=task?'Save changes':'Save task';
  $('fTitle').value=task?task.title:'';
  $('fDesc').innerHTML=task?(task.description||''):'';
  $('fCategory').value=task?task.category||'':'';
  $('fPriority').value=task?task.priority:'medium';
  const prioVal=task?task.priority:'medium';
  $('fPriority').value=prioVal;
  $('fPrioLabel').textContent=prioVal.charAt(0).toUpperCase()+prioVal.slice(1);
  $('fPrioPanel').querySelectorAll('.cs-option').forEach(o=>o.classList.toggle('sel',o.dataset.val===prioVal));
  $('fDue').value=task?task.due||'':'';
  // Sync custom date picker label
  if(typeof setDueDate==='function') setDueDate(task?task.due||'':''); else { $('fDue').value=task?task.due||'':''; }

  if(groupId){
    $('fAssignField').style.display='';
    const group=myGroups.find(g=>g.id===groupId);
    const memberDocs=await Promise.all((group?.members||[]).map(getUserDoc));
    const members=[{id:'',label:'Unassigned',initials:'—',color:''},{id:'all',label:'All Members',initials:'★',color:'linear-gradient(135deg,var(--teal),var(--violet))'},...memberDocs.map(u=>
      ({id:u.id,label:u.username,initials:u.username[0].toUpperCase(),color:'linear-gradient(135deg,var(--coral),var(--amber))'})
    )];

    // Set hidden input value
    $('fAssign').value=task?.assignedTo||'';

    // Build custom dropdown
    const panel=$('fAssignPanel');
    function buildAssignPanel(){
      const cur=$('fAssign').value;
      panel.innerHTML=members.map(m=>`
        <div class="cs-option${m.id===cur?' sel':''}" data-val="${esc(m.id)}" style="gap:10px;">
          <div style="width:26px;height:26px;border-radius:50%;background:${m.color||'var(--border)'};display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;font-family:'Unbounded',sans-serif;color:${m.color?'#1A1410':'var(--text-dim)'};flex-shrink:0;">${m.initials}</div>
          <span>${esc(m.label)}</span>
        </div>`).join('');
      panel.querySelectorAll('.cs-option').forEach(opt=>{
        opt.addEventListener('click',()=>{
          const val=opt.dataset.val;
          $('fAssign').value=val;
          const mem=members.find(m=>m.id===val);
          $('fAssignText').textContent=mem?mem.label:'Unassigned';
          panel.querySelectorAll('.cs-option').forEach(o=>o.classList.toggle('sel',o.dataset.val===val));
          $('fAssignWrap').classList.remove('open');
        });
      });
    }
    buildAssignPanel();
    // Set trigger label
    const curMem=members.find(m=>m.id===(task?.assignedTo||''));
    $('fAssignText').textContent=curMem?curMem.label:'Unassigned';

    // Trigger click
    $('fAssignTrigger').onclick=e=>{ e.stopPropagation(); closeAllCS($('fAssignWrap')); $('fAssignWrap').classList.toggle('open'); };
  } else { $('fAssignField').style.display='none'; }

  $('taskOverlay').classList.add('open');
  setTimeout(()=>$('fTitle').focus(),50);
}
function closeTaskModal(){ $('taskOverlay').classList.remove('open'); editingTaskId=null; editingGroupId=null; if(typeof closeCalPicker==='function') closeCalPicker(); }

$('taskCancel').addEventListener('click', closeTaskModal);
$('taskOverlay').addEventListener('click', e=>{ if(e.target===$('taskOverlay')) closeTaskModal(); });
document.addEventListener('keydown', e=>{ if(e.key==='Escape') { closeTaskModal(); closeGroupModal(); closeInviteModal(); } });

$('taskSave').addEventListener('click',async ()=>{
  const title=$('fTitle').value.trim();
  if(!title){
    const f=$('fTitle'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake','invalid'); f.focus();
    return;
  }
  const data={ title, description:$('fDesc').innerHTML.trim(), category:$('fCategory').value.trim(), priority:$('fPriority').value, due:$('fDue').value, assignedTo:$('fAssign').value||null };
  const btn=$('taskSave'); if(btn.disabled) return;
  btn.disabled=true;
  try{
    if(editingGroupId){
      if(editingTaskId) await updateDoc(doc(db,'groups',editingGroupId,'tasks',editingTaskId), data);
      else await addDoc(collection(db,'groups',editingGroupId,'tasks'), {completed:false,createdAt:Date.now(),...data});
    } else {
      if(editingTaskId) await updateDoc(doc(db,'users',currentUser.id,'tasks',editingTaskId), data);
      else await addDoc(collection(db,'users',currentUser.id,'tasks'), {completed:false,createdAt:Date.now(),...data});
    }
    closeTaskModal();
  }catch(err){
    console.error('Save task failed',err);
    showToast('overdue',ICONS.alertTriangle,t('Error'),err&&err.code==='permission-denied'?t("You don't have permission to save this task"):t('Could not save the task. Try again.'));
  }
  btn.disabled=false;
});
$('fTitle').addEventListener('input',()=>$('fTitle').classList.remove('invalid','shake'));

// Rich editor
document.querySelector('.rich-toolbar').addEventListener('mousedown', e=>{
  const btn=e.target.closest('.rich-btn[data-cmd]'); if(!btn) return;
  e.preventDefault(); document.execCommand(btn.dataset.cmd,false,null);
  document.querySelectorAll('.rich-btn[data-cmd]').forEach(b=>{
    b.classList.toggle('active',document.queryCommandState(b.dataset.cmd));
  });
});

$('addTaskBtn')&&$('addTaskBtn').addEventListener('click',()=>openTaskModal(null));
$('fab').addEventListener('click',()=>{ currentPage==='calendar'?pcAddTask():(currentPage==='myTasks'||currentPage==='overview')?openTaskModal(null):currentPage==='groupDetail'?openTaskModal(null,currentGroup?.id):null; });

// ══════════════════════════════════
//  GROUPS
// ══════════════════════════════════
const GROUP_COLORS=['#FF6B4A','#2DD4BF','#F5B942','#9B8CFF','#F472B6','#34D399'];

function renderGroupsSidebar(){
  const myGroups=getMyGroups();
  const list=$('groupsNavList');
  const empty=$('groupsNavEmpty');
  empty.style.display=myGroups.length?'none':'';
  const fcnt=$('groupsFoldCount'); if(fcnt) fcnt.textContent=myGroups.length||'';
  list.innerHTML=myGroups.map(g=>`
    <button class="group-nav-item${currentGroup&&currentGroup.id===g.id?' active':''}" data-gid="${g.id}">
      <span style="display:inline-flex;">${groupIconSvg(g.emoji||'👥',14)}</span>
      <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(g.name)}</span>
    </button>`).join('');
  list.querySelectorAll('.group-nav-item').forEach(btn=>{
    btn.addEventListener('click',()=>showPage('groupDetail',btn.dataset.gid));
  });
}

function renderGroupsPage(){
  const myGroups=getMyGroups();
  const grid=$('groupsGrid');
  const cards=myGroups.map((g,i)=>{
    const groupTasks=getGroupTasks(g.id).length;
    const members=g.members?.length||0;
    const isOwner=g.ownerId===currentUser.id;
    return `<div class="group-card" data-gid="${g.id}" style="position:relative;">
      ${isOwner?`<button class="group-delete-btn" data-gid="${g.id}" title="Delete group" style="position:absolute;top:12px;right:12px;width:28px;height:28px;border-radius:8px;border:1px solid var(--border);background:transparent;color:var(--text-faint);cursor:pointer;display:flex;align-items:center;justify-content:center;transition:border-color .15s,color .15s,background .15s;z-index:1;">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="13" height="13"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
      </button>`:`<button class="group-leave-btn" data-gid="${g.id}" title="Leave group" style="position:absolute;top:12px;right:12px;width:28px;height:28px;border-radius:8px;border:1px solid var(--border);background:transparent;color:var(--text-faint);cursor:pointer;display:flex;align-items:center;justify-content:center;transition:border-color .15s,color .15s,background .15s;z-index:1;">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="13" height="13"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
      </button>`}
      <div class="group-card-head">
        <div class="group-icon" style="background:${GROUP_COLORS[i%GROUP_COLORS.length]}22">${groupIconSvg(g.emoji||'👥',20)}</div>
        <div>
          <div class="group-name">${esc(g.name)}</div>
        </div>
      </div>
      <div class="group-desc">${esc(g.description||'No description')}</div>
      <div class="group-meta">
        <span style="display:flex;align-items:center;gap:4px;">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="13" height="13"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
          ${members} member${members!==1?'s':''}
        </span>
        <span style="display:flex;align-items:center;gap:4px;">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="13" height="13"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
          ${groupTasks} task${groupTasks!==1?'s':''}
        </span>
      </div>
    </div>`;
  }).join('');
  grid.innerHTML=cards+`<div class="create-group-card" id="createGroupBtn">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>
    <span>Create new group</span>
  </div>
  <div class="create-group-card" id="joinGroupBtn">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 11l-3-3m0 0l-3 3m3-3v8"/></svg>
    <span>Join a group</span>
  </div>`;
  grid.querySelectorAll('.group-card').forEach(c=>{
    c.addEventListener('click', e=>{
      if(e.target.closest('.group-delete-btn')||e.target.closest('.group-leave-btn')) return;
      showPage('groupDetail',c.dataset.gid);
    });
  });
  grid.querySelectorAll('.group-delete-btn').forEach(btn=>{
    btn.addEventListener('mouseenter',()=>{ btn.style.borderColor='var(--coral)'; btn.style.color='var(--coral)'; btn.style.background='var(--coral-dim)'; });
    btn.addEventListener('mouseleave',()=>{ btn.style.borderColor='var(--border)'; btn.style.color='var(--text-faint)'; btn.style.background='transparent'; });
    btn.addEventListener('click', async e=>{
      e.stopPropagation();
      const gid=btn.dataset.gid;
      if(!confirm(t(`Delete group "${myGroups.find(g=>g.id===gid)?.name}"? This cannot be undone.`))) return;
      const [taskDocs,chatDocs]=await Promise.all([getDocs(collection(db,'groups',gid,'tasks')),getDocs(collection(db,'groups',gid,'chat'))]);
      const batch=writeBatch(db);
      taskDocs.forEach(d=>batch.delete(d.ref));
      chatDocs.forEach(d=>batch.delete(d.ref));
      batch.delete(doc(db,'groups',gid));
      await batch.commit();
    });
  });
  grid.querySelectorAll('.group-leave-btn').forEach(btn=>{
    btn.addEventListener('mouseenter',()=>{ btn.style.borderColor='var(--coral)'; btn.style.color='var(--coral)'; btn.style.background='var(--coral-dim)'; });
    btn.addEventListener('mouseleave',()=>{ btn.style.borderColor='var(--border)'; btn.style.color='var(--text-faint)'; btn.style.background='transparent'; });
    btn.addEventListener('click', async e=>{
      e.stopPropagation();
      const gid=btn.dataset.gid;
      if(!confirm(t(`Leave group "${myGroups.find(g=>g.id===gid)?.name}"?`))) return;
      await updateDoc(doc(db,'groups',gid),{members:arrayRemove(currentUser.id)});
    });
  });
  $('createGroupBtn').addEventListener('click', openGroupModal);
  $('joinGroupBtn').addEventListener('click', openJoinModal);
}

async function renderGroupDetail(){
  if(!currentGroup) return;
  $('groupDetailName').textContent=currentGroup.name;
  // Members bar
  const memberDocs=await Promise.all((currentGroup.members||[]).map(getUserDoc));
  const membersBar=$('groupMembersBar');
  // Stacked faces that fan out on hover; past 6 members the rest collapse into a "+N" chip
  const MAXF=6, shown=memberDocs.length>MAXF?memberDocs.slice(0,MAXF-1):memberDocs, rest=memberDocs.slice(shown.length);
  const n=shown.length+(rest.length?1:0);
  membersBar.innerHTML=`<div class="avatar-stack" style="--n:${n}">`+shown.map((u,i)=>{
    const nm=u.displayName||u.username;
    const st=u.photoURL?`background-image:url(${u.photoURL});background-size:cover;background-position:center;`:(u.avatarColor?`background:${u.avatarColor};`:'');
    return `<div class="member-avatar" data-puid="${u.id}" data-pname="${esc(nm)}" style="${st}--i:${i};">${u.photoURL?'':esc(nm[0].toUpperCase())}</div>`;
  }).join('')+(rest.length?`<div class="member-avatar more" style="--i:${shown.length};" data-tip="${esc(rest.map(u=>u.displayName||u.username).join(', '))}" data-no-i18n>+${rest.length}</div>`:'')+`</div>`;
  watchPresence(currentGroup.members||[]);
  refreshPresenceDots();
  // Invite + copy-code buttons (built as one string — reassigning innerHTML twice would
  // destroy and recreate earlier nodes, silently dropping their listeners)
  const isOwner=currentGroup.ownerId===currentUser.id;
  membersBar.innerHTML+=(isOwner?`<button class="invite-btn" id="openInviteBtn">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="13" height="13"><path d="M12 5v14M5 12h14"/></svg>
      Invite
    </button>`:'')+`<button class="invite-btn" id="copyCodeBtn" title="Anyone with this code can join the group">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="13" height="13"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
    Copy group code
  </button>`;
  if(isOwner) $('openInviteBtn').addEventListener('click',openInviteModal);
  $('copyCodeBtn').addEventListener('click',async ()=>{
    try{ await navigator.clipboard.writeText(currentGroup.id); showToast('soon',ICONS.copy,t('Copied'),t('Group code copied — share it so others can join')); }
    catch(err){ prompt('Copy this group code:', currentGroup.id); }
  });
  $('chatMembersLabel').textContent=(currentGroup.members?.length||0)+' member'+(currentGroup.members?.length!==1?'s':'');
  renderGroupTasks();
  renderGroupChat();
  $('addGroupTaskBtn').onclick=()=>openTaskModal(null,currentGroup.id);
  $('groupSearchInput').oninput=e=>{ groupSearchQ=e.target.value; renderGroupTasks(); };
}

async function renderGroupTasks(){
  if(!currentGroup) return;
  const q=groupSearchQ.toLowerCase();
  const gt=getGroupTasks(currentGroup.id).filter(t=>!q||t.title.toLowerCase().includes(q));
  const container=$('groupTaskList');
  if(!gt.length){
    container.innerHTML=`<div class="empty"><div class="icon">${svgIcon(ICONS.clipboard,32)}</div><div style="font-family:Unbounded,sans-serif;font-size:14px;font-weight:600;margin-bottom:4px">No group tasks yet</div><div>Add the first task for this group.</div></div>`;
    return;
  }
  const assigneeIds=[...new Set(gt.map(t=>t.assignedTo).filter(a=>a&&a!=='all'))];
  const assigneeDocs=await Promise.all(assigneeIds.map(getUserDoc));
  const assigneeMap=new Map(assigneeDocs.map(u=>[u.id,u]));
  const drafts={};
  container.querySelectorAll('.cmt-input').forEach(inp=>{ if(inp.value) drafts[inp.dataset.tid]=inp.value; });
  const hadFocus=document.activeElement?.classList?.contains('cmt-input')?document.activeElement.dataset.tid:null;
  container.innerHTML=gt.map((t,i)=>{
    const assignedUser=t.assignedTo==='all'?{username:'All Members',isAll:true}:t.assignedTo?assigneeMap.get(t.assignedTo):null;
    return `<div class="task-card${t.completed?' completed':''}${isOverdue(t)?' overdue':''}" data-id="${t.id}" data-group="1" style="transition-delay:${Math.min(i*40,400)}ms">
      <button class="chk${t.completed?' done':''}" data-action="gtoggle"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></button>
      <div class="task-body">
        <div class="task-title">${esc(t.title)}</div>
        ${t.description?`<div class="task-desc-preview">${sanitize(t.description)}</div>`:''}
        <div class="task-meta">
          <span class="chip p${t.priority[0]}">${t.priority}</span>
          ${t.category?`<span class="chip cat">${esc(t.category)}</span>`:''}
          <span class="chip due${isOverdue(t)?' od':''}">${formatDate(t.due)}</span>
          ${assignedUser?`<span class="chip assigned" style="${assignedUser.isAll?'background:var(--teal-dim);color:#A8F0E5;border-color:var(--teal-dim)':''}">
            ${assignedUser.isAll?'★':''} ${esc(assignedUser.username)}</span>`:''}
        </div>
        ${commentsHTML(t)}
      </div>
      <div class="task-actions-wrap">
        <button class="more-btn" data-action="more"><svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg></button>
        <div class="more-menu">
          <button class="more-item" data-action="gedit">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z"/></svg> Edit</button>
          <button class="more-item del" data-action="gdelete">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg> Delete</button>
        </div>
      </div>
    </div>`;
  }).join('');
  container.querySelectorAll('.cmt-input').forEach(inp=>{ if(drafts[inp.dataset.tid]) inp.value=drafts[inp.dataset.tid]; if(hadFocus===inp.dataset.tid) inp.focus(); });
  requestAnimationFrame(()=>requestAnimationFrame(()=>container.querySelectorAll('.task-card').forEach(c=>c.classList.add('in'))));
}

function commentsHTML(t){
  const list=t.comments||[];
  const open=openComments.has(t.id);
  const items=list.map(c=>`<div class="cmt"><div class="cmt-head"><b>${esc(c.username||'User')}</b><span>${new Date(c.createdAt).toLocaleString(LOC(),{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})}</span></div><div class="cmt-text">${esc(c.text)}</div></div>`).join('');
  return `<div class="cmt-wrap${open?' open':''}">
    <button class="cmt-toggle" data-action="gcomments"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg> Comments${list.length?` (${list.length})`:''}</button>
    <div class="cmt-panel">${items}
      ${t.completed
        ?'<div class="cmt-closed">Task completed — comments are closed.</div>'
        :`<div class="cmt-form"><input class="cmt-input" data-tid="${t.id}" maxlength="500" placeholder="Write a comment..."><button class="cmt-send" data-action="gcomment-send">Post</button></div>`}
    </div></div>`;
}

async function postComment(card){
  const id=card.dataset.id;
  const inp=card.querySelector('.cmt-input');
  if(!inp||!currentGroup) return;
  const t=getGroupTasks(currentGroup.id).find(x=>x.id===id);
  if(!t||t.completed) return;
  const text=inp.value.trim();
  if(!text) return;
  inp.value='';
  await updateDoc(doc(db,'groups',currentGroup.id,'tasks',id),{comments:arrayUnion({userId:currentUser.id,username:currentUser.username,text,createdAt:Date.now()})});
}
$('groupTaskList').addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.classList.contains('cmt-input')){ e.preventDefault(); postComment(e.target.closest('.task-card')); }
});

$('groupTaskList').addEventListener('click',async e=>{
  const btn=e.target.closest('[data-action]'); if(!btn||!currentGroup) return;
  const card=e.target.closest('.task-card');
  const id=card?.dataset.id;
  const action=btn.dataset.action;
  const task=getGroupTasks(currentGroup.id).find(t=>t.id===id);

  if(action==='gtoggle'&&task) await updateDoc(doc(db,'groups',currentGroup.id,'tasks',id),{completed:!task.completed,completedAt:!task.completed?Date.now():null});
  else if(action==='more'){
    const wrap=btn.closest('.task-actions-wrap');
    const isOpen=wrap.classList.contains('open');
    document.querySelectorAll('.task-actions-wrap.open').forEach(w=>w.classList.remove('open'));
    if(!isOpen) wrap.classList.add('open');
  }
  else if(action==='gcomments'){
    const wrap=btn.closest('.cmt-wrap'); wrap.classList.toggle('open');
    if(wrap.classList.contains('open')){ openComments.add(id); wrap.querySelector('.cmt-input')?.focus(); } else openComments.delete(id);
  }
  else if(action==='gcomment-send') postComment(card);
  else if(action==='gedit'&&task){ openTaskModal(task,currentGroup.id); }
  else if(action==='gdelete'&&task){
    card.classList.add('removing');
    setTimeout(()=>{ deleteDoc(doc(db,'groups',currentGroup.id,'tasks',id)); },200);
  }
});

// ── GROUP CHAT ──
async function renderGroupChat(){
  if(!currentGroup) return;
  const msgs=groupChatMsgs;
  const container=$('chatMessages');
  if(!msgs.length){
    container.innerHTML='<div style="text-align:center;padding:20px;color:var(--text-faint);font-size:13px">No messages yet. Start the conversation!</div>';
    return;
  }
  const senderIds=[...new Set(msgs.map(m=>m.userId))];
  const senderDocs=await Promise.all(senderIds.map(getUserDoc));
  const senderMap=new Map(senderDocs.map(u=>[u.id,u]));
  container.innerHTML=msgs.map(m=>{
    const isMine=m.userId===currentUser.id;
    const u=senderMap.get(m.userId);
    const name=u?(u.displayName||u.username):'Unknown';
    const time=new Date(m.createdAt).toLocaleTimeString(LOC(),{hour:'2-digit',minute:'2-digit'});
    const ast=u&&u.photoURL?`background-image:url(${u.photoURL});background-size:cover;background-position:center;`:(u&&u.avatarColor?`background:${u.avatarColor};`:'');
    const ava=`<div class="chat-ava" style="${ast}" title="${esc(name)}">${u&&u.photoURL?'':esc(name[0].toUpperCase())}</div>`;
    return `<div class="chat-msg ${isMine?'mine':'theirs'}">
      ${ava}
      <div class="chat-body">
        ${!isMine?`<div class="chat-name">${esc(name)}</div>`:''}
        <div class="bubble">${esc(m.text)}</div>
        <div class="chat-meta ${isMine?'mine':''}">${time}</div>
      </div>
    </div>`;
  }).join('');
  container.scrollTop=container.scrollHeight;
}

async function sendChatMessage(){
  const text=$('chatInput').value.trim();
  if(!text||!currentGroup) return;
  $('chatInput').value='';
  await addDoc(collection(db,'groups',currentGroup.id,'chat'), {userId:currentUser.id,text,createdAt:Date.now()});
}
$('chatSend').addEventListener('click',sendChatMessage);
$('chatInput').addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.shiftKey){ e.preventDefault(); sendChatMessage(); }
});

// ── GROUP MODAL ──
function openGroupModal(){
  $('groupOverlay').classList.add('open');
  $('gName').value=''; $('gDesc').value='';
  $('gEmoji').value='🚀';
  // Reset picker selection
  document.querySelectorAll('.emoji-choice').forEach(b=>{
    const sel = b.dataset.emoji==='🚀';
    b.style.borderColor = sel ? 'var(--accent)' : 'var(--border)';
    b.classList.toggle('sel', sel);
  });
  setTimeout(()=>$('gName').focus(),50);
}

// Wire emoji picker
document.querySelectorAll('.emoji-choice').forEach(btn=>{
  btn.innerHTML=groupIconSvg(btn.dataset.emoji,20);
  btn.addEventListener('click',()=>{
    document.querySelectorAll('.emoji-choice').forEach(b=>{ b.style.borderColor='var(--border)'; b.classList.remove('sel'); });
    btn.style.borderColor='var(--accent)';
    btn.classList.add('sel');
    $('gEmoji').value=btn.dataset.emoji;
  });
  btn.addEventListener('mouseenter',()=>{ if(!btn.classList.contains('sel')) btn.style.transform='scale(1.12)'; });
  btn.addEventListener('mouseleave',()=>{ btn.style.transform=''; });
});
function closeGroupModal(){ $('groupOverlay').classList.remove('open'); }
$('groupCancel').addEventListener('click',closeGroupModal);
$('groupOverlay').addEventListener('click',e=>{ if(e.target===$('groupOverlay')) closeGroupModal(); });
$('groupSave').addEventListener('click',async ()=>{
  const name=$('gName').value.trim();
  if(!name) return;
  const group={name,description:$('gDesc').value.trim(),emoji:$('gEmoji').value||'👥',ownerId:currentUser.id,members:[currentUser.id],createdAt:Date.now()};
  const ref=await addDoc(collection(db,'groups'),group);
  closeGroupModal();
  showPage('groupDetail',ref.id);
});

// ── INVITE MODAL ──
function openInviteModal(){ $('inviteOverlay').classList.add('open'); $('inviteUsername').value=''; $('inviteErr').textContent=''; setTimeout(()=>$('inviteUsername').focus(),50); }
function closeInviteModal(){ $('inviteOverlay').classList.remove('open'); }
$('inviteCancel').addEventListener('click',closeInviteModal);
$('inviteOverlay').addEventListener('click',e=>{ if(e.target===$('inviteOverlay')) closeInviteModal(); });
$('inviteSave').addEventListener('click',async ()=>{
  const username=$('inviteUsername').value.trim();
  if(!username){ $('inviteErr').textContent='Enter a username.'; return; }
  const usernameLower=username.toLowerCase();
  const unameSnap=await getDoc(doc(db,'usernames',usernameLower));
  if(!unameSnap.exists()){ $('inviteErr').textContent='User not found.'; return; }
  const targetUid=unameSnap.data().uid;
  if(targetUid===currentUser.id){ $('inviteErr').textContent="You're already in this group."; return; }
  if(currentGroup.members.includes(targetUid)){ $('inviteErr').textContent='User is already a member.'; return; }
  await updateDoc(doc(db,'groups',currentGroup.id),{members:arrayUnion(targetUid)});
  closeInviteModal();
  const target=await getUserDoc(targetUid);
  showToast('soon',ICONS.checkCircle,t('Invited'),t(`${target.username} added to ${currentGroup.name}`));
});

// ── JOIN GROUP MODAL ──
function openJoinModal(){ $('joinOverlay').classList.add('open'); $('joinCode').value=''; $('joinErr').textContent=''; setTimeout(()=>$('joinCode').focus(),50); }
function closeJoinModal(){ $('joinOverlay').classList.remove('open'); }
$('joinCancel').addEventListener('click',closeJoinModal);
$('joinOverlay').addEventListener('click',e=>{ if(e.target===$('joinOverlay')) closeJoinModal(); });
document.addEventListener('keydown', e=>{ if(e.key==='Escape') closeJoinModal(); });
$('joinSave').addEventListener('click',async ()=>{
  const code=$('joinCode').value.trim();
  if(!code){ $('joinErr').textContent='Enter a group code.'; return; }
  const groupSnap=await getDoc(doc(db,'groups',code));
  if(!groupSnap.exists()){ $('joinErr').textContent='Group not found.'; return; }
  if((groupSnap.data().members||[]).includes(currentUser.id)){ $('joinErr').textContent="You're already in this group."; return; }
  try{
    await updateDoc(doc(db,'groups',code),{members:arrayUnion(currentUser.id)});
  }catch(err){
    $('joinErr').textContent='Could not join this group.'; return;
  }
  closeJoinModal();
  showPage('groupDetail',code);
});

// ══════════════════════════════════
//  NOTIFICATIONS
// ══════════════════════════════════
function getNotifs(){
  const td=today(), now=new Date(), notifs=[];
  getAllMyTasks().filter(t=>!t.completed).forEach(t=>{
    if(!t.due) return;
    if(t.due<td) notifs.push({type:'overdue',task:t,msg:'Overdue'});
    else if(t.due===td) notifs.push({type:'today',task:t,msg:'Due today'});
    else { const h=(new Date(t.due+'T23:59:00')-now)/3600000; if(h<=24) notifs.push({type:'soon',task:t,msg:'Due tomorrow'}); }
  });
  return notifs;
}

function renderNotifPanel(){
  const notifs=getNotifs();
  const badge=$('notifBadge'), list=$('notifList');
  badge.style.display=notifs.length?'flex':'none';
  if(notifs.length) badge.textContent=notifs.length;
  if(!notifs.length){ list.innerHTML='<div class="notif-empty">All caught up!</div>'; return; }
  list.innerHTML=notifs.map(n=>`
    <div class="notif-item ${n.type}">
      <div class="notif-dot"></div>
      <div><div class="notif-task-title">${esc(n.task.title)}</div><div class="notif-msg">${n.msg}</div></div>
    </div>`).join('');
}

function initNotifications(){
  const bell=$('notifBell'), wrap=$('notifWrap');
  bell.addEventListener('click',e=>{
    e.stopPropagation();
    wrap.classList.toggle('open');
    if(wrap.classList.contains('open')) renderNotifPanel();
  });
  document.addEventListener('click',e=>{ if(!e.target.closest('.notif-wrap')) wrap.classList.remove('open'); });
  $('notifClear').addEventListener('click',()=>{ wrap.classList.remove('open'); });

  // Toasts on load
  const labels={overdue:'Overdue',today:'Due Today',soon:'Due Tomorrow'};
  const icons={overdue:ICONS.alertTriangle,today:ICONS.clock,soon:ICONS.calendar};
  getNotifs().slice(0,3).forEach((n,i)=>{
    setTimeout(()=>showToast(n.type,icons[n.type],labels[n.type],n.task.title), 800+i*350);
  });
}

function showToast(type,icon,label,title){
  const c=$('toastContainer');
  const t=document.createElement('div');
  t.className='toast';
  t.innerHTML=`<div class="toast-dot ${type}"></div><div class="toast-body"><div class="toast-label"><svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${icon}</svg>${label}</div><div class="toast-title">${esc(title)}</div></div><button class="toast-close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>`;
  c.appendChild(t);
  requestAnimationFrame(()=>requestAnimationFrame(()=>t.classList.add('show')));
  const dismiss=()=>{ t.classList.replace('show','hide'); setTimeout(()=>t.remove(),300); };
  t.querySelector('.toast-close').addEventListener('click',dismiss);
  setTimeout(dismiss,5000);
}

// ══════════════════════════════════
//  BOOT
// ══════════════════════════════════
//  CUSTOM DATE PICKER
// ══════════════════════════════════
let calViewDate=new Date(), calSelectedDate='', calOpen=false;

function fmtDisplay(iso){
  if(!iso)return 'No due date';
  const [y,m,d]=iso.split('-').map(Number);
  return new Date(y,m-1,d).toLocaleDateString(LOC(),{month:'short',day:'numeric',year:'numeric'});
}

function setDueDate(iso){
  calSelectedDate=iso||'';
  $('fDue').value=calSelectedDate;
  const lbl=$('dueDateLabel');
  lbl.textContent=fmtDisplay(calSelectedDate);
  lbl.style.color=calSelectedDate?'var(--text)':'var(--text-faint)';
}

function renderCalPicker(){
  const y=calViewDate.getFullYear(), m=calViewDate.getMonth();
  $('calTitle').textContent=MONTHS[m]+' '+y;
  const wds=$('calWeekdays');
  wds.innerHTML=['Mo','Tu','We','Th','Fr','Sa','Su'].map(d=>`<div class="cal-weekday">${d}</div>`).join('');
  let off=new Date(y,m,1).getDay()-1; if(off<0)off=6;
  const dim=new Date(y,m+1,0).getDate();
  const prev=new Date(y,m,0).getDate();
  const td=today();
  let cells=[];
  for(let i=off;i>0;i--) cells.push({d:prev-i+1,muted:true});
  for(let d=1;d<=dim;d++) cells.push({d,iso:toISO(y,m,d)});
  while(cells.length%7) cells.push({d:cells.length-off-dim+1,muted:true});
  $('calGrid').innerHTML=cells.map(c=>{
    if(c.muted) return `<button class="cal-day muted" disabled>${c.d}</button>`;
    const cls=['cal-day',c.iso===td?'today':'',c.iso===calSelectedDate?'selected':''].filter(Boolean).join(' ');
    return `<button class="cal-day ${cls}" data-iso="${c.iso}">${c.d}</button>`;
  }).join('');
}

function openCalPicker(){
  calViewDate=calSelectedDate?new Date(calSelectedDate+'T00:00:00'):new Date();
  renderCalPicker();
  const r=$('dueDateTrigger').getBoundingClientRect();
  const panel=$('calPanel');
  panel.style.display='block';
  const ph=panel.offsetHeight||300;
  const spaceBelow=window.innerHeight-r.bottom;
  panel.style.top=(spaceBelow>ph+10?r.bottom+6:r.top-ph-6)+'px';
  let left=r.left;
  if(left+280>window.innerWidth-12) left=window.innerWidth-292;
  panel.style.left=Math.max(left,12)+'px';
  calOpen=true;
}

function closeCalPicker(){ $('calPanel').style.display='none'; calOpen=false; }

$('dueDateTrigger').addEventListener('click',e=>{ e.stopPropagation(); calOpen?closeCalPicker():openCalPicker(); });
$('calGrid').addEventListener('click',e=>{ const b=e.target.closest('.cal-day:not(.muted)'); if(!b)return; setDueDate(b.dataset.iso); renderCalPicker(); closeCalPicker(); });
$('calPrev').addEventListener('click',()=>{ calViewDate.setMonth(calViewDate.getMonth()-1); renderCalPicker(); });
$('calNext').addEventListener('click',()=>{ calViewDate.setMonth(calViewDate.getMonth()+1); renderCalPicker(); });
$('calClear').addEventListener('click',()=>{ setDueDate(''); closeCalPicker(); });
$('calToday').addEventListener('click',()=>{ setDueDate(today()); calViewDate=new Date(); renderCalPicker(); closeCalPicker(); });
document.addEventListener('click',e=>{ if(calOpen&&!$('dueDateWrap').contains(e.target)&&!$('calPanel').contains(e.target)) closeCalPicker(); });
window.addEventListener('resize',()=>{ if(calOpen) openCalPicker(); });

// Patch openTaskModal to use setDueDate
const _origOpen=openTaskModal;
// (already defined inline — patch via wrapper)

// ══════════════════════════════════
//  PROFILE MODAL
// ══════════════════════════════════
const AVATAR_COLORS=[
  'linear-gradient(135deg,#FF6B4A,#F5B942)',
  'linear-gradient(135deg,#2DD4BF,#9B8CFF)',
  'linear-gradient(135deg,#F472B6,#9B8CFF)',
  'linear-gradient(135deg,#34D399,#2DD4BF)',
  'linear-gradient(135deg,#60A5FA,#9B8CFF)',
  'linear-gradient(135deg,#F59E0B,#EF4444)',
];

function applyAvatarPhoto(photoData){
  const img=$('profileAvatarImg'), init=$('profileAvatarInitial');
  if(photoData){ img.src=photoData; img.style.display='block'; init.style.display='none'; }
  else { img.style.display='none'; init.style.display=''; }
}

// ── PRESENCE (online status) ──
const ONLINE_MS=100000;
const presence=new Map();      // uid -> lastSeen
const presenceUnsubs=new Map();
let hbTimer=null;
const showsOnline=u=>u&&u.showOnline!==false;
function isOnline(uid){
  if(currentUser&&uid===currentUser.id) return showsOnline(currentUser);
  const p=presence.get(uid); return !!p&&!p.off&&!p.hide&&!!p.ls&&Date.now()-p.ls<ONLINE_MS;
}
function statusText(uid){
  if(isOnline(uid)) return 'Online';
  const p=presence.get(uid);
  if(!p||p.hide||!p.ls) return 'Offline';
  const now=new Date(), d=new Date(p.ls), m=Math.floor((now-d)/60000);
  const hm=d.toLocaleTimeString(LOC(),{hour:'2-digit',minute:'2-digit'});
  if(m<2) return 'Last seen just now';
  if(m<60) return `Last seen ${m} min ago`;
  const day=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime();
  const dd=Math.round((day(now)-day(d))/864e5);
  if(dd===0) return `Last seen today at ${hm}`;
  if(dd===1) return `Last seen yesterday at ${hm}`;
  return `Last seen ${d.toLocaleDateString(LOC(),{month:'short',day:'numeric'})}, ${hm}`;
}
function beat(){
  if(!currentUser||!showsOnline(currentUser)) return;
  updateDoc(doc(db,'users',currentUser.id),{lastSeen:Date.now(),offline:false}).catch(()=>{});
}
function startPresence(){
  stopPresence();
  if(!showsOnline(currentUser)) return;
  beat(); hbTimer=setInterval(beat,30000);
}
function stopPresence(){ if(hbTimer){ clearInterval(hbTimer); hbTimer=null; } }
function goOffline(){
  if(!currentUser) return Promise.resolve();
  return updateDoc(doc(db,'users',currentUser.id),{offline:true}).catch(()=>{});
}
document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible') beat(); });
function refreshPresenceDots(){
  document.querySelectorAll('[data-puid]').forEach(el=>{
    const uid=el.dataset.puid;
    el.classList.toggle('online',isOnline(uid));
    const base=el.dataset.pname||'';
    if(base) el.dataset.tip=base+' · '+t(statusText(uid));
  });
}
function watchPresence(uids){
  const want=new Set(uids.filter(u=>!currentUser||u!==currentUser.id));
  for(const [uid,un] of presenceUnsubs){ if(!want.has(uid)){ un(); presenceUnsubs.delete(uid); presence.delete(uid); } }
  want.forEach(uid=>{
    if(presenceUnsubs.has(uid)) return;
    presenceUnsubs.set(uid,onSnapshot(doc(db,'users',uid),snap=>{
      if(snap.exists()){ const d=snap.data(); presence.set(uid,{ls:d.lastSeen||0,off:!!d.offline,hide:d.showOnline===false}); }
      refreshPresenceDots();
    }));
  });
}
function unwatchPresence(){ presenceUnsubs.forEach(un=>un()); presenceUnsubs.clear(); presence.clear(); }
setInterval(refreshPresenceDots,30000);

function updateSidebarUser(){
  if(!currentUser) return;
  const name=currentUser.displayName||currentUser.username;
  const color=currentUser.avatarColor||AVATAR_COLORS[0];
  // Sidebar avatar
  if(currentUser.photoURL){
    $('userAvatar').style.backgroundImage=`url(${currentUser.photoURL})`;
    $('userAvatar').style.backgroundSize='cover';
    $('userAvatar').textContent='';
  } else {
    $('userAvatar').style.backgroundImage='';
    $('userAvatar').style.background=color;
    $('userAvatar').textContent=name[0].toUpperCase();
  }
  $('userAvatar').dataset.puid=currentUser.id; $('userAvatar').dataset.pname='';
  refreshPresenceDots();
  $('userName').textContent=name;
  $('userEmail').textContent=currentUser.bio?currentUser.bio.slice(0,40)+(currentUser.bio.length>40?'…':''):currentUser.email;
}

function openProfileModal(){
  const name=currentUser.displayName||currentUser.username;
  const color=currentUser.avatarColor||AVATAR_COLORS[0];

  $('profileAvatarInitial').textContent=name[0].toUpperCase();
  $('profileAvatarBig').style.background=color;
  applyAvatarPhoto(currentUser.photoURL||null);
  $('profileDisplayName').textContent=name;
  $('profileDisplayEmail').textContent=currentUser.email;
  $('pName').value=name;
  $('pBio').value=currentUser.bio||'';
  $('pShowOnline').checked=showsOnline(currentUser);
  $('pOldPw').value=''; $('pNewPw').value=''; $('pConfirmPw').value='';
  $('pPwMsg').textContent='';
  $('pwSection').style.display='none';
  $('togglePwBtn').style.color='';
  $('togglePwBtn').style.borderColor='';

  // Color picker (shown when no photo)
  $('profileColorPicker').innerHTML=AVATAR_COLORS.map(c=>
    `<div data-color="${c}" style="width:20px;height:20px;border-radius:50%;background:${c};cursor:pointer;border:2px solid ${c===color?'var(--text)':'transparent'};transition:border .15s;flex-shrink:0;"></div>`
  ).join('');
  $('profileColorPicker').style.display=currentUser.photoURL?'none':'flex';
  $('profileColorPicker').querySelectorAll('div').forEach(swatch=>{
    swatch.addEventListener('click',()=>{
      const c=swatch.dataset.color;
      $('profileAvatarBig').style.background=c;
      $('profileColorPicker').querySelectorAll('div').forEach(s=>s.style.borderColor=s.dataset.color===c?'var(--text)':'transparent');
    });
  });

  $('pName').addEventListener('input',()=>{
    const v=$('pName').value.trim()||'?';
    $('profileAvatarInitial').textContent=v[0].toUpperCase();
    $('profileDisplayName').textContent=v;
  });

  $('profileOverlay').classList.add('open');
  setTimeout(()=>$('pName').focus(),50);
}
function closeProfileModal(){ $('profileOverlay').classList.remove('open'); }

// Photo upload
function resizeImageToDataURL(file, maxDim, quality){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=e=>{
      const img=new Image();
      img.onload=()=>{
        let {width,height}=img;
        if(width>height){ if(width>maxDim){ height=Math.round(height*maxDim/width); width=maxDim; } }
        else if(height>maxDim){ width=Math.round(width*maxDim/height); height=maxDim; }
        const canvas=document.createElement('canvas');
        canvas.width=width; canvas.height=height;
        canvas.getContext('2d').drawImage(img,0,0,width,height);
        resolve(canvas.toDataURL('image/jpeg',quality));
      };
      img.onerror=reject;
      img.src=e.target.result;
    };
    reader.onerror=reject;
    reader.readAsDataURL(file);
  });
}
$('uploadPhotoBtn').addEventListener('click',()=>$('photoInput').click());
$('profileAvatarBig').addEventListener('click',()=>$('photoInput').click());
$('photoInput').addEventListener('change',async ()=>{
  const file=$('photoInput').files[0]; if(!file) return;
  const dataUrl=await resizeImageToDataURL(file,200,0.82);
  applyAvatarPhoto(dataUrl);
  $('profileColorPicker').style.display='none';
});

$('togglePwBtn').addEventListener('click',()=>{
  const sec=$('pwSection');
  const open=sec.style.display!=='none';
  sec.style.display=open?'none':'block';
  $('togglePwBtn').style.color=open?'':'var(--accent)';
  $('togglePwBtn').style.borderColor=open?'':'var(--accent)';
  if(!open) setTimeout(()=>$('pOldPw').focus(),50);
});

$('userCard').addEventListener('click', e=>{ if(!e.target.closest('.user-logout')) openProfileModal(); });
$('profileCancel').addEventListener('click', closeProfileModal);
$('profileOverlay').addEventListener('click', e=>{ if(e.target===$('profileOverlay')) closeProfileModal(); });

$('profileSave').addEventListener('click',async ()=>{
  const displayName=$('pName').value.trim()||currentUser.username;
  const avatarColor=$('profileAvatarBig').style.background;
  const bio=$('pBio').value.trim();
  const photoURL=$('profileAvatarImg').src&&$('profileAvatarImg').style.display!=='none'?$('profileAvatarImg').src:null;

  // Password change (only if user filled in something)
  const oldPw=$('pOldPw').value;
  const newPw=$('pNewPw').value;
  const confirmPw=$('pConfirmPw').value;
  if(oldPw||newPw||confirmPw){
    if(!oldPw){ $('pPwMsg').style.color='var(--coral)'; $('pPwMsg').textContent='Please enter your current password.'; return; }
    if(!newPw){ $('pPwMsg').style.color='var(--coral)'; $('pPwMsg').textContent='Please enter a new password.'; return; }
    if(newPw.length<6){ $('pPwMsg').style.color='var(--coral)'; $('pPwMsg').textContent='New password must be at least 6 characters.'; return; }
    if(newPw!==confirmPw){ $('pPwMsg').style.color='var(--coral)'; $('pPwMsg').textContent='Passwords do not match.'; return; }
    try{
      const cred=EmailAuthProvider.credential(auth.currentUser.email, oldPw);
      await reauthenticateWithCredential(auth.currentUser, cred);
      await updatePassword(auth.currentUser, newPw);
      $('pPwMsg').style.color='var(--teal)'; $('pPwMsg').textContent='✓ Password updated successfully.';
    }catch(err){
      $('pPwMsg').style.color='var(--coral)';
      $('pPwMsg').textContent = (err.code==='auth/wrong-password'||err.code==='auth/invalid-credential') ? 'Current password is incorrect.' : (err.message||'Failed to update password.');
      return;
    }
  }

  const showOnline=$('pShowOnline').checked;
  await setDoc(doc(db,'users',currentUser.id),{displayName,avatarColor,bio,photoURL,showOnline,...(showOnline?{}:{offline:true})},{merge:true});
  Object.assign(currentUser,{displayName,avatarColor,bio,photoURL,showOnline});
  if(showOnline) startPresence(); else stopPresence();
  userCache.set(currentUser.id,currentUser);
  updateSidebarUser();
  if(!oldPw&&!newPw&&!confirmPw) closeProfileModal();
});

// ══════════════════════════════════
//  SIDEBAR: collapsible "My Groups"
// ══════════════════════════════════
(function(){
  const btn=$('groupsFold'), body=$('groupsFoldBody');
  const cnt=document.createElement('em'); cnt.className='fold-count'; cnt.id='groupsFoldCount'; btn.insertBefore(cnt,btn.querySelector('.fold-chev'));
  const set=(open,save)=>{
    btn.setAttribute('aria-expanded',open); btn.classList.toggle('folded',!open); body.classList.toggle('folded',!open);
    if(save) try{ localStorage.setItem('lr-groups-fold',open?'open':'closed'); }catch(e){}
  };
  let open=true; try{ open=localStorage.getItem('lr-groups-fold')!=='closed'; }catch(e){}
  set(open,false);
  btn.addEventListener('click',()=>set(btn.getAttribute('aria-expanded')!=='true',true));
})();

const lISO = d => toISO(d.getFullYear(),d.getMonth(),d.getDate());
async function setTaskDone(t,done){
  const ref=t._groupId?doc(db,'groups',t._groupId,'tasks',t.id):doc(db,'users',currentUser.id,'tasks',t.id);
  await updateDoc(ref,{completed:done,completedAt:done?Date.now():null});
}
function findAnyTask(id,gid){
  if(gid){ const g=myGroups.find(x=>x.id===gid); const t=getGroupTasks(gid).find(x=>x.id===id); return t?{...t,_groupId:gid,_fromGroup:g?g.name:''}:null; }
  return tasks.find(x=>x.id===id)||null;
}
// Replays the card entrance on a page, then drops the class so live updates don't re-animate
const introTimers={};
function playPageIntro(id){
  const pg=$(id); clearTimeout(introTimers[id]);
  pg.classList.remove('anim'); void pg.offsetWidth;
  pg.querySelectorAll('.ov-card').forEach((el,i)=>el.style.setProperty('--i',i));
  pg.classList.add('anim');
  introTimers[id]=setTimeout(()=>pg.classList.remove('anim'),2200);
}

// ══════════════════════════════════
//  CALENDAR PAGE
// ══════════════════════════════════
let pcMonth=new Date(); pcMonth.setDate(1);
let pcSel=lISO(new Date());
let pcFilter='all';
const CHECK_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
function pcTasks(){
  const gt=getMyGroups().flatMap(g=>getGroupTasks(g.id).map(t=>({...t,_fromGroup:g.name,_groupId:g.id})));
  const all=[...tasks,...gt];
  return pcFilter==='personal'?all.filter(t=>!t._groupId):pcFilter==='groups'?all.filter(t=>t._groupId):all;
}
function renderCalendarPage(){
  if(!currentUser) return;
  const y=pcMonth.getFullYear(), m=pcMonth.getMonth();
  $('pcTitle').textContent=MONTHS[m]+' '+y;
  $('pcWeekdays').innerHTML=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>`<div>${d}</div>`).join('');
  const map={};
  pcTasks().forEach(t=>{ if(t.due) (map[t.due]=map[t.due]||[]).push(t); });
  Object.values(map).forEach(a=>a.sort((a,b)=>(a.completed-b.completed)||(pRank[a.priority]-pRank[b.priority])));
  let off=new Date(y,m,1).getDay()-1; if(off<0) off=6;
  const weeks=Math.ceil((off+new Date(y,m+1,0).getDate())/7);
  const td=lISO(new Date());
  let html='';
  for(let i=0;i<weeks*7;i++){
    const d=new Date(y,m,1-off+i), iso=lISO(d), list=map[iso]||[];
    const cls=['pc-cell']; if(d.getMonth()!==m)cls.push('muted'); if(iso===td)cls.push('today'); if(iso===pcSel)cls.push('sel'); if(list.length)cls.push('has');
    const od=t=>!t.completed&&iso<td;
    const vis=list.slice(0,3), extra=list.length-vis.length;
    html+=`<div class="${cls.join(' ')}" data-iso="${iso}">
      <div class="pc-num">${d.getDate()}</div>
      <div class="pc-chips">${vis.map(t=>`<div class="pc-chip ${t._groupId?'g':'p'}${t.completed?' done':''}${od(t)?' od':''}" data-id="${t.id}" data-gid="${t._groupId||''}" title="${esc(t.title)}"><b class="pr-${t.priority}"></b>${esc(t.title)}</div>`).join('')}${extra>0?`<div class="pc-more">+${extra}</div>`:''}</div>
      <div class="pc-dots">${list.slice(0,4).map(t=>`<i class="${od(t)?'o':t._groupId?'g':'p'}${t.completed?' done':''}"></i>`).join('')}</div>
    </div>`;
  }
  $('pcGrid').innerHTML=html;
  // side panel: selected day
  const sd=new Date(pcSel+'T00:00:00'), list=map[pcSel]||[], n=list.length;
  $('pcSideDate').textContent=sd.toLocaleDateString(LOC(),{weekday:'long',day:'numeric',month:'long'});
  $('pcSideSub').textContent=n?`${n} task${n!==1?'s':''}`:'No tasks';
  $('pcDayList').innerHTML=n?list.map(t=>`<div class="pc-row${t.completed?' done':''}" data-id="${t.id}" data-gid="${t._groupId||''}">
      <button type="button" class="pc-check" data-act="toggle" aria-label="Complete">${CHECK_SVG}</button>
      <div class="pc-row-main" data-act="open">
        <div class="pc-row-title">${esc(t.title)}</div>
        <div class="pc-row-meta"><span class="pc-src ${t._groupId?'g':'p'}">${t._groupId?esc(t._fromGroup):'Personal'}</span><span class="pc-prio p-${t.priority}">${t.priority.charAt(0).toUpperCase()+t.priority.slice(1)}</span></div>
      </div></div>`).join('')
    :`<div class="pc-empty">Nothing planned for this day.</div>`;
}
$('pcGrid').addEventListener('click',e=>{
  const chip=e.target.closest('.pc-chip');
  if(chip){ const t=findAnyTask(chip.dataset.id,chip.dataset.gid); if(t) openTaskModal(t,t._groupId||null); return; }
  const cell=e.target.closest('.pc-cell'); if(!cell) return;
  pcSel=cell.dataset.iso;
  const d=new Date(pcSel+'T00:00:00');
  if(d.getMonth()!==pcMonth.getMonth()) pcMonth=new Date(d.getFullYear(),d.getMonth(),1);
  renderCalendarPage();
  if(window.matchMedia('(max-width:900px)').matches) document.querySelector('.pc-side').scrollIntoView({behavior:'smooth',block:'start'});
});
$('pcDayList').addEventListener('click',async e=>{
  const row=e.target.closest('.pc-row'); if(!row) return;
  const t=findAnyTask(row.dataset.id,row.dataset.gid); if(!t) return;
  const act=e.target.closest('[data-act]')?.dataset.act;
  if(act==='toggle'){ row.classList.toggle('done'); try{ await setTaskDone(t,!t.completed); }catch(err){ row.classList.toggle('done'); console.error(err); } }
  else if(act==='open') openTaskModal(t,t._groupId||null);
});
const pcShift=k=>{ pcMonth=new Date(pcMonth.getFullYear(),pcMonth.getMonth()+k,1); const g=$('pcGrid'); g.classList.remove('slide-l','slide-r'); void g.offsetWidth; g.classList.add(k>0?'slide-l':'slide-r'); renderCalendarPage(); };
$('pcPrev').addEventListener('click',()=>pcShift(-1));
$('pcNext').addEventListener('click',()=>pcShift(1));
$('pcToday').addEventListener('click',()=>{ const n=new Date(); pcMonth=new Date(n.getFullYear(),n.getMonth(),1); pcSel=lISO(n); renderCalendarPage(); });
$('pcFilter').addEventListener('click',e=>{
  const b=e.target.closest('button[data-f]'); if(!b) return;
  pcFilter=b.dataset.f; $('pcFilter').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b)); renderCalendarPage();
});
async function pcAddTask(){ await openTaskModal(null); setDueDate(pcSel); }
$('pcAdd').addEventListener('click',pcAddTask);

// ══════════════════════════════════
//  FOCUS (Pomodoro)
// ══════════════════════════════════
const FC_KEY='lr-focus', FC_DEF={focus:25,short:5,long:15}, FC_MAX={focus:120,short:30,long:60};
let fc={mode:'focus',running:false,endAt:0,remaining:null,taskId:null,taskGid:null,cycle:0,dur:{...FC_DEF}};
try{ const s=JSON.parse(localStorage.getItem(FC_KEY)||'null'); if(s) fc={...fc,...s,dur:{...FC_DEF,...(s.dur||{})}}; }catch(e){}
const fcTotal=()=>fc.dur[fc.mode]*60000;
if(fc.remaining==null) fc.remaining=fcTotal();
const fcSave=()=>{ try{ localStorage.setItem(FC_KEY,JSON.stringify(fc)); }catch(e){} };
const fcLeft=()=>fc.running?Math.max(0,fc.endAt-Date.now()):fc.remaining;
const mmss=ms=>{ const s=Math.ceil(ms/1000); return pad(Math.floor(s/60))+':'+pad(s%60); };
const FC_TITLE=document.title;
const FC_PLAY='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>';
const FC_PAUSE='<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1.2"/><rect x="14" y="4" width="4" height="16" rx="1.2"/></svg>';
const FC_LABEL={focus:'Focus',short:'Short break',long:'Long break'};
let fcAC=null;
function fcUnlockAudio(){ try{ fcAC=fcAC||new (window.AudioContext||window.webkitAudioContext)(); if(fcAC.state==='suspended') fcAC.resume(); }catch(e){} }
function fcChime(){
  if(!fcAC) return; const now=fcAC.currentTime;
  [[784,0],[988,.16],[1319,.32]].forEach(([f,dt])=>{ const o=fcAC.createOscillator(), g=fcAC.createGain();
    o.type='sine'; o.frequency.value=f; g.gain.setValueAtTime(0,now+dt); g.gain.linearRampToValueAtTime(.16,now+dt+.02); g.gain.exponentialRampToValueAtTime(.001,now+dt+.9);
    o.connect(g); g.connect(fcAC.destination); o.start(now+dt); o.stop(now+dt+1); });
}
function fcNotify(body){ try{ if(document.hidden&&'Notification' in window&&Notification.permission==='granted') new Notification('Ledger',{body}); }catch(e){} }
function fcToggle(){
  if(fc.running){ fc.remaining=fcLeft(); fc.running=false; }
  else{
    if(fc.remaining<=0) fc.remaining=fcTotal();
    fc.endAt=Date.now()+fc.remaining; fc.running=true; fcUnlockAudio();
    try{ if('Notification' in window&&Notification.permission==='default') Notification.requestPermission(); }catch(e){}
  }
  fcSave(); fcRender();
  const b=$('fcStart'); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
}
function fcSetMode(m){ fc.mode=m; fc.running=false; fc.remaining=fcTotal(); fcSave(); fcRender(); }
function fcNext(finishedFocus){
  if(fc.mode==='focus'){ if(finishedFocus) fc.cycle++; fc.mode=(finishedFocus&&fc.cycle%4===0)?'long':'short'; }
  else fc.mode='focus';
  fc.running=false; fc.remaining=fcTotal(); fcSave(); fcRender();
}
async function fcLog(mins){
  if(!currentUser) return;
  const d=lISO(new Date());
  currentUser.focusByDay={...(currentUser.focusByDay||{})}; currentUser.focusByDay[d]=(currentUser.focusByDay[d]||0)+mins;
  currentUser.focusSess={...(currentUser.focusSess||{})}; currentUser.focusSess[d]=(currentUser.focusSess[d]||0)+1;
  try{ await updateDoc(doc(db,'users',currentUser.id),{[`focusByDay.${d}`]:increment(mins),[`focusSess.${d}`]:increment(1)}); }catch(e){ console.warn('focus log',e); }
  if(fc.taskId){
    const ref=fc.taskGid?doc(db,'groups',fc.taskGid,'tasks',fc.taskId):doc(db,'users',currentUser.id,'tasks',fc.taskId);
    try{ await updateDoc(ref,{focusMin:increment(mins)}); }catch(e){ console.warn('focus task',e); }
  }
  fcRender(); if(currentPage==='stats') renderStatsPage();
}
function fcFinish(){
  const wasFocus=fc.mode==='focus', mins=fc.dur.focus;
  fcChime();
  if(wasFocus){
    fcNext(true);
    showToast('soon',ICONS.checkCircle,t('Focus'),t('Session done — time for a break'));
    fcNotify(t('Session done — time for a break'));
    fcLog(mins);
  } else {
    fcNext(false);
    showToast('soon',ICONS.clock,t('Break over'),t('Ready for the next focus session?'));
    fcNotify(t('Break over'));
  }
}
function fcPaint(){
  const left=fcLeft(), tot=fcTotal(), txt=mmss(left);
  const nb=$('focusNavTime'), active=!!currentUser&&(fc.running||left<tot);
  nb.style.display=active?'':'none'; if(nb.textContent!==txt) nb.textContent=txt;
  nb.classList.toggle('paused',!fc.running); nb.classList.toggle('brk',fc.mode!=='focus');
  const title=fc.running&&currentUser?`${txt} · ${t(FC_LABEL[fc.mode])} — Ledger`:FC_TITLE;
  if(document.title!==title) document.title=title;
  if(currentPage!=='focus') return;
  $('fcTime').textContent=txt;
  const C=2*Math.PI*104, arc=$('fcArc');
  arc.style.strokeDasharray=C; arc.style.strokeDashoffset=C*(1-left/tot);
}
function fcRender(){
  $('pageFocus').dataset.mode=fc.mode;
  $('pageFocus').classList.toggle('running',fc.running);
  $('fcModes').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.m===fc.mode));
  $('fcLabel').textContent=FC_LABEL[fc.mode];
  const left=fcLeft();
  $('fcStartIco').innerHTML=fc.running?FC_PAUSE:FC_PLAY;
  $('fcStartTxt').textContent=fc.running?'Pause':(left<fcTotal()?'Resume':'Start');
  const k=fc.mode==='long'&&fc.cycle>0?4:fc.cycle%4;
  $('fcDots').innerHTML=[0,1,2,3].map(i=>`<i class="${i<k?'on':''}"></i>`).join('');
  // tasks
  const pend=currentUser?getAllMyTasks().filter(x=>!x.completed).sort((a,b)=>((a.due||'9999')<(b.due||'9999')?-1:(a.due||'9999')>(b.due||'9999')?1:pRank[a.priority]-pRank[b.priority])):[];
  const sel=fc.taskId?(findAnyTask(fc.taskId,fc.taskGid)):null;
  if(fc.taskId&&(!sel||sel.completed)){ fc.taskId=null; fc.taskGid=null; fcSave(); }
  const cur=fc.taskId?sel:null;
  $('fcTaskLine').innerHTML=cur
    ?`<span class="fc-tl-lbl">Working on</span><b class="fc-task-name">${esc(cur.title)}</b><button type="button" class="fc-tl-done" data-act="done">${CHECK_SVG}<span>Mark done</span></button>`
    :`<span class="fc-tl-lbl">Pick a task to work on (optional)</span>`;
  $('fcTaskList').innerHTML=pend.length?pend.slice(0,30).map(x=>{
    const on=x.id===fc.taskId&&(x._groupId||null)===(fc.taskGid||null);
    return `<button type="button" class="fc-trow${on?' on':''}" data-id="${x.id}" data-gid="${x._groupId||''}"><span class="fc-radio"></span><span class="fc-task-name">${esc(x.title)}</span>${x.focusMin?`<span class="fc-mins" data-no-i18n>${x.focusMin}′</span>`:''}</button>`;
  }).join(''):`<div class="pc-empty">No pending tasks.</div>`;
  // today
  const d=lISO(new Date());
  $('fcTodayMin').textContent=(currentUser?.focusByDay||{})[d]||0;
  $('fcTodaySess').textContent=(currentUser?.focusSess||{})[d]||0;
  $('fcDurs').innerHTML=['focus','short','long'].map(m=>`<div class="fc-dur"><span>${FC_LABEL[m]}</span><div class="fc-step"><button type="button" data-m="${m}" data-d="-1" aria-label="Less">−</button><b data-no-i18n>${fc.dur[m]}</b><em>min</em><button type="button" data-m="${m}" data-d="1" aria-label="More">+</button></div></div>`).join('');
  fcPaint();
}
$('fcStart').addEventListener('click',fcToggle);
$('fcReset').addEventListener('click',()=>{ fc.running=false; fc.remaining=fcTotal(); fcSave(); fcRender(); });
$('fcSkip').addEventListener('click',()=>fcNext(false));
$('fcModes').addEventListener('click',e=>{ const b=e.target.closest('button[data-m]'); if(b&&b.dataset.m!==fc.mode) fcSetMode(b.dataset.m); });
$('fcTaskList').addEventListener('click',e=>{
  const r=e.target.closest('.fc-trow'); if(!r) return;
  const same=fc.taskId===r.dataset.id&&(fc.taskGid||'')===r.dataset.gid;
  fc.taskId=same?null:r.dataset.id; fc.taskGid=same?null:(r.dataset.gid||null); fcSave(); fcRender();
});
$('fcTaskLine').addEventListener('click',async e=>{
  if(!e.target.closest('[data-act="done"]')) return;
  const tk=findAnyTask(fc.taskId,fc.taskGid); if(!tk) return;
  fc.taskId=null; fc.taskGid=null; fcSave();
  try{ await setTaskDone(tk,true); showToast('soon',ICONS.checkCircle,t('Completed'),tk.title); }catch(err){ console.error(err); }
  fcRender();
});
$('fcDurs').addEventListener('click',e=>{
  const b=e.target.closest('button[data-m]'); if(!b) return;
  const m=b.dataset.m, v=Math.min(FC_MAX[m],Math.max(1,fc.dur[m]+(+b.dataset.d)*(m==='focus'?5:1)));
  const untouched=!fc.running&&fc.remaining===fcTotal();
  fc.dur[m]=m==='focus'&&v>1&&v%5?Math.round(v/5)*5||1:v;
  if(m===fc.mode&&untouched) fc.remaining=fcTotal();
  fcSave(); fcRender();
});
document.addEventListener('keydown',e=>{
  if(currentPage!=='focus'||e.code!=='Space'||e.target.closest('input,textarea,[contenteditable="true"],button,.overlay.open')) return;
  e.preventDefault(); fcToggle();
});
setInterval(()=>{ if(fc.running&&fcLeft()<=0){ fc.running=false; fcFinish(); } else fcPaint(); },250);

// ══════════════════════════════════
//  STATISTICS
// ══════════════════════════════════
function doneISO(x){ if(!x.completed) return null; const ts=x.completedAt||x.createdAt; return ts?lISO(new Date(ts)):null; }
function renderStatsPage(){
  if(!currentUser) return;
  const all=getAllMyTasks();
  const byDay={}; all.forEach(x=>{ const d=doneISO(x); if(d) byDay[d]=(byDay[d]||0)+1; });
  const now=new Date(); now.setHours(0,0,0,0);
  const ago=k=>{ const d=new Date(now); d.setDate(d.getDate()-k); return d; };
  const cnt=k=>byDay[lISO(ago(k))]||0;
  // streaks
  let streak=0, k=cnt(0)?0:1; while(cnt(k)){ streak++; k++; }
  let best=0, run=0, prev=null;
  Object.keys(byDay).sort().forEach(d=>{ const dt=new Date(d+'T00:00:00'); run=prev&&Math.round((dt-prev)/864e5)===1?run+1:1; best=Math.max(best,run); prev=dt; });
  animNum($('stStreak'),streak,'',900);
  $('stStreakU').textContent=streak===1?'day':'days';
  $('stBest').textContent=streak||best?`Best: ${best} day${best!==1?'s':''}`:'Complete a task today to start a streak';
  const dow=(now.getDay()+6)%7;
  // this week Mon..Sun, one square per day
  $('stStreakWeek').innerHTML=[0,1,2,3,4,5,6].map(i=>{
    const d=ago(dow-i), fut=i>dow, on=!fut&&byDay[lISO(d)];
    return `<span class="${on?'on':''}${i===dow?' today':''}${fut?' fut':''}" style="--j:${i}"><i>${on?CHECK_SVG:''}</i>${d.toLocaleDateString(LOC(),{weekday:'narrow'})}</span>`;
  }).join('');
  // this week vs last week (Mon-based)
  let wk=0, lw=0; for(let i=0;i<=dow;i++) wk+=cnt(i); for(let i=dow+1;i<=dow+7;i++) lw+=cnt(i);
  animNum($('stWeek'),wk,'',900);
  const diff=wk-lw, wd=$('stWeekDelta');
  wd.textContent=diff===0?'=':(diff>0?'+':'−')+Math.abs(diff);
  wd.className='st-pill '+(diff>0?'up':diff<0?'down':'');
  const mx=Math.max(1,wk,lw);
  $('stCmp').innerHTML=[['This week',wk,'cur'],['Last week',lw,'']].map(([l,v,c])=>`<div class="st-cmp-row ${c}"><span>${l}</span><div class="trk"><i style="width:${v/mx*100}%"></i></div><b>${v}</b></div>`).join('');
  // completion rate
  const done=all.filter(x=>x.completed).length, rate=all.length?Math.round(done/all.length*100):0;
  animNum($('stRate'),rate,'',900);
  $('stRateSub').textContent=`${done} of ${all.length} tasks`;
  const RC=2*Math.PI*26, ra=$('stRateArc'); ra.style.strokeDasharray=RC; ra.style.strokeDashoffset=RC*(1-rate/100);
  // focus this week
  const fb=currentUser.focusByDay||{}, fs=currentUser.focusSess||{};
  let fm=0, fsn=0; const fdW=[];
  for(let i=0;i<7;i++){ const d=lISO(ago(dow-i)); const v=i<=dow?(fb[d]||0):0; fdW.push(v); if(i<=dow){ fm+=v; fsn+=fs[d]||0; } }
  if(fm>=60){ $('stFocus').dataset.val=fm; $('stFocus').textContent=`${Math.floor(fm/60)}${LOC()==='bg-BG'?'ч':'h'} ${fm%60}`; }
  else animNum($('stFocus'),fm,'',900);
  const fmx=Math.max(1,...fdW);
  $('stFocusMini').innerHTML=fdW.map((v,i)=>`<i class="${v?'has':''}${i===dow?' cur':''}${i>dow?' fut':''}" style="--j:${i};height:${v?Math.max(14,v/fmx*100):10}%" title="${v} min"></i>`).join('');
  $('stFocusSub').textContent=`${fsn} session${fsn!==1?'s':''}`;
  // heatmap: 20 weeks
  const W=20, start=ago(dow+7*(W-1));
  let cells='', months='', lastM=-1, total=0;
  for(let w=0;w<W;w++){
    const colStart=new Date(start); colStart.setDate(start.getDate()+w*7);
    const mo=colStart.getMonth();
    months+=`<span>${mo!==lastM?(LOC()==='bg-BG'?['яну','фев','мар','апр','май','юни','юли','авг','сеп','окт','ное','дек'][mo]:MONTHS[mo].slice(0,3)):''}</span>`; lastM=mo;
    for(let r=0;r<7;r++){
      const d=new Date(colStart); d.setDate(colStart.getDate()+r);
      if(d>now){ cells+=`<i class="fut"></i>`; continue; }
      const n=byDay[lISO(d)]||0; total+=n;
      const lv=n===0?0:n===1?1:n===2?2:n<=4?3:4;
      cells+=`<i class="l${lv}" style="--c:${w}" title="${t(`${n} task${n!==1?'s':''}`)} · ${d.toLocaleDateString(LOC(),{day:'numeric',month:'short'})}"></i>`;
    }
  }
  $('stHeat').innerHTML=cells; $('stHeatMonths').innerHTML=months;
  $('stHeatNote').textContent=`${total} task${total!==1?'s':''} completed`;
  // bars helper
  const bars=(rows,cur)=>{ const mx=Math.max(1,...rows.map(r=>r.v));
    return rows.map((r,j)=>`<div class="st-bar${j===cur?' cur':''}" style="--j:${j}"><span class="v">${r.v||''}</span><div class="trk"><i style="height:${r.v?Math.max(6,r.v/mx*100):0}%"></i></div><span class="l">${r.l}</span></div>`).join(''); };
  const weeks=[]; for(let w=7;w>=0;w--){ const s=ago(dow+7*w); let v=0; for(let i=0;i<7;i++){ const d=new Date(s); d.setDate(s.getDate()+i); v+=byDay[lISO(d)]||0; } weeks.push({v,l:s.toLocaleDateString(LOC(),{day:'numeric',month:'short'})}); }
  $('stWeeks').innerHTML=bars(weeks,7);
  const fdays=[]; for(let i=6;i>=0;i--){ const d=ago(i); fdays.push({v:fb[lISO(d)]||0,l:d.toLocaleDateString(LOC(),{weekday:'short'})}); }
  $('stFocusDays').innerHTML=bars(fdays,6);
  // breakdowns
  const row=(label,cls,d,n)=>`<div class="st-row"><div class="st-row-h"><span><i class="${cls}"></i>${label}</span><b data-no-i18n>${d}/${n}</b></div><div class="st-trk"><i class="${cls}" style="width:${n?d/n*100:0}%"></i></div></div>`;
  $('stPrio').innerHTML=[['high','High','c'],['medium','Medium','a'],['low','Low','t']].map(([p,l,c])=>{ const a=all.filter(x=>x.priority===p); return row(l,c,a.filter(x=>x.completed).length,a.length); }).join('');
  const per=all.filter(x=>!x._groupId), grp=all.filter(x=>x._groupId);
  $('stSplit').innerHTML=row('Personal','c',per.filter(x=>x.completed).length,per.length)+row('Groups','v',grp.filter(x=>x.completed).length,grp.length);
}


// ══════════════════════════════════
//  ORIGIN-AWARE POPOVERS
//  When a menu opens, its transform-origin is set to the centre of the button
//  that opened it, so it grows out of that button. Flips upward near the bottom edge.
// ══════════════════════════════════
const POPS=[['task-actions-wrap','.more-menu','.more-btn'],['cs-wrap','.cs-panel','.cs-trigger'],['notif-wrap','.notif-panel','#notifBell']];
function placePop(wrap,panel,trig){
  if(!panel||!trig) return;
  const canFlip=!wrap.classList.contains('notif-wrap');
  panel.classList.remove('up');
  const tr=trig.getBoundingClientRect(), wr=wrap.getBoundingClientRect();
  const h=panel.offsetHeight, below=innerHeight-tr.bottom, above=tr.top;
  if(canFlip&&h+20>below&&above>below) panel.classList.add('up');
  const ox=tr.left-wr.left+tr.width/2-panel.offsetLeft;
  const oy=tr.top-wr.top+tr.height/2-panel.offsetTop;
  panel.style.transformOrigin=`${Math.round(ox)}px ${Math.round(oy)}px`;
}
new MutationObserver(ms=>{
  for(const m of ms){
    const w=m.target;
    if(!w.classList||!w.classList.contains('open')||(m.oldValue||'').split(/\s+/).includes('open')) continue;
    const def=POPS.find(([c])=>w.classList.contains(c));
    if(def) placePop(w,w.querySelector(def[1]),w.querySelector(def[2]));
  }
}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['class'],attributeOldValue:true});
initTheme();
})();
