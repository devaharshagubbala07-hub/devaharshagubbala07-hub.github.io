(()=>{
 const root=document.documentElement,selector=document.getElementById('theme');
 const welcome=document.getElementById('welcome');
 function reflect(){
  const name=root.dataset.theme==='light'?'Switch to dark mode':'Switch to light mode';
  document.querySelector('meta[name="theme-color"]').content=getComputedStyle(root).getPropertyValue('--bg').trim();
  selector.setAttribute('aria-label',name);selector.title=name;
 }
 function choose(theme){
  root.dataset.theme=theme;
  try {localStorage.setItem('dg-theme',theme)} catch {}
  reflect();
  document.dispatchEvent(new Event('palettechange'));
  const url=new URL(location.href);
  if(url.searchParams.has('theme')||url.searchParams.has('welcome')){
   url.searchParams.delete('theme');
   url.searchParams.delete('welcome');
   try {history.replaceState(history.state,'',url)} catch {}
  }
 }
 selector.addEventListener('click',()=>choose(root.dataset.theme==='light'?'dark':'light'));
 reflect();selector.hidden=false;
 if(!root.hasAttribute('data-welcome'))return;
 if(!welcome.showModal){root.removeAttribute('data-welcome');return}

 // Use the real book bindings without duplicating any links in the preview.
 const replica=document.querySelector('.library .bookcase').cloneNode(true);
 replica.querySelectorAll('a').forEach(link=>{
  const spine=document.createElement('span');
  spine.className=link.className;
  spine.style.cssText=link.style.cssText;
  spine.append(...link.childNodes);
  link.replaceWith(spine);
 });
 welcome.querySelector('.shelf-preview').append(replica);
 const canvas=document.getElementById('traces');
 function enter(theme,deepLink=false){
  if(welcome.classList.contains('leaving'))return;
  welcome.classList.add('leaving');
  if(!deepLink)choose(theme);
  function finish(){
   document.querySelector('.visual').append(canvas);
   welcome.close();
   root.removeAttribute('data-welcome');
   welcome.remove();
   if(!deepLink){
    const title=document.getElementById('name');
    title.tabIndex=-1;
    title.focus({preventScroll:true});
   }
  }
  if(deepLink||matchMedia('(prefers-reduced-motion:reduce)').matches)finish();
  else setTimeout(finish,340);
 }
 welcome.addEventListener('click',e=>{
  const link=e.target.closest('[data-choice]');
  if(!link||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
  e.preventDefault();
  enter(link.dataset.choice);
 });
 welcome.addEventListener('cancel',e=>{e.preventDefault();enter('dark')});
 window.addEventListener('hashchange',()=>{if(welcome.open)enter(null,true)},{once:true});
 welcome.showModal();
 // Let the circuit renderer attach to the original scene before borrowing its canvas.
 document.addEventListener('DOMContentLoaded',()=>{
  if(welcome.open)welcome.querySelector('.mind-preview').append(canvas);
 },{once:true});
})();

(() => {
  const rows = [...document.querySelectorAll('.study')];
  const filters = [...document.querySelectorAll('.filters button')];
  function filter(index) {
    filters.forEach((b,i) => b.setAttribute('aria-pressed',String(i===index)));
    rows.forEach(row => {
      const isPublic = row.dataset.source === 'public';
      row.hidden = (index===1 && !isPublic) || (index===2 && isPublic);
    });
  }
  filters.forEach((b,i)=>b.addEventListener('click',()=>filter(i)));
  document.querySelector('.filters').hidden=false;
  function jump(hash,focus) {
    if (hash === '#sql-detail') {
      filter(0);
      document.getElementById('demo').open=true;
      const sql=document.getElementById('sql-detail');
      sql.open=true;
      sql.scrollIntoView({block:'center'});
      return;
    }
    if(hash === '#work' || hash === '#projects' || hash === '#more-projects') filter(0);
    if(hash === '#academic') hash='#fhir';
    const selected=rows.find(row => '#'+row.id===hash);
    if (!selected) return;
    filter(0);
    selected.open=true;
    if (focus) selected.querySelector('summary').focus({preventScroll:true});
    selected.scrollIntoView({block:'start'});
  }
  document.querySelectorAll('.planet').forEach(a=>a.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    if(location.hash!==a.hash) location.hash=a.hash;
    jump(a.hash,true);
  }));
  window.addEventListener('hashchange',()=>jump(location.hash,false));
  document.querySelectorAll('a[href="#projects"]').forEach(a=>a.addEventListener('click',()=>filter(0)));
  jump(location.hash,false);

  // Particle globe: pre-render the dense contours once, then animate only the orbits.
  const canvas=document.getElementById('sky'), context=canvas.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const pause=document.getElementById('pause');
  const art=document.createElement('canvas'), w=1320,h=1138;
  canvas.width=art.width=w; canvas.height=art.height=h;
  const ctx=art.getContext('2d'),tau=2*Math.PI;
  const {sin,cos,sqrt,pow}=Math;
  let seed=318;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  function dot(c,x,y,r,color) {
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
  }
  function glow(c,x,y,r,col) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
    dot(c,x,y,r,g);
  }
  let daylight=false,leaf,earth,paper;const R=389;const rings=[
    [665,189,-.43,'#56dfec',.60],
    [635,185,-.43,'#7bafed',.28],
    [580,305,.58,'#989cff',.32],
    [512,339,-1.1,'#78ffef',.16]
  ];
  function orbit(c,ring,start,end){
    const [a,b,tilt,color,opacity]=ring;
    c.beginPath();c.ellipse(0,0,a,b,tilt,start,end);
    c.lineWidth=1.6;c.strokeStyle=daylight?(tilt===-.43?earth:leaf):color;c.globalAlpha=opacity;c.stroke();c.globalAlpha=1;
  }
  // Parallel ink contours follow the same sphere and orbits as the night sky.
  function paperSphere(){
    const palette=getComputedStyle(document.documentElement);
    leaf=palette.getPropertyValue('--pop').trim();
    earth=palette.getPropertyValue('--hot').trim();
    paper=palette.getPropertyValue('--bg').trim();
    rings.forEach(r=>orbit(ctx,r,Math.PI,tau));
    dot(ctx,0,0,R,paper);
    ctx.save();
    ctx.beginPath();ctx.arc(0,0,R,0,tau);ctx.clip();ctx.rotate(-.42);
    for(let j=-31;j<=31;j++){
      const lat=j*Math.PI/64;
      const front=Math.cos(lat);
      ctx.beginPath();
      for(let k=0;k<=220;k++){
        const x=k/110-1;
        const ripple=(.12*sin(x*5+lat*3)+.055*sin(9*x-lat*4)+.02*cos(15*x+lat*2))*front;
        const y=sin(lat+ripple)*sqrt(Math.max(0,1-x*x));
        ctx.lineTo(x*R,y*R);
      }
      ctx.lineWidth=2.8+3.7*pow(.5+.5*sin(5*lat+.9),2);
      ctx.strokeStyle=leaf;ctx.stroke();
    }
    ctx.restore();
    ctx.beginPath();ctx.arc(0,0,R,0,tau);ctx.lineWidth=3;ctx.strokeStyle=leaf;ctx.stroke();
    rings.forEach(r=>orbit(ctx,r,0,Math.PI));
    for(const [x,y] of [[-455,-214],[426,296],[193,-456]]){
      ctx.beginPath();ctx.moveTo(x-14,y);ctx.lineTo(x+14,y);ctx.moveTo(x,y-14);ctx.lineTo(x,y+14);
      ctx.lineWidth=2.4;ctx.strokeStyle=earth;ctx.stroke();
    }
  }
  function prepareArt(){
    ctx.save();ctx.clearRect(0,0,w,h);seed=318;
    daylight=document.documentElement.dataset.theme==='light';
    ctx.translate(w/2,h/2);
    if(daylight){paperSphere();ctx.restore();return;}
  ctx.globalCompositeOperation='lighter';
  if(!daylight){glow(ctx,-90,-80,550,'#065256a3');glow(ctx,137,67,520,'#31309bb0');}
  for(let i=0;i<1400;i++){
    let x=w*(rand()-.5),y=h*(rand()-.5);
    let a=1-(x*x/435600+y*y/315000);
    if(a<0)continue;
    ctx.globalAlpha=a*(.2+rand()*.8);
    dot(ctx,x,y,.35+rand()*1.8,'#9abffe');
  }
  ctx.globalAlpha=1;
  rings.forEach(r=>orbit(ctx,r,Math.PI,tau));

  ctx.globalCompositeOperation='source-over';
  const base=ctx.createRadialGradient(90,100,20,5,0,R+10);
  base.addColorStop(0,'#080f28');base.addColorStop(.74,'#0b2740');base.addColorStop(.96,'#153857');base.addColorStop(1,'#1c4564');
  dot(ctx,0,0,R,base);
  ctx.save();ctx.rotate(-.32);
  ctx.globalCompositeOperation='lighter';
  glow(ctx,-188,-127,315,'#074e3899');
  glow(ctx,187,146,315,'#41239e99');
  // Tilted latitude bands, warped around a spherical surface.
  for(let j=1;j<142;j++){
    const lat=Math.PI*(j/142-.5);
    const count=Math.ceil(188*cos(lat));
    for(let k=0;k<=count;k++){
      const lng=Math.PI*(k/count-.5);
      const d=lat+(.092*sin(3*lng+lat*5)+.048*sin(6*lng-4*lat+1.5)+.018*cos(12*lng+lat*2))*cos(lat);
      let x=cos(d)*sin(lng),y=sin(d),z=cos(d)*cos(lng);
      const yo=y*.9285+z*.3714,zo=z*.9285-y*.3714;
      const n=.5+.5*sin(d*14+lng*2+4*sin(1.8*lng+lat*3));
      const edge=1-Math.abs(zo);
      let b=.32+.29*n+.19*edge+.23*(.5-y*.5);
      if(zo<0)b*=.25;
      const t=Math.max(0,Math.min(1,(x*.38+yo*.54+.48+.14*sin(lng*3+lat*5))));
      const r=32+116*t*t, g=251-142*t, blue=219+35*t;
      ctx.globalAlpha=Math.min(1,b*(.7+.3*rand()));
      dot(ctx,x*R,yo*R,1.48+1.4*n+.48*edge,'rgb('+Math.round(r)+','+Math.round(g)+','+Math.round(blue)+')');
    }
  }
  ctx.restore();
  ctx.globalCompositeOperation='lighter';
  for(let i=0;i<4300;i++){
    const angle=rand()*tau,l=R+(rand()-.4)*(rand()**3)*85;
    ctx.globalAlpha=rand()*.8;
    dot(ctx,l*cos(angle),l*sin(angle),.4+rand()*1.5,sin(angle+.55)<0?'#5bfcec':'#8f91ff');
  }
  ctx.globalAlpha=1;
  rings.forEach(r=>orbit(ctx,r,0,Math.PI));
  for(let i=0;i<2200;i++){
    let a=rand()*Math.PI,b=166+rand()*44;
    let x=655*cos(a),y=b*sin(a);
    ctx.globalAlpha=rand()*.7;
    dot(ctx,x*cos(-.43)-y*sin(-.43),x*sin(-.43)+y*cos(-.43),rand()*1.8,'#86edff');
  }
  ctx.globalAlpha=1;
  function flare(x,y,r){
    glow(ctx,x,y,r*3,daylight?'#04968a96':'#58eeeeb0');
    ctx.beginPath();ctx.moveTo(x-r*1.7,y);ctx.lineTo(x+r*1.7,y);ctx.moveTo(x,y-r);ctx.lineTo(x,y+r);ctx.strokeStyle=daylight?'#006465':'#ddfffa';ctx.stroke();dot(ctx,x,y,r*.21,'white');
  }
  flare(-467,-195,13);flare(415,287,14);flare(201,-451,11);
    ctx.restore();
  }
  prepareArt();
  document.addEventListener('palettechange',()=>{prepareArt();draw()});
  let paused=reduced.matches,inView=true,req,prev=0,time=0;
  function draw(){
    context.clearRect(0,0,w,h);
    context.drawImage(art,0,0);
    context.save();
    context.translate(w/2,h/2);context.globalCompositeOperation=daylight?'source-over':'lighter';
    rings.forEach(([a,b,t],i)=>{
      const angle=(time*(.00018+i*.00004)+[2.45,.51,2.1,1.17][i])%tau;
      const x=a*cos(angle)*cos(t)-b*sin(angle)*sin(t);
      const y=a*cos(angle)*sin(t)+b*sin(angle)*cos(t);
      if(angle>Math.PI&&x*x+y*y<R*R)return;
      if(daylight){
        dot(context,x,y,12,paper);dot(context,x,y,8,i%2?leaf:earth);return;
      }
      const color=i%2?'#a994ff':'#79fff6';
      glow(context,x,y,33,color);dot(context,x,y,5.2,'#e4fbff');
    });
    context.restore();
  }
  function animate(now){
    if(now-prev>40){time+=Math.min(now-prev,80);draw();prev=now}
    req=requestAnimationFrame(animate);
  }
  function update(){
    cancelAnimationFrame(req);
    if(!paused&&inView&&!document.hidden)req=requestAnimationFrame(animate);
    pause.setAttribute('aria-label',pause.title=paused?'Play animation':'Pause animation');
    pause.querySelector('path').setAttribute('d',paused?'M5 3L17 10 5 17Z':'M5 4h3v12H5zM12 4h3v12h-3z');
  }
  pause.hidden=false;
  pause.onclick=()=>{paused=!paused;update()};
  reduced.addEventListener?.('change',()=>{paused=reduced.matches;update()});
  document.addEventListener('visibilitychange',update);
  if('IntersectionObserver'in window)new IntersectionObserver(([e])=>{inView=e.isIntersecting;update()}).observe(canvas);
  draw();update();
})();


