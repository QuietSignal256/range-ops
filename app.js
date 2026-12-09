const $=id=>document.getElementById(id);
let courses=[],activeCourse=null,returnTo='home';
const sections=['home','courseList','courseDetail','stageDetail','timerView'];
const TIMER_PRESETS=[{seconds:60,label:'1 Minute (1:00)'},{seconds:35,label:'35 Seconds (0:35)'},{seconds:25,label:'25 Seconds (0:25)'},{seconds:8,label:'8 Seconds (0:08)'},{seconds:5,label:'5 Seconds (0:05)'}];
function show(id){sections.forEach(x=>$(x).classList.toggle('hidden',x!==id));window.scrollTo(0,0)}
$('courses').addEventListener('click',()=>show('courseList'));
$('timer').addEventListener('click',()=>{returnTo='home';show('timerView')});
document.querySelector('[data-home]').addEventListener('click',()=>show('home'));
$('backCourses').addEventListener('click',()=>show('courseList'));
$('backFromTimer').addEventListener('click',()=>show(returnTo));
$('backStage').addEventListener('click',()=>show('courseDetail'));
function renderCourses(){const root=$('courseButtons');root.replaceChildren();courses.forEach(c=>{const b=document.createElement('button');b.type='button';b.className='tile';const span=document.createElement('span'),title=document.createElement('b'),sub=document.createElement('small');title.textContent=c.name;sub.textContent=c.rounds+' · '+c.standard;span.append(title,sub);b.append(document.createTextNode('🎯 '),span,document.createTextNode(' ›'));b.addEventListener('click',()=>openCourse(c));root.append(b)})}
function openCourse(c){activeCourse=c;$('courseTitle').textContent=c.name;$('courseMeta').textContent=c.rounds;$('courseStandard').textContent=c.standard;renderStages();show('courseDetail')}
function renderStages(){const root=$('stages');root.replaceChildren();(activeCourse.stages||[]).forEach((item,i)=>{const b=document.createElement('button');b.type='button';b.className='tile';const span=document.createElement('span'),title=document.createElement('b'),sub=document.createElement('small');title.textContent=item.title||'Stage '+(i+1);sub.textContent=item.description?'Open stage briefing':'Briefing not yet added';span.append(title,sub);b.append(document.createTextNode('🎯 '),span,document.createTextNode(' ›'));b.addEventListener('click',()=>openStage(item,i));root.append(b)})}
function openStage(item,i){$('stageHeading').textContent=item.title||'Stage '+(i+1);$('stageTitleDisplay').textContent=item.title||'Stage '+(i+1);$('stageDescriptionDisplay').textContent=item.description||'Briefing details have not been added yet. Edit stages.json in the GitHub repository to publish the briefing for everyone.';show('stageDetail')}
$('openTimer').addEventListener('click',()=>{returnTo='courseDetail';show('timerView')});
async function loadCourseData(){try{const response=await fetch('./stages.json',{cache:'no-store'});if(!response.ok)throw new Error('Unable to load stage data');courses=await response.json();renderCourses()}catch(e){$('status').textContent='Stage data unavailable';$('courseButtons').textContent='Could not load stages.json. Please try again after deployment.'}}
loadCourseData();

