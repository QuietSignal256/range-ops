(() => {
'use strict';
const $=id=>document.getElementById(id), J='rangeOpsTrainingJournal', P='rangeOpsDryFireLessonProgress';
const lessons=[
{id:'grip',title:'Grip & Connection',sub:'Consistency and repeatability',overview:'Explore the role of a consistent, durable grip and the relationship between the hands, the tool, and repeatable performance. Focus on understanding consistency and evaluating it safely.',objectives:['Describe why repeatability matters.','Identify personal indicators of a consistent and comfortable grip.','Record observations without changing several variables at once.'],points:['Consistency is more useful than chasing a single perfect repetition.','Comfort, repeatability, and safe handling should be evaluated together.','Use the journal to record what you notice and what to revisit.'],reflect:'What does a consistent, repeatable grip feel like for you? What changes when you become distracted or fatigued?',video:'dry fire grip consistency training fundamentals'},
{id:'vision',title:'Visual Discipline',sub:'Attention, focus, and information',overview:'Explore visual discipline as the ability to manage attention, recognize relevant information, and honestly evaluate what you observed during practice.',objectives:['Explain the difference between looking and deliberately observing.','Recognize when attention drifts or moves ahead of the task.','Describe what visual information you confirmed during practice.'],points:['Visual attention is a skill that can be reflected on and improved.','Avoid assuming you saw something simply because you expected it.','Record what you actually observed rather than what you intended to observe.'],reflect:'When did your attention feel clear? When did it drift, and what might have contributed?',video:'visual discipline visual attention marksmanship training'},
{id:'trigger',title:'Trigger Control',sub:'Consistency and awareness',overview:'Evaluate trigger control as one part of a larger performance system. This lesson emphasizes awareness, consistency, and recognizing performance patterns without becoming a procedural drill.',objectives:['Explain why consistency matters when evaluating trigger control.','Recognize the difference between intended action and observed result.','Record patterns that may deserve further coaching or review.'],points:['Evaluate process consistency, not just the outcome.','Avoid diagnosing a problem from one repetition.','Use clear observations to guide the next training objective.'],reflect:'What patterns did you notice? What evidence supports your assessment?',video:'trigger control fundamentals marksmanship training'},
{id:'review',title:'Performance Review',sub:'Reflect, connect, and plan',overview:'Bring the lessons together. Review notes, identify recurring themes, and connect dry-fire observations with live-fire sessions using the shared Training Journal.',objectives:['Identify a recurring strength and an area for improvement.','Compare observations across dry-fire and live-fire sessions.','Write one clear next training objective.'],points:['A useful journal entry records observations, not just a score or a feeling.','Look for patterns across multiple sessions.','Choose a next objective that follows from the evidence.'],reflect:'Which observation has repeated across sessions? What would you like to verify in your next practice session?',video:'deliberate practice performance review training journal'}
];
const challenges=[
{title:'Build a training rhythm',detail:'Record three training sessions. Mix dry-fire and live-fire sessions as appropriate.',goal:3,count:e=>e.length},
{title:'Practice reflection',detail:'Save three journal entries with observations and a next training objective.',goal:3,count:e=>e.filter(x=>x.observations.trim()&&x.next.trim()).length},
{title:'Complete the foundations',detail:'Complete all four core Dry Fire Training lessons.',goal:4,count:()=>progress().length},
{title:'Connect dry fire and live fire',detail:'Record a dry-fire and live-fire session for the same skill category.',goal:1,count:e=>{const d=new Set(e.filter(x=>x.type==='Dry Fire').map(x=>x.skill));return e.some(x=>x.type==='Live Fire'&&d.has(x.skill))?1:0}}
];
let activeLesson=null, editing=null;
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch(_){return fallback}}
function entries(){const a=read(J,[]);return Array.isArray(a)?a.filter(x=>x&&typeof x.id==='string'):[]}
function progress(){const a=read(P,[]);return Array.isArray(a)?a:[]}
function saveEntries(a){try{localStorage.setItem(J,JSON.stringify(a));return true}catch(_){alert('Could not save the Training Journal on this device.');return false}}
function today(){const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)}
function openJournal(type,skill){resetForm();if(type)$('journalType').value=type;if(skill)$('journalSkill').value=skill;window.show('trainingJournal')}
function renderLessons(){
const root=$('dryFireLessons');if(!root)return;const done=progress();root.replaceChildren();
lessons.forEach((x,i)=>{const b=document.createElement('button'),wrap=document.createElement('span'),t=document.createElement('b'),s=document.createElement('small'),mark=document.createElement('span');b.type='button';b.className='tile training-lesson-tile';t.textContent=(i+1)+'. '+x.title;s.textContent=x.sub;wrap.append(t,s);mark.className='training-lesson-status';mark.textContent=done.includes(x.id)?'✓':'›';b.append(wrap,mark);b.addEventListener('click',()=>openLesson(x.id));root.append(b)});
const n=lessons.filter(x=>done.includes(x.id)).length;$('dryFireProgressLabel').textContent=n+' of 4 lessons';$('dryFireProgressBar').style.width=(n/4*100)+'%';
const links=$('dryFireVideoLinks');links.replaceChildren();lessons.forEach(x=>{const a=document.createElement('a');a.href='https://www.youtube.com/results?search_query='+encodeURIComponent(x.video);a.textContent=x.title+' video search ↗';a.className='training-text-link';links.append(a)});
}
function openLesson(id){
const x=lessons.find(y=>y.id===id);if(!x)return;activeLesson=id;$('dryFireLessonTitle').textContent=x.title;const root=$('dryFireLessonContent');root.replaceChildren();
function card(title,items){const c=document.createElement('div');c.className='training-resource-card';const h=document.createElement('h3');h.textContent=title;c.append(h);if(Array.isArray(items)){const ul=document.createElement('ul');ul.className='training-bullet-list';items.forEach(v=>{const li=document.createElement('li');li.textContent=v;ul.append(li)});c.append(ul)}else{const p=document.createElement('p');p.textContent=items;c.append(p)}root.append(c)}
card('Overview',x.overview);card('Learning objectives',x.objectives);card('Key takeaways',x.points);const ref=document.createElement('div'),h=document.createElement('strong'),p=document.createElement('p');ref.className='training-reflection';h.textContent='Reflection prompt';p.textContent=x.reflect;ref.append(h,p);root.append(ref);
$('dryFireLessonComplete').textContent=progress().includes(id)?'Mark Lesson Incomplete':'Mark Lesson Complete';window.show('dryFireLesson');
}
function resetForm(){editing=null;$('trainingJournalForm').reset();$('journalDate').value=today();$('journalFormHeading').textContent='Record a training session';$('journalSaveButton').textContent='Save Session';$('journalCancelEdit').hidden=true}
function renderJournal(){
const root=$('trainingJournalEntries');if(!root)return;const filter=$('journalFilter').value,a=entries().filter(x=>filter==='All'||x.type===filter).sort((x,y)=>(y.date||'').localeCompare(x.date||'')||(y.createdAt||0)-(x.createdAt||0));root.replaceChildren();
if(!a.length){const p=document.createElement('p');p.className='muted training-empty';p.textContent='No sessions recorded yet. Add your first dry-fire or live-fire entry above.';root.append(p);return}
a.forEach(x=>{const c=document.createElement('article'),top=document.createElement('div'),meta=document.createElement('div'),type=document.createElement('span'),date=document.createElement('time'),skill=document.createElement('strong');c.className='training-entry-card';top.className='training-entry-top';type.className='training-entry-type';type.textContent=x.type;date.textContent=x.date||'Date not set';meta.append(type,date);skill.textContent=x.skill;top.append(meta,skill);c.append(top);
[['Goal',x.goal],['Observations',x.observations],['What went well',x.wins],['Needs improvement',x.improve],['Next objective',x.next]].forEach(([label,value])=>{if(!value)return;const p=document.createElement('p'),b=document.createElement('b');b.textContent=label+': ';p.append(b,document.createTextNode(value));c.append(p)});
const actions=document.createElement('div'),edit=document.createElement('button'),del=document.createElement('button');actions.className='training-entry-actions';edit.type=del.type='button';edit.className=del.className='secondary';edit.textContent='Edit';del.textContent='Delete';edit.addEventListener('click',()=>editEntry(x));del.addEventListener('click',()=>{if(confirm('Delete this training journal entry?')){saveEntries(entries().filter(y=>y.id!==x.id));renderAll()}});actions.append(edit,del);c.append(actions);root.append(c)});
}
function editEntry(x){editing=x.id;$('journalDate').value=x.date||today();$('journalType').value=x.type;$('journalSkill').value=x.skill;$('journalGoal').value=x.goal||'';$('journalObservations').value=x.observations||'';$('journalWins').value=x.wins||'';$('journalImprove').value=x.improve||'';$('journalNext').value=x.next||'';$('journalFormHeading').textContent='Edit training session';$('journalSaveButton').textContent='Update Session';$('journalCancelEdit').hidden=false;window.show('trainingJournal')}
function saveForm(ev){ev.preventDefault();const x={id:editing||('entry-'+Date.now()+'-'+Math.random().toString(36).slice(2,8)),date:$('journalDate').value,type:$('journalType').value,skill:$('journalSkill').value,goal:$('journalGoal').value.trim(),observations:$('journalObservations').value.trim(),wins:$('journalWins').value.trim(),improve:$('journalImprove').value.trim(),next:$('journalNext').value.trim(),createdAt:Date.now()},old=entries(),next=editing?old.map(y=>y.id===editing?{...y,...x,createdAt:y.createdAt||x.createdAt}:y):[x,...old];if(saveEntries(next)){resetForm();renderAll()}}
function renderChallenges(){const root=$('trainingChallengeList');if(!root)return;const a=entries();root.replaceChildren();challenges.forEach(x=>{const n=x.count(a),c=document.createElement('article'),head=document.createElement('div'),t=document.createElement('strong'),s=document.createElement('span'),p=document.createElement('p'),track=document.createElement('div'),fill=document.createElement('span');c.className='training-challenge-card';head.className='training-challenge-heading';t.textContent=x.title;s.textContent=n>=x.goal?'Complete':n+' / '+x.goal;head.append(t,s);p.textContent=x.detail;track.className='training-progress-track';fill.style.width=Math.min(100,n/x.goal*100)+'%';track.append(fill);c.append(head,p,track);root.append(c)})}
function exportTrainingData(){
const keys=['rangeOpsTrainingJournal','rangeOpsDryFireLessonProgress','rangeBuddyDrillLibrary'];
const data={};
keys.forEach(key=>{try{const raw=localStorage.getItem(key);if(raw!==null)data[key]=JSON.parse(raw)}catch(_){data[key]=localStorage.getItem(key)}});
const drillSessionNotes={},drillPerformanceLogs={};
for(let i=0;i<localStorage.length;i++){
const key=localStorage.key(i);if(!key)continue;
if(key.startsWith('rangeBuddySessionNotes:')){try{drillSessionNotes[key.slice('rangeBuddySessionNotes:'.length)]=JSON.parse(localStorage.getItem(key))}catch(_){drillSessionNotes[key.slice('rangeBuddySessionNotes:'.length)]=localStorage.getItem(key)}}
if(key.startsWith('rangeBuddyPerformanceLog:')){try{drillPerformanceLogs[key.slice('rangeBuddyPerformanceLog:'.length)]=JSON.parse(localStorage.getItem(key))}catch(_){drillPerformanceLogs[key.slice('rangeBuddyPerformanceLog:'.length)]=localStorage.getItem(key)}}
}
const backup={app:'Range Ops',exportedAt:new Date().toISOString(),formatVersion:1,data:{...data,drillSessionNotes,drillPerformanceLogs}};
const blob=new Blob([JSON.stringify(backup,null,2)],{type:'application/json'});
const url=URL.createObjectURL(blob),link=document.createElement('a');
const stamp=today();link.href=url;link.download='range-ops-training-backup-'+stamp+'.json';
document.body.append(link);link.click();link.remove();URL.revokeObjectURL(url);
}
async function importTrainingData(file){
if(!file)return;
let backup;
try{backup=JSON.parse(await file.text())}catch(_){alert('That file is not valid JSON. No data was changed.');return}
if(!backup||backup.app!=='Range Ops'||backup.formatVersion!==1||!backup.data||typeof backup.data!=='object'){alert('This is not a supported Range Ops training backup. No data was changed.');return}
const d=backup.data;
const validArray=(value)=>value===undefined||Array.isArray(value);
const validObject=(value)=>value===undefined||(value&&typeof value==='object'&&!Array.isArray(value));
if(!validArray(d.rangeOpsTrainingJournal)||!validArray(d.rangeOpsDryFireLessonProgress)||!validArray(d.rangeBuddyDrillLibrary)||!validObject(d.drillSessionNotes)||!validObject(d.drillPerformanceLogs)){alert('The backup contains an unexpected data structure. No data was changed.');return}
if(!confirm('Restore this Range Ops backup? This will replace the journal, custom drills, drill notes, performance logs, and lesson progress currently stored on this device. Export your current data first if you want to keep it.'))return;
const managedKeys=['rangeOpsTrainingJournal','rangeOpsDryFireLessonProgress','rangeBuddyDrillLibrary'];
const prefixes=['rangeBuddySessionNotes:','rangeBuddyPerformanceLog:'];
const snapshot={};for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key&&(managedKeys.includes(key)||prefixes.some(prefix=>key.startsWith(prefix))))snapshot[key]=localStorage.getItem(key)}
try{
managedKeys.forEach(key=>localStorage.removeItem(key));
for(let i=localStorage.length-1;i>=0;i--){const key=localStorage.key(i);if(key&&prefixes.some(prefix=>key.startsWith(prefix)))localStorage.removeItem(key)}
localStorage.setItem('rangeOpsTrainingJournal',JSON.stringify(d.rangeOpsTrainingJournal||[]));
localStorage.setItem('rangeOpsDryFireLessonProgress',JSON.stringify(d.rangeOpsDryFireLessonProgress||[]));
localStorage.setItem('rangeBuddyDrillLibrary',JSON.stringify(d.rangeBuddyDrillLibrary||[]));
Object.entries(d.drillSessionNotes||{}).forEach(([id,value])=>{if(typeof id!=='string'||!id||id.includes(':'))throw new Error('Invalid drill session-note identifier.');localStorage.setItem('rangeBuddySessionNotes:'+id,JSON.stringify(value))});
Object.entries(d.drillPerformanceLogs||{}).forEach(([id,value])=>{if(typeof id!=='string'||!id||id.includes(':'))throw new Error('Invalid drill performance-log identifier.');localStorage.setItem('rangeBuddyPerformanceLog:'+id,JSON.stringify(value))});
}catch(error){
for(let i=localStorage.length-1;i>=0;i--){const key=localStorage.key(i);if(key&&(managedKeys.includes(key)||prefixes.some(prefix=>key.startsWith(prefix))))localStorage.removeItem(key)}
Object.entries(snapshot).forEach(([key,value])=>localStorage.setItem(key,value));
alert('The backup could not be restored. Your previous data was preserved. Check available browser storage and try again.');return
}
resetForm();alert('Range Ops training data restored successfully. The app will reload to refresh your restored records.');window.location.reload();
}
function renderAll(){renderLessons();renderJournal();$('liveFireSessionCount').textContent=entries().filter(x=>x.type==='Live Fire').length+' sessions recorded';renderChallenges()}
$('dryFireTrainingLink')?.addEventListener('click',()=>{renderLessons();window.show('dryFireHome')});
$('liveFireTrainingLink')?.addEventListener('click',()=>{renderAll();window.show('liveFireHome')});
$('trainingJournalLink')?.addEventListener('click',()=>openJournal());
$('dryFireJournalLink')?.addEventListener('click',()=>openJournal('Dry Fire'));
$('dryFireChallengesLink')?.addEventListener('click',()=>{renderChallenges();window.show('trainingChallenges')});
$('challengesBack')?.addEventListener('click',()=>window.show('dryFireHome'));
$('challengesJournalLink')?.addEventListener('click',()=>openJournal());
$('liveFireLogSession')?.addEventListener('click',()=>openJournal('Live Fire'));
$('liveFireJournalLink')?.addEventListener('click',()=>openJournal());
$('dryFireLessonBack')?.addEventListener('click',()=>window.show('dryFireHome'));
$('dryFireLessonJournal')?.addEventListener('click',()=>{const x=lessons.find(y=>y.id===activeLesson);openJournal('Dry Fire',x?x.title:undefined)});
$('dryFireLessonComplete')?.addEventListener('click',()=>{if(!activeLesson)return;const a=progress(),b=a.includes(activeLesson)?a.filter(x=>x!==activeLesson):[...a,activeLesson];try{localStorage.setItem(P,JSON.stringify(b))}catch(_){}$('dryFireLessonComplete').textContent=b.includes(activeLesson)?'Mark Lesson Incomplete':'Mark Lesson Complete';renderLessons()});
document.querySelectorAll('[data-live-skill]').forEach(b=>b.addEventListener('click',()=>openJournal('Live Fire',b.dataset.liveSkill)));
$('exportTrainingData')?.addEventListener('click',exportTrainingData);$('importTrainingData')?.addEventListener('click',()=>$('importTrainingBackupFile')?.click());$('importTrainingBackupFile')?.addEventListener('change',async event=>{const file=event.target.files?.[0];try{await importTrainingData(file)}finally{event.target.value=''}});$('trainingJournalForm')?.addEventListener('submit',saveForm);$('journalFilter')?.addEventListener('change',renderJournal);$('journalCancelEdit')?.addEventListener('click',()=>{resetForm();renderJournal()});$('journalDate').value=today();renderAll();
})();