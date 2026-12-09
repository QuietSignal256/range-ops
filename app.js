const $=id=>document.getElementById(id);
let courses=[],activeCourse=null,returnTo='home';
const sections=['home','courseList','courseDetail','stageDetail','timerView'];
function show(id){sections.forEach(x=>$(x).classList.toggle('hidden',x!==id));window.scrollTo(0,0)}
$('courses').addEventListener('click',()=>show('courseList'));
$('timer').addEventListener('click',()=>{returnTo='home';show('timerView')});
document.querySelector('[data-home]').addEventListener('click',()=>show('home'));
$('backCourses').addEventListener('click',()=>show('courseList'));
$('backFromTimer').addEventListener('click',()=>show(returnTo));
$('backStage').addEventListener('click',()=>show('courseDetail'));
function renderCourses(){const root=$('courseButtons');root.replaceChildren();courses.forEach(c=>{const b=document.createElement('button');b.type='button';b.className='tile';const span=document.createElement('span'),title=document.createElement('b'),sub=document.createElement('small');title.textContent=c.name;sub.textContent=c.rounds+' · '+c.standard;span.append(title,sub);b.append(document.createTextNode('📋 '),span,document.createTextNode(' ›'));b.addEventListener('click',()=>openCourse(c));root.append(b)})}
function openCourse(c){activeCourse=c;$('courseTitle').textContent=c.name;$('courseMeta').textContent=c.rounds;$('courseStandard').textContent=c.standard;renderStages();show('courseDetail')}
function renderStages(){const root=$('stages');root.replaceChildren();(activeCourse.stages||[]).forEach((item,i)=>{const b=document.createElement('button');b.type='button';b.className='tile';const span=document.createElement('span'),title=document.createElement('b'),sub=document.createElement('small');title.textContent=item.title||'Stage '+(i+1);sub.textContent=item.description?'Open stage briefing':'Briefing not yet added';span.append(title,sub);b.append(document.createTextNode('📋 '),span,document.createTextNode(' ›'));b.addEventListener('click',()=>openStage(item,i));root.append(b)})}
function openStage(item,i){stageTimerReset();$('stageHeading').textContent=item.title||'Stage '+(i+1);$('stageTitleDisplay').textContent=item.title||'Stage '+(i+1);$('stageDescriptionDisplay').textContent=item.description||'Briefing details have not been added yet.';show('stageDetail')}
$('openTimer').addEventListener('click',()=>{returnTo='courseDetail';show('timerView')});
async function loadCourseData(){try{const response=await fetch('./stages.json',{cache:'no-store'});if(!response.ok)throw new Error('Unable to load stage data');courses=await response.json();renderCourses()}catch(e){$('status').textContent='Stage data unavailable';$('courseButtons').textContent='Could not load stages.json.'}}
loadCourseData();

const TIMER_PRESETS=[60,35,25,8,5];

let stageTimerRunning=false,stageTimerRemaining=60000,stageTimerStarted=0,stageTimerFrame=0;
function stageTimerStatus(value){$('stageTimerStatus').textContent=value;$('stageTimerStatus').dataset.state=value.toLowerCase()}
function stageTimerDraw(){const remaining=Math.max(0,stageTimerRemaining-(stageTimerRunning?(performance.now()-stageTimerStarted):0));const total=Math.ceil(remaining/1000);$('stageClockDisplay').textContent=String(Math.floor(total/60)).padStart(2,'0')+':'+String(total%60).padStart(2,'0');if(stageTimerRunning&&remaining<=0){stageTimerRunning=false;stageTimerRemaining=0;$('stageTimerStart').textContent='Start';stageTimerStatus('Complete');return}if(stageTimerRunning)stageTimerFrame=requestAnimationFrame(stageTimerDraw)}
function stageTimerSet(seconds){stageTimerRunning=false;cancelAnimationFrame(stageTimerFrame);stageTimerRemaining=seconds*1000;$('stageMinutes').value=String(Math.floor(seconds/60));$('stageSeconds').value=String(seconds%60);$('stageTimerStart').textContent='Start';stageTimerStatus('Ready');stageTimerDraw()}
function stageTimerReset(){stageTimerSet(60)}
$('stageTimerStart').addEventListener('click',()=>{if(stageTimerRunning){stageTimerRemaining=Math.max(0,stageTimerRemaining-(performance.now()-stageTimerStarted));stageTimerRunning=false;cancelAnimationFrame(stageTimerFrame);$('stageTimerStart').textContent='Resume';stageTimerStatus('Paused');stageTimerDraw()}else{if(stageTimerRemaining<=0)stageTimerReset();stageTimerStarted=performance.now();stageTimerRunning=true;$('stageTimerStart').textContent='Pause';stageTimerStatus('Running');stageTimerDraw()}});
$('stageTimerReset').addEventListener('click',stageTimerReset);

