/* Ledger i18n — English (default) / Bulgarian.
   Translates static + dynamically rendered UI by watching the DOM, so the app code stays in English. */
(function(){
'use strict';
const DICT = {
// auth
'task manager':'мениджър на задачи','Sign in':'Вход','Create account':'Създай акаунт','Username':'Потребителско име','Password':'Парола','Email':'Имейл',
'Enter your username':'Въведи потребителско име','Enter your password':'Въведи парола','Choose a username':'Избери потребителско име','your@email.com':'твоят@имейл.com','Min. 6 characters':'Мин. 6 символа',
'Sign out':'Изход','Please fill all fields.':'Моля, попълни всички полета.','Invalid username or password.':'Грешно потребителско име или парола.',
'Password must be at least 6 characters.':'Паролата трябва да е поне 6 символа.','Username can only contain letters, numbers and underscores.':'Потребителското име може да съдържа само букви, цифри и долна черта.',
'Username already taken.':'Потребителското име е заето.','Registration failed.':'Регистрацията не успя.',
'Show password':'Покажи паролата','Hide password':'Скрий паролата',
'Email':'Имейл','Email or username':'Имейл или потребителско име','Enter your email or username':'Въведи имейл или потребителско име','Forgot password?':'Забравена парола?','Reset password':'Възстановяване на парола',
"Enter the email you registered with and we'll send you a link to set a new password.":'Въведи имейла, с който си се регистрирал, и ще ти изпратим линк за нова парола.',
'Accounts created before this update: first sign in with your username and password, then confirm the verification email we send you. After that, password reset works.':'Акаунти, създадени преди тази промяна: първо влез с потребителско име и парола и потвърди писмото, което ти изпращаме. След това възстановяването на парола работи.',
'Send reset link':'Изпрати линк','← Back to sign in':'← Назад към вход','Back to sign in':'Назад към вход','Error':'Грешка','Coming up · next 7 days':'Предстоящи · следващите 7 дни',"You don't have permission to save this task":'Нямаш право да запазиш тази задача','Could not save the task. Try again.':'Задачата не можа да се запази. Опитай пак.','Check your inbox':'Провери пощата си',"If an account exists for this email, we've sent a reset link to":'Ако има акаунт с този имейл, изпратихме линк за възстановяване на',"Can't see it? Look in your spam folder.":'Не го виждаш? Провери в спама.','Invalid email or password.':'Грешен имейл или парола.','Enter a valid email.':'Въведи валиден имейл.',
'If an account exists for this email, a reset link has been sent. Check your inbox (and spam).':'Ако има акаунт с този имейл, изпратихме линк за възстановяване. Провери пощата си (и спама).',
'Too many attempts. Try again later.':'Твърде много опити. Опитай по-късно.','Could not send the email. Try again.':'Неуспешно изпращане. Опитай пак.','This email is already registered.':'Този имейл вече е регистриран.','Check your email':'Провери имейла си',
// nav
'Tools':'Инструменти','Focus':'Фокус','Statistics':'Статистика','All':'Всички','Personal':'Лични','Group':'Група',
'Add task for this day':'Добави задача за този ден','No tasks':'Няма задачи','Nothing planned for this day.':'Нищо не е планирано за този ден.','Complete':'Изпълни','Previous month':'Предишен месец','Next month':'Следващ месец',
'Short break':'Кратка почивка','Long break':'Дълга почивка','Break':'Почивка','Start':'Старт','Pause':'Пауза','Resume':'Продължи','Reset':'Нулирай','Skip':'Пропусни',
'Working on':'Работиш по','Mark done':'Готово','Pick a task to work on (optional)':'Избери задача, по която да работиш (по желание)','minutes focused':'минути фокус','sessions':'сесии','Work on':'Работи по','Durations':'Продължителност','min':'мин','Less':'По-малко','More':'Повече','No pending tasks.':'Няма чакащи задачи.',
'Session done — time for a break':'Сесията приключи — време за почивка','Break over':'Почивката свърши','Ready for the next focus session?':'Готов ли си за следващата сесия?',
'day':'ден','days':'дни','Current streak':'Поредни дни','Done this week':'Изпълнени тази седмица','Completion rate':'Процент изпълнени','Focus this week':'Фокус тази седмица',
'Activity · last 20 weeks':'Активност · последните 20 седмици','Completed per week':'Изпълнени по седмици','Focus · last 7 days':'Фокус · последните 7 дни','By priority':'По приоритет','Personal vs groups':'Лични и групови','Same as last week':'Колкото миналата седмица','This week':'Тази седмица','Last week':'Миналата седмица','Complete a task today to start a streak':'Изпълни задача днес, за да започнеш поредица','vs last week':'спрямо миналата седмица',
'Menu':'Меню','Overview':'Общ преглед','My Tasks':'Моите задачи','Groups':'Групи','My Groups':'Моите групи','My groups':'Моите групи','No groups yet':'Още няма групи',
'Dark mode':'Тъмна тема','Light mode':'Светла тема','Notifications':'Известия','Clear all':'Изчисти всички',
// overview
'Needs attention':'Изискват внимание','Total tasks':'Общо задачи','Total Tasks':'Общо задачи','Completed':'Изпълнени','Pending':'Чакащи','Overdue':'Просрочени','Progress':'Напредък',
'Nothing overdue or due today.':'Няма просрочени или за днес.','No tasks due in the next 7 days.':'Няма задачи за следващите 7 дни.','You are not in any group yet.':'Още не си в нито една група.',
'All caught up — nothing pending.':'Всичко е свършено — няма чакащи задачи.','No tasks yet. Create your first one from My Tasks.':'Още няма задачи. Създай първата от „Моите задачи“.',
'Next 7 days':'Следващите 7 дни','Pending by priority':'Чакащи по приоритет','Top categories':'Топ категории','No categories yet.':'Още няма категории.','Nothing pending.':'Няма чакащи.',
'Quick add a task — press Enter':'Бързо добавяне на задача — натисни Enter','Add':'Добави',
// filters / tasks
'Search tasks…':'Търсене на задачи…','All categories':'Всички категории','All priorities':'Всички приоритети','High':'Висок','Medium':'Среден','Low':'Нисък',
'All status':'Всички статуси','Due date':'Краен срок','Priority':'Приоритет','List':'Списък','Grid':'Мрежа','Calendar':'Календар','Add task':'Добави задача',
'No tasks found':'Няма намерени задачи','Try adjusting filters or add a new task.':'Опитай с други филтри или добави нова задача.','Edit':'Редактирай','Delete':'Изтрий',
'Today':'Днес','Tomorrow':'Утре','Yesterday':'Вчера','No date':'Без дата','No due date':'Без краен срок','Clear':'Изчисти',
'Mon':'Пон','Tue':'Вт','Wed':'Ср','Thu':'Чет','Fri':'Пет','Sat':'Съб','Sun':'Нед',
// task modal
'New task':'Нова задача','Edit task':'Редактиране на задача','Title':'Заглавие','Description':'Описание','Category':'Категория','Assign to':'Възложи на','Unassigned':'Неназначена','All Members':'Всички членове',
'What needs to be done?':'Какво трябва да се свърши?','Add details (optional)':'Добави подробности (по избор)','e.g. Work':'напр. Работа','Cancel':'Отказ','Save task':'Запази задачата','Save changes':'Запази промените',
// groups
'Group Chat':'Групов чат','Group chat':'Групов чат','Search group tasks…':'Търсене в груповите задачи…','Message…':'Съобщение…','No messages yet. Start the conversation!':'Още няма съобщения. Започни разговора!',
'No group tasks yet':'Още няма групови задачи','Add the first task for this group.':'Добави първата задача за групата.','Create group':'Създай група','Create new group':'Създай нова група','Group name':'Име на групата','Icon':'Икона',
'e.g. Design Team':'напр. Дизайн екип','What is this group about?':'За какво е тази група?','Invite to group':'Покани в групата','Enter username to invite':'Въведи потребителско име за покана','Send invite':'Изпрати покана',
'Join a group':'Влез в група','Group code':'Код на групата','Paste the group code here':'Постави кода на групата тук','Join group':'Влез в групата','Delete group':'Изтрий групата','Leave group':'Напусни групата',
'Anyone with this code can join the group':'Всеки с този код може да влезе в групата','Copy this group code:':'Копирай кода на групата:','Copied':'Копирано','Group code copied — share it so others can join':'Кодът е копиран — сподели го, за да се присъединят други',
'Enter a username.':'Въведи потребителско име.','User not found.':'Потребителят не е намерен.',"You're already in this group.":'Вече си в тази група.','User is already a member.':'Потребителят вече е член.','Invited':'Поканен',
'Enter a group code.':'Въведи код на групата.','Group not found.':'Групата не е намерена.','Could not join this group.':'Неуспешно присъединяване към групата.',
'Write a comment...':'Напиши коментар...','Post':'Публикувай','Comments':'Коментари','Task completed — comments are closed.':'Задачата е изпълнена — коментарите са затворени.','User':'Потребител','Unknown':'Неизвестен',
// notifications
'Due today':'За днес','Due Today':'За днес','Due tomorrow':'За утре','Due Tomorrow':'За утре',
'Online':'На линия','Offline':'Извън линия','Last seen just now':'Последно на линия: току-що',"Show when I'm online":'Показвай, когато съм на линия',
// profile
'My Profile':'Моят профил','Upload photo':'Качи снимка','Display Name':'Име за показване','Your display name':'Твоето име','Bio':'За мен','A short bio about yourself…':'Кратко описание за теб…',
'Current Password':'Текуща парола','New Password':'Нова парола','Confirm New Password':'Потвърди новата парола','Change Password':'Смяна на парола','Enter current password':'Въведи текущата парола','Repeat new password':'Повтори новата парола',
'Please enter your current password.':'Моля, въведи текущата парола.','Please enter a new password.':'Моля, въведи нова парола.','New password must be at least 6 characters.':'Новата парола трябва да е поне 6 символа.',
'Passwords do not match.':'Паролите не съвпадат.','✓ Password updated successfully.':'✓ Паролата е сменена успешно.','Current password is incorrect.':'Текущата парола е грешна.','Failed to update password.':'Неуспешна смяна на паролата.'
};
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const MON_BG=['януари','февруари','март','април','май','юни','юли','август','септември','октомври','ноември','декември'];
const cap=s=>s[0].toUpperCase()+s.slice(1);
const pl=(n,one,many)=>n===1?one:many;
const PATTERNS=[
 [/^Best: (\d+) days?$/,(m)=>`Най-добро: ${m[1]} ${pl(+m[1],'ден','дни')}`],
 [/^([+-]\d+) vs last week$/,(m)=>`${m[1]} спрямо миналата седмица`],
 [/^(\d+) of (\d+) tasks$/,(m)=>`${m[1]} от ${m[2]} задачи`],
 [/^(\d+) sessions?$/,(m)=>`${m[1]} ${pl(+m[1],'сесия','сесии')}`],
 [/^(\d+) tasks? completed$/,(m)=>`${m[1]} ${pl(+m[1],'изпълнена задача','изпълнени задачи')}`],
 [/^Confirm (.+) to enable password reset and email sign-in$/,(m)=>`Потвърди ${m[1]}, за да включиш възстановяване на парола и вход с имейл`],
 [/^Last seen (\d+) min ago$/,(m)=>`Последно на линия: преди ${m[1]} мин`],
 [/^Last seen today at (.+)$/,(m)=>`Последно на линия: днес в ${m[1]}`],
 [/^Last seen yesterday at (.+)$/,(m)=>`Последно на линия: вчера в ${m[1]}`],
 [/^Last seen (.+)$/,(m)=>`Последно на линия: ${m[1]}`],
 [/^(\d+) members?$/,(m)=>`${m[1]} ${pl(+m[1],'член','членове')}`],
 [/^(\d+) tasks?$/,(m)=>`${m[1]} ${pl(+m[1],'задача','задачи')}`],
 [/^(\d+) tasks? · (\d+) done · (\d+) members?$/,(m)=>`${m[1]} ${pl(+m[1],'задача','задачи')} · ${m[2]} изпълнени · ${m[3]} ${pl(+m[3],'член','членове')}`],
 [/^Comments \((\d+)\)$/,(m)=>`Коментари (${m[1]})`],
 [/^(Good morning|Good afternoon|Good evening), (.+)$/,(m)=>({'Good morning':'Добро утро','Good afternoon':'Добър ден','Good evening':'Добър вечер'}[m[1]])+', '+m[2]],
 [/^You have (\d+) pending tasks?(?:, (\d+) due today)?(?: and (\d+) overdue)?\.$/,(m)=>`Имаш ${m[1]} ${pl(+m[1],'чакаща задача','чакащи задачи')}`+(m[2]?`, ${m[2]} за днес`:'')+(m[3]?` и ${m[3]} просрочени`:'')+'.'],
 [/^(January|February|March|April|May|June|July|August|September|October|November|December) (\d{4})$/,(m)=>cap(MON_BG[MON.indexOf(m[1])])+' '+m[2]],
 [/^(.+) added to (.+)$/,(m)=>`${m[1]} е добавен в ${m[2]}`],
 [/^Delete group "(.*)"\? This cannot be undone\.$/,(m)=>`Да изтрия ли групата „${m[1]}“? Това не може да бъде върнато.`],
 [/^Leave group "(.*)"\?$/,(m)=>`Да напуснеш ли групата „${m[1]}“?`],
];
function tr(str){
  if(lang!=='bg'||typeof str!=='string') return str;
  const m=str.match(/^(\s*)([\s\S]*?)(\s*)$/); const core=m[2];
  if(!core) return str;
  let out=DICT[core];
  if(out===undefined){ for(const [re,fn] of PATTERNS){ const x=core.match(re); if(x){ out=fn(x); break; } } }
  return out===undefined?str:m[1]+out+m[3];
}
let lang='en';
try{ lang=localStorage.getItem('lr-lang')==='bg'?'bg':'en'; }catch(e){}

const SKIP='script,style,textarea,input,[data-no-i18n],.pc-chip,.pc-row-title,.pc-src.g,.fc-task-name,.task-title,.task-desc-preview,.ov-title,.cmt-text,.bubble,.user-name,.user-email,.chip.cat,.group-card-name,.ov-group b,.group-nav-item span,.cmt-head b,.member-avatar,[contenteditable]';
const ATTRS=['placeholder','title','aria-label'];
const textOrig=new WeakMap(), textSet=new WeakMap();
let busy=false;

function doText(node){
  const p=node.parentElement; if(!p||p.closest(SKIP)) return;
  const cur=node.data;
  if(textSet.has(node)&&textSet.get(node)===cur) return;     // our own output
  if(lang==='bg'){ const t=tr(cur); if(t!==cur){ textOrig.set(node,cur); textSet.set(node,t); node.data=t; } }
}
function doAttrs(el){
  if(!el.getAttribute||el.closest&&el.closest('[data-no-i18n]')) return;
  for(const a of ATTRS){
    const v=el.getAttribute(a); if(v===null) continue;
    const k='data-i18n-'+a, set=el.getAttribute(k+'-set');
    if(set!==null&&set===v) continue;
    if(lang==='bg'){ const t=tr(v); if(t!==v){ el.setAttribute(k,v); el.setAttribute(k+'-set',t); el.setAttribute(a,t); } }
  }
}
function walk(root){
  if(root.nodeType===3){ doText(root); return; }
  if(root.nodeType!==1) return;
  doAttrs(root);
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);
  let n; while((n=w.nextNode())){ n.nodeType===3?doText(n):doAttrs(n); }
}
function restore(){
  const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);
  let n; while((n=w.nextNode())){
    if(n.nodeType===3){ if(textOrig.has(n)&&textSet.get(n)===n.data){ n.data=textOrig.get(n); textSet.delete(n); textOrig.delete(n);} }
    else for(const a of ATTRS){ const k='data-i18n-'+a; if(n.hasAttribute(k)){ if(n.getAttribute(a)===n.getAttribute(k+'-set')) n.setAttribute(a,n.getAttribute(k)); n.removeAttribute(k); n.removeAttribute(k+'-set'); } }
  }
}
const obs=new MutationObserver(muts=>{
  if(busy||lang!=='bg') return; busy=true;
  try{ for(const m of muts){
    if(m.type==='childList') m.addedNodes.forEach(walk);
    else if(m.type==='characterData') doText(m.target);
    else if(m.type==='attributes') doAttrs(m.target);
  } }finally{ obs.takeRecords(); busy=false; }
});
function setLang(l){
  lang=l==='bg'?'bg':'en';
  try{ localStorage.setItem('lr-lang',lang); }catch(e){}
  document.documentElement.lang=lang;
  busy=true;
  try{ if(lang==='bg') walk(document.body); else restore(); }finally{ obs.takeRecords(); busy=false; }
  document.querySelectorAll('.lang-sw button').forEach(b=>b.classList.toggle('active',b.dataset.lang===lang));
  document.dispatchEvent(new CustomEvent('langchange',{detail:lang}));
}
window.t=tr;
window.LOC=()=>lang==='bg'?'bg-BG':'en-US';
window.setLang=setLang;
window.getLang=()=>lang;
function init(){
  obs.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTRS});
  document.addEventListener('click',e=>{ const b=e.target.closest('.lang-sw button'); if(b) setLang(b.dataset.lang); });
  setLang(lang);
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