// Both cohorts use the same percentage scale. The initial values are in HTML
// so the finding stays readable with scripting disabled.
(() => {
  const panel = document.querySelector('#rx');
  const buttons = [...panel.querySelectorAll('.rx-switch button')];
  const comparison = JSON.parse(document.getElementById('spend-data').textContent);
  const bars = [...panel.querySelectorAll('.driver')];
  function select(key) {
    const row = comparison[key];
    buttons.forEach(b => b.setAttribute('aria-pressed',String(b.dataset.series === key)));
    bars.forEach((bar,i) => {
      bar.querySelector('strong').textContent = row.labels[i];
      bar.querySelector('i').style.width = row.widths[i] + '%';
      bar.classList.toggle('negative',row.values[i] < 0);
    });
    panel.querySelector('.metric span').textContent = row.labels[2];
    panel.querySelector('.metric small').textContent = row.title;
    panel.querySelector('.rx-group').textContent = row.group;
    panel.querySelector('.totals').textContent = row.totals;
    panel.querySelector('.driver-note').textContent = row.note;
  }
  buttons.forEach(b => b.addEventListener('click',() => select(b.dataset.series)));
  panel.querySelector('.rx-switch').hidden = false;
})();


(()=>{
 const root=document.documentElement,canvas=document.getElementById('traces');
 const scene=canvas.parentElement,ctx=canvas.getContext('2d'),motion=document.getElementById('motion');
 const chip=scene.querySelector('.processor'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const w=canvas.width=1396,h=canvas.height=1127,cx=603,cy=315;
 let day=root.dataset.theme==='light',paused=reduced.matches,onScreen=true,request,prev=0,t=0;
 let pointed=false,focus=0,pointer=null,burst=-10;
 const tau=Math.PI*2;
 // These routes follow the electrical contacts and traces on the illustration.
 function route(d){
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('d',d);
  const length=path.getTotalLength();
  const points=Array.from({length:Math.ceil(length/2)+1},(_,i)=>path.getPointAtLength(2*i));
  return u=>points[Math.min(points.length-1,Math.round(Math.max(u,0)*(points.length-1)))];
 }
 const tracks=[
  'M556 311 H446 L422 333 H399',
  'M603 268 V222 L630 194 V159',
  'M651 326 H692 L701 336 H733 L754 315 H786',
  'M585 362 V387 L565 408 V461',
  'M556 292 H527 L488 253 H469',
  'M651 303 H692 L723 272 V247 L739 231',
  'M556 326 H479 L447 356 V385',
  'M593 268 V209 L611 191 V177',
  'M651 349 H666 L677 360 H727 L750 366 L768 385 H832',
  'M568 268 V256 L530 219 H482',
  'M556 340 H511 L468 377 V405',
  'M652 291 H671 L705 256 V237',
  'M603 362 V426',
  'M576 269 V248 L552 224 V204 L528 180 H492',
  'M651 311 H713 L730 298 H745 L764 283 H780',
  'M633 364 V384 L648 399 H669'
 ].map(route);
 const streams=[
  'M314 167 C386 31 456 167 550 106 S750 61 886 182 S1117 172 1263 180',
  'M687 91 C849 117 906 321 989 287 S1127 357 1217 316 S1293 270 1410 324',
  'M784 128 C856 223 954 143 1100 229 S1201 317 1360 280',
  'M834 438 C942 524 1027 463 1146 433 S1273 503 1400 486',
  'M699 654 C800 452 838 639 968 600 S1146 461 1392 505',
  'M696 721 Q798 614 921 659 T1204 664 T1431 618'
 ].map(route);
 const ecg=new Path2D('M575 316 H586 L591 309 L597 327 L604 294 L611 336 L617 316 H631');
 function glow(x,y,r,color,a){
  if(a<.005)return;
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color+'00');
  ctx.globalAlpha=a;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
 }
 function dot(x,y,r,color,a){
  ctx.globalAlpha=a;ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
 }
 function spark(route,u,tint,a,r,step){
  if(u<=0||u>=1)return;
  const p=route(u),f=a*Math.min(1,9*u,9*(1-u));
  glow(p.x,p.y,r*5,tint,.8*f);
  for(let j=11;j>=0;j--){
   const q=route(u-j*step);
   dot(q.x,q.y,r*(1-j/14),j<2?'#ffffff':tint,f*(1-j/12));
  }
 }
 let seed=743;
 const random=()=> (seed=seed*16807%2147483647)/2147483647;
 const dust=Array.from({length:145},(_,i)=>[i%streams.length,random(),.028+.044*random(),.65+random()*1.55,random()*63-32]);
 function draw(){
  if(day)return;
  ctx.clearRect(0,0,w,h);
  const blue='#67ebff',violet='#ed9eff';
  const age=t-burst,beat=(t%3.7),bloom=Math.max(Math.exp(-age*3.2),.45*Math.exp(-beat*2.5));
  const bright='#edfeff';
  focus+=(Number(pointed)-focus)*.14;
  glow(cx,cy,156,'#6450ff',.08+.36*bloom+.12*focus);
  glow(cx,cy,63,blue,.09+.38*bloom+.12*focus);
  ctx.save();ctx.lineJoin='round';ctx.lineCap='round';ctx.globalAlpha=.87+.13*focus;
  ctx.strokeStyle=bright;ctx.shadowColor=blue;ctx.shadowBlur=8;ctx.lineWidth=4+1.1*bloom;ctx.stroke(ecg);
  ctx.restore();
  for(const [i,path] of tracks.entries()){
   const tone=path(1).x<cx?blue:violet;
   const u=((t+Math.floor(i/4)*.91+(i%4)*.055)%3.7)/1.22;
   spark(path,u,tone,.88,4.7,.016);
   if(age<1.5)spark(path,(age-(i%4)*.08)/.98,tone,1,6,.019);
  }
  for(const [i,start,speed,size,v] of dust){
   const u=(start+t*speed)%1,p=streams[i](u),x=p.x,y=p.y+v+9*Math.sin(u*8+t+i);
   const dx=pointer?x-pointer.x:0,dy=pointer?y-pointer.y:0;
   const pull=pointer?Math.exp(-(dx*dx+dy*dy)/32000):0;
   const alpha=Math.min(1,(.44+.39*Math.sin(start*87+t*1.3)+pull)*Math.sin(u*Math.PI));
   dot(x+dx*pull*.45,y+dy*pull*.45,size+pull*2,u>.44?violet:blue,alpha);
  }
  for(const [i,path] of streams.entries()){
   const u=(.37+i*.143+t*(.059+.008*i))%1;
   spark(path,u,u<.32?blue:violet,.93,3.8,.0037);
   if(age>.64&&age<2.2&&i>0)spark(path,(age-.64)/1.55,violet,1,4.8,.005);
  }
 }
 function animate(now){
  if(now-prev>31){t+=Math.min(now-prev,65)/1000;prev=now;draw()}
  request=requestAnimationFrame(animate);
 }
 function update(){
  cancelAnimationFrame(request);
  if(!day&&!paused&&onScreen&&!document.hidden)request=requestAnimationFrame(animate);
  motion.setAttribute('aria-label',motion.title=paused?'Play illustration':'Pause illustration');
  motion.querySelector('path').setAttribute('d',paused?'M5 3L17 10 5 17Z':'M5 4h3v12H5zM12 4h3v12h-3z');
  chip.disabled=paused;
  root.classList.toggle('pause-library',paused);
 }
 motion.hidden=false;
 motion.addEventListener('click',()=>{paused=!paused;update()});
 reduced.addEventListener?.('change',()=>{paused=reduced.matches;update()});
 chip.addEventListener('click',()=>{if(t-burst>.76)burst=t});
 chip.addEventListener('pointerenter',()=>{pointed=true});
 chip.addEventListener('pointerleave',()=>{pointed=false});
 scene.addEventListener('pointermove',e=>{
  const box=scene.getBoundingClientRect();
  pointer={x:(e.clientX-box.left)*w/box.width,y:(e.clientY-box.top)*h/box.height};
 });
 scene.addEventListener('pointerleave',()=>{pointer=null});
 if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{onScreen=e.isIntersecting;update()}).observe(scene.parentElement);
 document.addEventListener('visibilitychange',update);
 document.addEventListener('palettechange',()=>{day=root.dataset.theme==='light';burst=-10;draw();update()});
 draw();update();
})();
// Project Library. Capture the same project content before visitors change
// the CMS cohort selector. Links retain their normal anchors without dialog support.
(()=>{
 const reader=document.querySelector('#reader');
 if(!reader?.showModal)return;
 const frame=reader.querySelector('.frame'), content=frame.querySelector('.contents');
 const hint=document.querySelector('.library figcaption span'), defaultHint=hint.textContent;
 const indexButton=document.getElementById('book-index');
 const notes={
  "rx": "Gross spending on selected GLP-1/GIP drugs, 2023–24",
  "hospital": "Indiana hospitals with a heart failure readmission ratio",
  "demo": "Share of allowed costs from 11 out of 300 members",
  "retention": "Shoppers who returned within 90 days",
  "flights": "Late arrivals for flights leaving Indianapolis from 6 pm",
  "fhir": "Patients with final observations in the demo",
  "costs": "Simulated tasks accepted on the first pass"
};
 const shelf=[...document.querySelectorAll('.library .volume')].map(book=>{
   const study=document.querySelector(book.hash);
   const stat=study.querySelector('.metric').cloneNode(true);
   stat.querySelector('small')?.remove();
   return {book,study,id:study.id,icon:book.querySelector('svg'),color:book.style.getPropertyValue('--book'),
      title:study.querySelector('.stitle').textContent, stat:stat.textContent.trim(),
      findings:[...study.querySelectorAll('.study-inner > section > h3,.study-inner > section > p')].map(p=>p.cloneNode(true))};
 });
 let current=-1;
 function show(page,effect){
   page.querySelector('h2').id='book-title';
   content.replaceChildren(page);
   if(!reader.open)reader.showModal();
   frame.scrollTop=0;
   content.querySelector('h2').focus({preventScroll:true});
   if(effect&&!document.documentElement.classList.contains('pause-library')&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
     const sheet=document.createElement('div');
     sheet.className=effect;
     sheet.setAttribute('aria-hidden','true');
     sheet.onanimationend=sheet.onanimationcancel=()=>sheet.remove();
     content.append(sheet);
   }
 }
 function openIndex(){
   current=-1;
   reader.className='panel';
   const page=document.getElementById('library-index').content.cloneNode(true);
   const list=page.querySelector('.list');
   shelf.forEach(({title,color,icon},i)=>{
     const b=document.createElement('button');
     b.type='button'; b.style.setProperty('--marker',color);
     b.append(icon.cloneNode(true),title); b.onclick=()=>openBook(i);
     list.append(b);
   });
   show(page);
 }
 function openBook(i,dir=0){
   current=i;
   const {study,id,icon,color,title,stat,findings}=shelf[i];
   const page=document.getElementById('spread').content.cloneNode(true);
   const pick=selector=>page.querySelector(selector);
   reader.className='project book';
   reader.style.setProperty('--cover',color);
   pick('.feature .eyeh').prepend(icon.cloneNode(true));
   pick('h2').textContent=title;
   pick('.stat').textContent=stat;
   pick('.stat-note').textContent=notes[id];
   const figure=pick('figure');
   if(id==='rx'){
     pick('figcaption').textContent='Medicare Part D spending, before rebates';
     const totals=JSON.parse(document.getElementById('spend-data').textContent).incretin.totals.split(' to ');
     const values=totals.map(s=>Number(s.replace(/[^0-9.]/g,'')));
     totals.forEach((total,n)=>{
       const row=document.createElement('div');
       row.className='bar';
       row.innerHTML='<span></span><span class="track"><i></i></span><b></b>';
       row.firstChild.textContent=String(2023+n);
       row.querySelector('i').style.width=values[n]/Math.max(...values)*100+'%';
       row.lastChild.textContent=total;
       figure.append(row);
     });
   }else{
     pick('figcaption').textContent=study.querySelector('figcaption').textContent;
     study.querySelectorAll('.plot .bar').forEach(bar=>figure.append(bar.cloneNode(true)));
   }
   pick('.details .eyeh').textContent=study.querySelector('.datatype').textContent;
   findings.forEach(node=>pick('.insights').append(node.cloneNode(true)));
   study.querySelectorAll('.acts a').forEach((a,n)=>{
     const link=a.cloneNode(true);
     link.target='_blank';link.rel='noopener';
     if(!n)link.className='primary';
     else link.prepend(document.querySelector('.heroacts .gh').cloneNode(true));
     pick('.actions').append(link);
   });
   show(page,dir===0?'opening':dir===1?'turn':'turn reverse');
 }
 function move(dir){openBook((current+dir+shelf.length)%shelf.length,dir)}
 indexButton.hidden=false;
 indexButton.onclick=openIndex;
 shelf.forEach(({book,title},i)=>{
   book.setAttribute('aria-haspopup','dialog');
   book.addEventListener('click',e=>{
     if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
     e.preventDefault();openBook(i);
   });
   book.addEventListener('focus',()=>hint.textContent=title);
   book.addEventListener('blur',()=>hint.textContent=defaultHint);
   book.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hint.textContent=title});
   book.addEventListener('pointerleave',()=>hint.textContent=defaultHint);
 });
 reader.addEventListener('click',e=>{
   if(e.target===reader||e.target.closest('.close'))reader.close();
   else if(e.target.closest('[data-index]'))openIndex();
   else if(e.target.closest('[data-shift]'))move(Number(e.target.closest('[data-shift]').dataset.shift));
 });
 reader.addEventListener('keydown',e=>{
   if(current<0||e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
   e.preventDefault();move(e.key==='ArrowRight'?1:-1);
 });
 reader.addEventListener('close',()=>{
   if(reader.open)return; // Ignore a queued close if the next volume is already open.
   current=-1;content.replaceChildren();hint.textContent=defaultHint;
 });
 window.addEventListener('hashchange',()=>{if(reader.open)reader.close()});
})();