function formatTime(seconds){return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')}

let audioContext=null;
function playCompletionBeep(){
  try{
    const AudioContext=window.AudioContext||window.webkitAudioContext;
    if(!AudioContext)return;
    audioContext=audioContext||new AudioContext();
    if(audioContext.state==='suspended')audioContext.resume();
    const now=audioContext.currentTime;
    const oscillator=audioContext.createOscillator();
    const gain=audioContext.createGain();
    oscillator.type='sine';
    oscillator.frequency.setValueAtTime(1500,now);
    gain.gain.setValueAtTime(0.3,now);
    oscillator.connect(gain);gain.connect(audioContext.destination);
    oscillator.start(now);oscillator.stop(now+1);
  }catch(error){console.warn('Timer beep could not play',error)}
}

function setupCountdown({display,status,start,reset,presets}){
  let selectedSeconds=60,remainingMs=60000,startedAt=0,running=false,frame=0;
  const presetButtons=[];
  function updateStatus(text){status.textContent=text;status.dataset.state=text.toLowerCase()}
  function draw(){const left=Math.max(0,remainingMs-(running?(performance.now()-startedAt):0));display.textContent=formatTime(Math.ceil(left/1000));if(running&&left<=0){running=false;remainingMs=0;start.textContent='Start';updateStatus('Complete');playCompletionBeep();return}if(running)frame=requestAnimationFrame(draw)}
  function selectPreset(seconds){running=false;cancelAnimationFrame(frame);selectedSeconds=seconds;remainingMs=seconds*1000;startedAt=0;start.textContent='Start';updateStatus('Ready');presetButtons.forEach(button=>{const selected=Number(button.dataset.seconds)===seconds;button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected))});draw()}
  TIMER_PRESETS.forEach(preset=>{const button=document.createElement('button');button.type='button';button.className='preset';button.dataset.seconds=String(preset.seconds);button.textContent=preset.label;button.setAttribute('aria-pressed','false');button.addEventListener('click',()=>selectPreset(preset.seconds));presets.append(button);presetButtons.push(button)});
  const entryForm=document.createElement('form');
  entryForm.setAttribute('aria-label','Enter a custom timer duration');
  entryForm.style.cssText='display:flex;flex-wrap:wrap;align-items:end;justify-content:center;gap:8px;margin:14px 0';
  const field=document.createElement('div');field.style.cssText='display:grid;gap:5px;flex:1 1 150px;max-width:230px;text-align:left';
  const label=document.createElement('label');label.textContent='Custom time (MM:SS)';label.htmlFor=display.id+'-custom-time';label.style.cssText='color:var(--muted);font-size:.8rem';
  const input=document.createElement('input');input.id=display.id+'-custom-time';input.type='text';input.inputMode='numeric';input.autocomplete='off';input.placeholder='MM:SS';input.setAttribute('aria-label','Custom time in minutes and seconds');input.style.cssText='width:100%;min-height:44px;padding:10px 12px;border:1px solid var(--line);border-radius:9px;background:var(--panel);color:var(--text);font:inherit';
  const setButton=document.createElement('button');setButton.type='submit';setButton.className='secondary';setButton.textContent='Set time';setButton.style.minHeight='44px';
  field.append(label,input);entryForm.append(field,setButton);presets.before(entryForm);
  entryForm.addEventListener('submit',event=>{event.preventDefault();const match=input.value.trim().match(/^(\d+):([0-5]\d)$/);const seconds=match?Number(match[1])*60+Number(match[2]):0;if(!Number.isSafeInteger(seconds)||seconds<=0){input.setCustomValidity('Enter a duration greater than 00:00 in MM:SS format.');input.reportValidity();return}input.setCustomValidity('');selectPreset(seconds)});
  input.addEventListener('input',()=>input.setCustomValidity(''));
  start.addEventListener('click',()=>{if(running){remainingMs=Math.max(0,remainingMs-(performance.now()-startedAt));running=false;cancelAnimationFrame(frame);start.textContent='Resume';updateStatus('Paused');draw();return}if(remainingMs<=0)remainingMs=selectedSeconds*1000;startedAt=performance.now();running=true;start.textContent='Pause';updateStatus('Running');draw()});
  reset.addEventListener('click',()=>selectPreset(selectedSeconds));
  selectPreset(selectedSeconds);
}
setupCountdown({display:$('stageClockDisplay'),status:$('stageTimerStatus'),start:$('stageTimerStart'),reset:$('stageTimerReset'),presets:$('stagePresets')});
setupCountdown({display:$('standaloneDisplay'),status:$('standaloneTimerStatus'),start:$('standaloneTimerStart'),reset:$('standaloneTimerReset'),presets:$('standalonePresets')});
if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js').then(()=>{$('status').textContent='Offline ready'}).catch(()=>{$('status').textContent='Browser mode'}));
