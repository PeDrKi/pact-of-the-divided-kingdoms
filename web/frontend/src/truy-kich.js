export function createTruyKich(container, { onGameOver } = {}) {
const host=document.createElement('div');
const root=host.attachShadow({mode:'open'});
root.innerHTML='<style>'+":host{display:block;position:relative;--bg:#e8edf2;--ink:#17233a;color:var(--ink);font:16px/1.5 system-ui,sans-serif}main{margin:0}h1{margin:0 0 4px}canvas{display:block;width:100%;background:#27375a;border-radius:8px}button{font:inherit;font-weight:700;padding:10px 20px;border:0;border-radius:6px;background:#ffc83d;color:#17233a;cursor:pointer}#m{position:absolute;inset:0;display:flex;overflow:auto;background:rgba(0,0,0,.6);padding:8px}#m[hidden]{display:none}#m>div{margin:auto;background:var(--bg);max-width:480px;padding:16px;border-radius:10px}"+'</style>'+"<main>\n<canvas id=\"c\" width=\"600\" height=\"420\"></canvas>\n<div id=\"m\"><div>\n<h1>Truy kích</h1>\n<p>Di chuyển: WASD hoặc mũi tên, nhấn nhanh 2 lần cùng một phím để lướt 3 ô. Bia có số phải đánh đủ số lần đó. Nhấn <b>J</b> để đánh. Bắt đầu bằng <b>Space</b> hoặc bấm nút, chơi lại bằng <b>R</b>. Cần bàn phím.</p>\n<button id=\"b\">Bắt đầu (Space)</button>\n<p>Chạy vào trong vòng vàng quanh bia rồi nhấn J. Vòng thu dần vào tâm, càng nhiều điểm vòng càng nhỏ và bia càng xa nhau. Nằm trọn trong vòng đỏ nhỏ khi đánh được 2 điểm. Từ 15 điểm sẽ có <b>bia tím</b>, đừng đánh. Bạn có 3 mạng: để bia vàng biến mất hoặc đánh bia tím sẽ mất 1 mạng.</p>\n<p id=\"r\" aria-live=\"polite\"></p>\n<div id=\"h\"></div>\n</div></div>\n</main>";
container.appendChild(host);
const ctl=new AbortController();
const on=(type,fn)=>window.addEventListener(type,fn,{signal:ctl.signal});
let frame=0;

const c=root.getElementById('c'),g=c.getContext('2d'),b=root.getElementById('b'),r=root.getElementById('r'),hb=root.getElementById('h'),mo=root.getElementById('m');
const RANGE=70,keys={},DASH=90;
const DIR={KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0],KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1]};
let tap={},dash={left:0},cd=0;
let p={x:300,y:210},t,running=false,lock=0,swing=0,msg='',s,last=0;
let best3=0;try{best3=+localStorage.getItem('truykich:bestScore')||0}catch(e){}

function spawn(now){
  let x,y;
  const from=t||p,d=Math.min(320,120+8*s.score);
  let gap=1e9;
  for(let i=0;i<300;i++){
    const a=30+Math.random()*540,c2=45+Math.random()*335,e=Math.abs(Math.hypot(a-from.x,c2-from.y)-d);
    if(e<gap){gap=e;x=a;y=c2}
  }
  t={x,y,at:now,dur:Math.hypot(x-p.x,y-p.y)/220*1000+life(),red:s.score>=15&&Math.random()<.2};
  t.hp=!t.red&&s.hit%6===5?3+Math.floor(Math.random()*3):1;
  if(t.hp>1)t.dur+=t.hp*200;
}
const reach=()=>Math.max(34,RANGE-2*s.score);
const zone=now=>26+(reach()-26)*Math.max(0,1-(now-t.at)/t.dur);
const life=()=>Math.max(400,2000*Math.pow(.92,Math.floor(s.score/5)));

function start(){
  const now=performance.now();
  s={hit:0,score:0,x2:0,fail:0,combo:0,max:0,times:[],lives:3};
  p={x:300,y:210};lock=0;msg='';dash={left:0};cd=0;tap={};r.textContent='';hb.innerHTML='';fx=[];
  running=true;t=null;spawn(now);b.blur();mo.hidden=true;
}
let ac,fx=[];
function beep(f){
  try{
    ac=ac||new AudioContext();
    const o=ac.createOscillator(),v=ac.createGain(),n=ac.currentTime;
    o.frequency.value=f;v.gain.setValueAtTime(.15,n);v.gain.exponentialRampToValueAtTime(.001,n+.12);
    o.connect(v).connect(ac.destination);o.start();o.stop(n+.12);
  }catch(e){}
}
function fail(text){s.fail++;s.combo=0;msg=text;beep(130)}

