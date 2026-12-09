const $=id=>document.getElementById(id);
const home=$('home'),cv=$('courseView'),tv=$('timerView');
function show(view){[home,cv,tv].forEach(x=>x.classList.add('hidden'));view.classList.remove('hidden');scrollTo(0,0)}
$('courses').onclick=()=>show(cv);$('timer').onclick=()=>show(tv);document.querySelectorAll('.back').forEach(b=>b.onclick=()=>show(home));
let mode='sw',running=false,elapsed=0,target=60000,startAt=0,raf;
function value(){return running?elapsed+performance.now()-startAt:elapsed}
function fmt(ms){let t=Math.max(0,Math.floor(ms/100)),m=Math.floor(t/600),s=Math.floor(t%600/10),d=t%10;return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${d}`}
function draw(){let v=value();$('display').textContent=fmt(mode==='cd'?target-v:v);if(mode==='cd'&&running&&v>=target){elapsed=target;running=false;cancelAnimationFrame(raf);$('start').textContent='Start';$('timerStatus').textContent='Complete';$('display').textContent=fmt(0);return}if(running)raf=requestAnimationFrame(draw)}
function reset(){running=false;cancelAnimationFrame(raf);elapsed=0;$('start').textContent='Start';$('timerStatus').textContent='Ready';draw()}
$('start').onclick=()=>{if(running){elapsed=value();running=false;cancelAnimationFrame(raf);$('start').textContent='Start';$('timerStatus').textContent='Paused'}else{if(mode==='cd'&&elapsed>=target)elapsed=0;startAt=performance.now();running=true;$('start').textContent='Pause';$('timerStatus').textContent='Running';draw()}};
$('reset').onclick=reset;
function setMode(m){reset();mode=m;let cd=m==='cd';$('swTab').classList.toggle('active',!cd);$('cdTab').classList.toggle('active',cd);$('settings').classList.toggle('hidden',!cd);$('label').textContent=cd?'TIME REMAINING':'ELAPSED TIME';if(cd)setTime()}
function setTime(){target=(Math.max(0,Number($('mins').value)||0)*60+Math.min(59,Math.max(0,Number($('secs').value)||0)))*1000;elapsed=0;$('timerStatus').textContent=target?'Ready':'Set a duration';draw()}
$('swTab').onclick=()=>setMode('sw');$('cdTab').onclick=()=>setMode('cd');$('set').onclick=setTime;
if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js').then(()=>$('status').textContent='Offline ready').catch(()=>$('status').textContent='Browser mode'));