let standaloneRunning=false,standaloneRemaining=60000,standaloneStarted=0,standaloneFrame=0;
function standaloneStatus(value){$('standaloneTimerStatus').textContent=value;$('standaloneTimerStatus').dataset.state=value.toLowerCase()}
function standaloneDraw(){const remaining=Math.max(0,standaloneRemaining-(standaloneRunning?(performance.now()-standaloneStarted):0));const total=Math.ceil(remaining/1000);$('standaloneDisplay').textContent=String(Math.floor(total/60)).padStart(2,'0')+':'+String(total%60).padStart(2,'0');if(standaloneRunning&&remaining<=0){standaloneRunning=false;standaloneRemaining=0;$('standaloneTimerStart').textContent='Start';standaloneStatus('Complete');return}if(standaloneRunning)standaloneFrame=requestAnimationFrame(standaloneDraw)}
function standaloneSet(seconds){standaloneRunning=false;cancelAnimationFrame(standaloneFrame);standaloneRemaining=seconds*1000;$('standaloneTimerStart').textContent='Start';standaloneStatus('Ready');standaloneDraw()}
function standaloneReset(){standaloneSet(60)}
$('standaloneTimerStart').addEventListener('click',()=>{if(standaloneRunning){standaloneRemaining=Math.max(0,standaloneRemaining-(performance.now()-standaloneStarted));standaloneRunning=false;cancelAnimationFrame(standaloneFrame);$('standaloneTimerStart').textContent='Resume';standaloneStatus('Paused');standaloneDraw()}else{if(standaloneRemaining<=0)standaloneReset();standaloneStarted=performance.now();standaloneRunning=true;$('standaloneTimerStart').textContent='Pause';standaloneStatus('Running');standaloneDraw()}});
$('standaloneTimerReset').addEventListener('click',standaloneReset);

const stagePresets=$('stagePresets'),standalonePresets=$('standalonePresets');
TIMER_PRESETS.forEach(seconds=>{const stageButton=document.createElement('button');stageButton.type='button';stageButton.className='preset';stageButton.textContent=seconds+'s';stageButton.addEventListener('click',()=>stageTimerSet(seconds));stagePresets.append(stageButton);const standaloneButton=document.createElement('button');standaloneButton.type='button';standaloneButton.className='preset';standaloneButton.textContent=seconds+'s';standaloneButton.addEventListener('click',()=>standaloneSet(seconds));standalonePresets.append(standaloneButton)});
$('stageMinutes').addEventListener('change',()=>stageTimerSet(Math.max(0,Number($('stageMinutes').value)||0)*60+Math.min(59,Math.max(0,Number($('stageSeconds').value)||0))));
$('stageSeconds').addEventListener('change',()=>stageTimerSet(Math.max(0,Number($('stageMinutes').value)||0)*60+Math.min(59,Math.max(0,Number($('stageSeconds').value)||0))));

standaloneSet(60);stageTimerSet(60);
if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js').then(()=>$('status').textContent='Offline ready').catch(()=>$('status').textContent='Browser mode'));