function attack(){
  const now=performance.now();
  if(!running||now<lock)return;
  swing=now+100;
  const near=Math.hypot(t.x-p.x,t.y-p.y)<=zone(now);
  if(!near){fail('Ngoài tầm!');lock=now+300}
  else if(t.red){fail('Bia tím!');s.lives--;lock=now+300;spawn(now)}
  else if(t.hp>1){t.hp--;beep(330);msg='Còn '+t.hp+' đòn'}
  else{
    const ms=Math.round(now-t.at);
    const pts=Math.hypot(t.x-p.x,t.y-p.y)+14<=24?2:1;
    s.times.push(ms);s.hit++;s.score+=pts;s.x2+=pts-1;s.max=Math.max(s.max,++s.combo);
    msg=(pts===2?'x2 điểm! ':'+1 ')+ms+' ms';
    beep(pts===2?880:550);fx.push({x:t.x,y:t.y,text:pts===2?'x2':'+1',at:now});spawn(now);
  }
}
function finish(){
  running=false;mo.hidden=false;onGameOver?.({score:s.score,hits:s.hit});b.textContent='Chơi lại (R)';
  let hs=[];
  try{const v=JSON.parse(localStorage.getItem('truykich:history'));if(Array.isArray(v))hs=v.map(Number)}catch(e){}
  hs=[...hs,s.score].slice(-10);
  try{localStorage.setItem('truykich:history',JSON.stringify(hs))}catch(e){}
  const top=Math.max(1,...hs);
  hb.innerHTML=`<p>Tỉ lệ đòn x2: ${s.hit?Math.round(100*s.x2/s.hit):0}%. Điểm các lượt gần đây:</p><div style="display:flex;gap:6px;align-items:flex-end;text-align:center">`+hs.map(v=>`<span style="flex:1">${v}<i style="display:block;height:${80*v/top}px;background:#ffc83d"></i></span>`).join('')+'</div>';
  const n=s.times.length;
  if(!n){r.textContent='Chưa trúng bia nào. Đứng gần bia vàng rồi nhấn J.';return}
  const avg=Math.round(s.times.reduce((a,v)=>a+v)/n);
    const rec=s.score>best3;
    if(rec){best3=s.score;try{localStorage.setItem('truykich:bestScore',s.score)}catch(e){}}
    r.textContent=`${s.score} điểm. Trúng ${n} bia, trung bình ${avg} ms mỗi bia. Tỉ lệ thành công ${Math.round(100*n/(n+s.fail))}%. Combo cao nhất ${s.max}. ${rec?'Kỷ lục mới!':'Kỷ lục: '+best3+' điểm.'}`;
}
on('keydown',e=>{
  if(/^(Arrow|Key[WASDJ])/.test(e.code))e.preventDefault();
  if(e.code==='KeyR'&&s&&!e.repeat&&!e.ctrlKey&&!e.metaKey){start();return}
  if(e.code==='Space'){e.preventDefault();if(!s&&!e.repeat)start();return}
  keys[e.code]=true;
  if(e.code==='KeyJ'&&!e.repeat)attack();
  const d=DIR[e.code];
  if(d&&running&&!e.repeat){
    const now=performance.now();
    if(tap.code===e.code&&now-tap.time<180&&now>=cd){
      dash={left:.15,d};cd=now+3000;
      tap={};
    }else tap={code:e.code,time:now};
  }
});
on('keyup',e=>keys[e.code]=false);
on('blur',()=>{for(const k in keys)keys[k]=false});
b.onclick=start;

function dot(x,y,rad,color){g.fillStyle=color;g.beginPath();g.arc(x,y,rad,0,7);g.fill()}
function ring(x,y,rad,color){g.strokeStyle=color;g.lineWidth=3;g.beginPath();g.arc(x,y,rad,0,7);g.stroke()}

function loop(now){
  const dt=Math.min(now-last,50)/1000;last=now;
  if(running){
    const dx=!!(keys.KeyD||keys.ArrowRight)-!!(keys.KeyA||keys.ArrowLeft);
    const dy=!!(keys.KeyS||keys.ArrowDown)-!!(keys.KeyW||keys.ArrowUp);
    const k=220*dt/(Math.hypot(dx,dy)||1);
    if(dash.left>0){
      const step=Math.min(dt,dash.left);dash.left-=step;
      p.x+=dash.d[0]*DASH*step/.15;p.y+=dash.d[1]*DASH*step/.15;
    }else{p.x+=dx*k;p.y+=dy*k}
    p.x=Math.max(16,Math.min(584,p.x));
    p.y=Math.max(16,Math.min(404,p.y));
    if(now>t.at+t.dur){if(!t.red){fail('Chậm quá!');s.lives--}spawn(now)}
    if(s.lives<=0)finish();
  }
  g.clearRect(0,0,600,420);
  g.strokeStyle='rgba(255,255,255,.12)';g.lineWidth=1;g.beginPath();
  for(let x=30;x<600;x+=30){g.moveTo(x+.5,0);g.lineTo(x+.5,420)}
  for(let y=30;y<420;y+=30){g.moveTo(0,y+.5);g.lineTo(600,y+.5)}
  g.stroke();
  ring(p.x,p.y,now<swing?26:16,now<swing?'#fff':'#6fe0d0');
  dot(p.x,p.y,14,now<lock?'#8190ad':'#6fe0d0');
  if(running){
    const lit=now>=t.at;
    const col=t.red?'#c07bff':'#ffc83d';
    dot(t.x,t.y,16,lit?col:'#536389');
    if(lit)ring(t.x,t.y,zone(now),col);
    if(!t.red)ring(t.x,t.y,24,'#ff5a5f');
    if(t.hp>1){g.fillStyle='#17233a';g.font='bold 20px system-ui';g.fillText(t.hp,t.x-6,t.y+7)}
    g.fillStyle='#fff';g.font='18px system-ui';
    g.fillText(`Mạng ${s.lives}   Cấp ${1+Math.floor(s.score/5)}   Điểm ${s.score}   Combo ${s.combo}`,12,26);
    g.fillText(msg,12,404);
    fx=fx.filter(f=>now-f.at<500);
    for(const f of fx){
      const a=(now-f.at)/1000;
      ring(f.x,f.y,16+a*80,`rgba(255,200,61,${1-2*a})`);
      g.fillStyle='#fff';g.fillText(f.text,f.x-10,f.y-24-a*60);
    }
    g.fillText(now<cd?`Lướt: hồi ${((cd-now)/1000).toFixed(1)}s`:'Lướt: sẵn sàng',430,404);
  }
  frame=requestAnimationFrame(loop);
}
frame=requestAnimationFrame(loop);

return {
  start,
  destroy(){ctl.abort();cancelAnimationFrame(frame);running=false;ac?.close();host.remove()}
};
}
