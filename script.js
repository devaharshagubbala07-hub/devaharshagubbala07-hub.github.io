(()=>{
 const yearLabel=document.getElementById('copyright-year');
 if(yearLabel)yearLabel.textContent=String(new Date().getFullYear());
 const root=document.documentElement;
 const headerSwitch=document.getElementById('theme');
 const footerSwitch=document.getElementById('footer-theme');
 const switches=[headerSwitch,footerSwitch];
 let trigger=headerSwitch;
 // Reuse the sun and moon artwork; both switches show the destination.
 footerSwitch.prepend(...Array.from(headerSwitch.querySelectorAll('svg'),icon=>icon.cloneNode(true)));
 const welcome=document.getElementById('welcome');
 function reflect(){
  const analog=root.dataset.theme==='light';
  const destination=analog?'Digital POV':'Analog POV';
  document.querySelector('meta[name="theme-color"]').content=getComputedStyle(root).getPropertyValue('--bg').trim();
  switches.forEach(button=>{
   button.querySelector('span').textContent=button===footerSwitch?'Switch to '+destination:destination;
   button.setAttribute('aria-label','Switch to '+destination);
   button.setAttribute('aria-description',analog?'Dark mode':'Light mode');
  });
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
 reflect();
 switches.forEach(button=>{
  button.hidden=false;
  button.addEventListener('click',()=>{
   trigger=button;
   // The two layouts have different heights. Keep the footer in view on a switch.
   const bottomGap=root.scrollHeight-window.innerHeight-window.scrollY;
   const theme=root.dataset.theme==='light'?'dark':'light';
   if(welcome.showModal)enter(theme,true);
   else choose(theme);
   if(button===footerSwitch){
    window.scrollTo({top:root.scrollHeight-window.innerHeight-bottomGap,behavior:'instant'});
   }
  });
 });
 if(!welcome.showModal){root.removeAttribute('data-welcome');return}
 const entrance=welcome.querySelector('.entrance');
 entrance.hidden=!root.hasAttribute('data-welcome');

 // The welcome preview, transition and hero share a single clockwork mechanism.
 const clockwork=document.querySelector('.clockwork'),thinker=document.querySelector('.thinker');
 if(!entrance.hidden)entrance.querySelector('.thought-preview').append(clockwork);
 const canvas=document.getElementById('traces');
 const reducedMotion=matchMedia('(prefers-reduced-motion:reduce)');
 const stage=welcome.querySelector('.intro-stage'),visual=stage.querySelector('.intro-visual');
 const skip=document.getElementById('skip-intro');
 let active=false,frameId,deadline;
 function finish(deepLink=false){
  if(!welcome.open)return;
  cancelAnimationFrame(frameId);
  clearTimeout(deadline);
  window.removeEventListener('pagehide',endIntro);
  document.removeEventListener('visibilitychange',endIntro);
  reducedMotion.removeEventListener?.('change',endIntro);
  const fromEntrance=!entrance.hidden;
  if(entrance.contains(canvas))document.querySelector('.visual').append(canvas);
  if(welcome.contains(clockwork)){
   thinker.append(clockwork);
   clockwork.style.removeProperty('transform');
   clockwork.style.removeProperty('opacity');
  }
  welcome.close();
  root.removeAttribute('data-welcome');
  // Reuse the dialog on toggles, but never reuse the last animation's canvas.
  welcome.classList.remove('playing');
  entrance.hidden=true;
  stage.hidden=true;
  visual.replaceChildren();
  visual.style.removeProperty('opacity');
  active=false;
  if(deepLink)return;
  if(!fromEntrance)trigger.focus({preventScroll:true});
  else{
   const title=document.getElementById('name');
   title.tabIndex=-1;
   title.focus({preventScroll:true});
  }
 }
 function jumpAway(){finish(true)}
 function endIntro(){finish()}
 function enter(theme,animate){
  if(active)return;
  choose(theme);
  if(!animate||reducedMotion.matches||root.classList.contains('pause-library')||document.hidden){
   if(welcome.open)finish();
   return;
  }
  active=true;

  // Keep both entrances interruptible, even if a frame stalls or the tab is hidden.
  const duration=1900;
  deadline=setTimeout(endIntro,duration+70);
  window.addEventListener('pagehide',endIntro);
  document.addEventListener('visibilitychange',endIntro);
  reducedMotion.addEventListener?.('change',endIntro);
  stage.hidden=false;
  welcome.classList.add('playing');
  entrance.inert=true;
  welcome.removeAttribute('aria-labelledby');
  welcome.removeAttribute('aria-describedby');
  welcome.setAttribute('aria-label',entrance.querySelector('.pathway[data-choice="'+theme+'"] .path-label').textContent);
  if(!welcome.open){
   root.setAttribute('data-welcome','');
   welcome.showModal();
  }
  skip.focus({preventScroll:true});
  if(entrance.contains(canvas))document.querySelector('.visual').append(canvas);
  try{
   const draw=theme==='dark'?neuralIntro():thinkingIntro();
   const start=performance.now();
   function step(now){
    const ms=Math.max(0,now-start);
    if(ms>=duration){finish();return}
    draw(ms);
    frameId=requestAnimationFrame(step);
   }
   step(start);
  }catch{finish()}
 }
 skip.addEventListener('click',endIntro);
 welcome.addEventListener('click',e=>{
  const link=e.target.closest('[data-choice]');
  if(!link||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
  e.preventDefault();
  enter(link.dataset.choice,link.classList.contains('pathway'));
 });
 welcome.addEventListener('cancel',e=>{
  e.preventDefault();
  if(active)finish();else enter('dark',false);
 });
 window.addEventListener('hashchange',jumpAway);
 if(!entrance.hidden){
  welcome.showModal();
  // Let the circuit renderer attach to the original scene before borrowing its canvas.
  document.addEventListener('DOMContentLoaded',()=>{
   if(!entrance.hidden&&!active)entrance.querySelector('.mind-preview').append(canvas);
  },{once:true});
 }

 // The photo and DG open Pen Plotter in daylight and the Circuit menu at night.
 const profile=document.getElementById('portrait-menu');
 if(profile.showModal){
  const face=profile.querySelector('.portrait-frame');
  const dismiss=profile.querySelector('.portrait-close');
  // Render the static board only when needed. The four live routes use
  // the same coordinate system as the chip artwork, including on phones.
  const compact=matchMedia('(max-width:720px) and (orientation:portrait), (max-width:620px)');
  const board=profile.querySelector('.chip-board');
  const ports=[...profile.querySelectorAll('.chip-port')];
  let drawnFor=null;
  function fitCircuit(){
   if(!profile.open || root.dataset.theme!=='dark' || drawnFor===compact.matches)return;
   const small=compact.matches;
   const w=small?400:1200, h=small?424:522;
   const route=small?[[49,96],[49,106],[71,128],[99,128],[99,151]]:[[165,74],[223,74],[279,130],[327,130]];
   const wirePath='M'+route.join(' L');
   for(const port of ports){
    const wire=port.querySelector('.chip-wire');
    wire.setAttribute('viewBox','0 0 '+w/2+' '+h/2);
    wire.querySelectorAll('path').forEach(p=>p.setAttribute('d',wirePath));
    wire.querySelectorAll('circle').forEach((pin,i)=>{
     const point=i?route.at(-1):route[0];
     pin.setAttribute('cx',point[0]);
     pin.setAttribute('cy',point[1]);
     pin.setAttribute('r',small?3.1:4.7);
    });
   }
   const palette=ports.map(port=>getComputedStyle(port).getPropertyValue('--wire').trim());
   drawBoard(board,w,h,small,palette);
   drawnFor=small;
  }
  compact.addEventListener('change',fitCircuit);
  const openPlotter=preparePlotter(profile,face.querySelector('img'),compact);
  document.querySelectorAll('[data-portrait]').forEach(trigger=>{
   trigger.addEventListener('click',()=>{
    const start=trigger.querySelector('.mini').getBoundingClientRect();
    profile.showModal();
    profile.scrollTop=0;
    if(root.dataset.theme==='light')return openPlotter();
    fitCircuit();
    if(reducedMotion.matches||root.classList.contains('pause-library')||!face.animate)return;
    const end=face.getBoundingClientRect();
    const dx=start.left+start.width/2-end.left-end.width/2;
    const dy=start.top+start.height/2-end.top-end.height/2;
    face.animate([
     {transform:'translate('+dx+'px,'+dy+'px) scale('+start.width/end.width+')'},
     {transform:'translate(0,0) scale(1)'}
    ],{duration:510,easing:'cubic-bezier(.22,.77,.24,1)'});
   });
  });
  dismiss.onclick=()=>profile.close();
  profile.addEventListener('click',event=>{
   const link=event.target.closest('a');
   if(!link){
    if(!event.target.closest('button,.portrait-frame,.portrait-caption,.plotter-caption'))profile.close();
    return;
   }
   if(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
   profile.close();
   if(welcome.open)finish(true);
   // Keep keyboard focus at the destination after native fragment navigation.
   const section=document.getElementById(link.hash.slice(1));
   if(section){
    section.tabIndex=-1;
    section.focus({preventScroll:true});
   }
  });
  profile.addEventListener('close',()=>face.getAnimations?.().forEach(a=>a.cancel()));
 }

 // Pen Plotter uses the same logical coordinates for the switchable layout,
 // the ink paths, and the four accessible anchors. Paint only when needed.
 function preparePlotter(dialog,photo,compact){
  const scene=dialog.querySelector('.pen-plotter');
  const caption=scene.querySelector('.plotter-caption');
  const links=[...scene.querySelectorAll('a')];
  const canvas=scene.querySelector('canvas');
  const c=canvas.getContext('2d');
  const pi=Math.PI,TA=2*pi,{sin,cos}=Math;
  const ease=t=>t*t*(3-2*t);
  const phase=(t,a,b)=>ease(Math.max(0,Math.min(1,(t-a)/(b-a))));
  const visible=()=>dialog.open&&root.dataset.theme==='light';
  let L,ratio,clock=0,progress=1,active=-1;
  function layout(){
   const small=compact.matches;
   const w=small?500:1200,h=small?730:650,cx=w/2,cy=small?301:279;
   const dx=small?117:419,dy=small?237:104;
   const positions=links.map((link,i)=>{
    const x=i%2?dx:-dx,y=i<2?-dy:dy;
    link.style.left=100*(cx+x)/w+'%';
    link.style.top=100*(cy+y)/h+'%';
    link.style.width=100*(small?210:234)/w+'%';
    link.style.height=100*(small?66:68)/h+'%';
    return {x,y};
   });
   L={w,h,cx,cy,buttons:positions,compact:small};
   ratio=Math.min(2.5,Math.max(1,scene.clientWidth*devicePixelRatio/w));
   canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  }
  function paint(){
   if(!L||!visible())return;
   const {cx,cy,w,h}=L;
   if(c){
    c.setTransform(canvas.width/w,0,0,canvas.height/h,cx*canvas.width/w,cy*canvas.height/h);
    c.clearRect(-cx,-cy,w,h);
    plotter(progress,active);
   }
   links.forEach((link,i)=>{
    const k=phase(progress,.21+i*.11,.61+i*.119);
    link.style.opacity=k;
    link.style.transform='translate(-50%, -50%) translateY('+(1-k)*16+'px) scale('+(.68+.32*k)+')';
   });
   caption.style.opacity=phase(progress,.51,.94);
  }
  function settle(){
   cancelAnimationFrame(clock);clock=0;progress=1;paint();
  }
  function open(){
   cancelAnimationFrame(clock);clock=0;active=-1;
   layout();
   if(reducedMotion.matches||root.classList.contains('pause-library')||!c)return settle();
   progress=0;paint();
   const start=performance.now();
   const step=now=>{
    if(!visible())return;
    progress=Math.max(0,Math.min(1,(now-start)/1150));
    paint();
    clock=progress<1?requestAnimationFrame(step):0;
   };
   clock=requestAnimationFrame(step);
  }
  function resize(){if(visible()){layout();paint()}}
  window.addEventListener('resize',resize);
  photo.addEventListener('load',paint);
  reducedMotion.addEventListener?.('change',()=>{if(visible()&&reducedMotion.matches)settle()});
  dialog.addEventListener('close',()=>{if(!dialog.open){cancelAnimationFrame(clock);clock=0;active=-1}});
  links.forEach((link,i)=>{
   const light=()=>{active=i;if(!clock)paint()};
   const clear=()=>{if(active===i){active=-1;if(!clock)paint()}};
   link.addEventListener('pointerenter',light);
   link.addEventListener('pointerleave',clear);
   link.addEventListener('focus',()=>{active=i;settle()});
   link.addEventListener('blur',clear);
  });
  return open;

  function at(x,y,r,f,s=1){c.save();c.translate(x,y);if(r)c.rotate(r);if(s!==1)c.scale(s,s);f();c.restore()}
  function fade(a,fn){if(a<=0)return;c.save();c.globalAlpha*=a;fn();c.restore()}
  function sh(bl,off,col,fn){c.save();c.shadowBlur=bl*ratio;c.shadowOffsetY=off*ratio;c.shadowColor=col;fn();c.restore()}
  function color(g,colors){colors.forEach((a,i)=>g.addColorStop(i/(colors.length-1),a));return g}
  function grad(r,colors,rot=.94){let x=r*cos(rot),y=r*sin(rot);return color(c.createLinearGradient(-x,-y,x,y),colors)}
  function end(f,s,l){if(f){c.fillStyle=f;c.fill('evenodd')}if(s){c.strokeStyle=s;c.lineWidth=l||1;c.stroke()}}
  function circ(r,f,s,l=1,x=0,y=0){c.beginPath();c.arc(x,y,r,0,TA);end(f,s,l)}
  function path(pts,f,s,l,close=true){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(close)c.closePath();end(f,s,l)}
  function line(x,y,a,b,s,l=1){path([[x,y],[a,b]],null,s,l,false)}
  function box(w,h,f,s,l=1,corner=0){c.beginPath();if(c.roundRect)c.roundRect(-w/2,-h/2,w,h,corner);else c.rect(-w/2,-h/2,w,h);end(f,s,l)}
  function ticks(r,n,d,col,l=1,every=5,extra=3,angle=0){
   c.beginPath();for(let j=0;j<n;j++){let a=j*TA/n+angle,q=r-d-(j%every===0?extra:0);
   c.moveTo(r*cos(a),r*sin(a));c.lineTo(q*cos(a),q*sin(a))}
   end(null,col,l)
  }
  function clipping(r,fn){c.save();c.beginPath();c.arc(0,0,r,0,TA);c.clip();fn();c.restore()}
  function picture(r,zoom=1){
   const width=photo.naturalWidth;
   if(!width)return;
   let w=width*.825/zoom,h=w;
   c.drawImage(photo,(width-w)*.46,Math.max(0,493-h*.5),w,h,-r,-r,2*r,2*r);
  }
  function portrait(r){
   clipping(r,()=>{picture(r);circ(r,color(c.createRadialGradient(0,0,r*.83,0,0,r),['#10080000','#180b0418','#0c070543']))});
  }

  function plotter(t,active){
   const m=L.compact;
   const teal='#006c6c',slate='#14373a',orange='#da4519',u=phase(t,.06,.87),peak=m?209:568,penX=(2*u-1)*peak;
   const metal=['#606961','#fffaf2','#c4c2b8','#efeadb','#7c8888'];
   function trace(x){
    const width=m?214:480,z=((x+width)%width+width)%width/width;
    const pts=[[0,0],[.09,0],[.15,-9],[.185,0],[.265,0],[.30,8],[.335,-51],[.37,28],[.41,0],[.48,-1],[.525,-9],[.585,-13],[.65,-7],[.7,0],[.82,0],[.88,-5],[.925,0],[1,0]];
    for(let i=1;i<pts.length;i++){
     let [b,y]=pts[i];if(z>b)continue;
     let [a,h]=pts[i-1];return (m ? .58:1)*(h+(z-a)*(y-h)/(b-a));
    }
   }
   function shiftLine(f){
    c.save();c.beginPath();c.rect(-peak,-L.cy,2*peak*u,L.h);c.clip();f();c.restore()
   }
   for(let a of [-1,1])at(a*(L.cx-14),0,0,()=>{
    for(let j=-15;j<=18;j++)circ(3.65,'#93a195','#ffffff',1,0,20*j)
   });
   const y0=m?-169:0;
   shiftLine(()=>{
     let pts=[];for(let x=-peak;x<peak;x+=.75)pts.push([x,trace(m?x:x-79)+y0]);
     path(pts,null,orange,3,false)
   });
   const yRail=m?-115:-178;
   const radius=m?120:148;
   const st=phase(t,.0,.36);
   if(!m)at(0,yRail,0,()=>{
    sh(6,4,'#0a272535',()=>box(1092,26,grad(20,metal,pi/2),'#677a72',1.2,7));
    box(1082,10,slate);box(1082,5,grad(5,metal,pi/2));
    for(let s of [-1,1])at(546*s,0,0,()=>{box(22,39,teal,slate,1,4);line(0,-12,0,12,'#80a299',4)});
    for(let j=-50;j<=50;j++)line(j*10,14,j*10,j%5?20:25,teal,1)
   });
   L.buttons.forEach(({x,y},i)=>{
    let a=Math.sign(x),b=Math.sign(y),prog=phase(t,.06+i*.148,.44+i*.132);
    const hot=i===active,clr=hot?orange:teal;
    if(!prog)return;
    let pts=m?[[a*52,b*80],[a*52,b*143],[a*116,b*173],[x,y]]:[[a*124,b*30],[a*188,b*38],[a*223,b*72],[a*262,b*72],[a*300,b*104],[x,y]];
    if(!m){
      pts[1][1]+=(i%3)*b*8;pts[2][1]-=i*3*b;pts[3][1]+=(i%2)*b*14;
    }
    c.save();c.setLineDash([prog*330,470]);path(pts,null,clr,hot?4.1:2.7,false);c.restore();
    pts.slice(1,-1).forEach(([x1,y1],j)=>fade(phase(prog,.08+j*.17,.31+j*.15),()=>{
      circ(5.6,'#fffbed',clr,2,x1,y1);circ(2.3,orange,null,0,x1,y1);
      if(!m){line(x1,y1+b*12,x1,y1+b*24,teal,1);line(x1-4,y1+b*24,x1+4,y1+b*24,teal,1)}
    }))
   });
   at(0,m?0:4,0,()=>{
    const r=radius;
    sh(9,6,'#12474435',()=>circ(r+15,'#fffdf2',teal,2.5));
    ticks(r+10,140,4,teal,1,5,3);
    portrait(r);circ(r,null,slate,3);
    for(let i=0;i<4;i++)at(0,0,i*pi/2,()=>{line(0,-r-23,0,-r-3,orange,2.5);circ(4.5,'#fffbed',orange,2.1,0,-r-13)});
    let q=phase(t,.13,.8);
    if(q<1)clipping(r-1,()=>{
      c.save();c.beginPath();c.rect(-r+2*r*q,-r,2*r,2*r);c.clip();
      box(r*2,r*2,'#f9f6e7');
      for(let j=-30;j<30;j++){line(j*14,-r,j*14,r,'#0f7c701f',1);line(-r,j*14,r,j*14,'#0f7c701f',1)}
      let pulse=[];for(let x=-r;x<r;x++)pulse.push([x,trace(x+(m?64:140))]);path(pulse,null,orange,2.7,false);
      line(-r+2*r*q,-r,-r+2*r*q,r,orange,4);c.restore()
    })
   },.2+.8*st);
   // A machined metal carriage parks clear of the links.
   let tip=y0+trace(m?penX:penX-79),start=m?tip-60:yRail;
   fade(m?1-phase(t,.84,1):1,()=>at(penX,start,0,()=>{
    let d=tip-start;
    sh(6,3,'#1c272347',()=>at(0,(d-34)/2,0,()=>{box(13,d-10,grad(7,metal,0),slate,1,3)}));
    at(0,d-43,0,()=>{
      box(23,52,grad(13,['#123d37','#2c8279','#153c36'],0),slate,1,4);
      box(23,6,'#f7c688');
      path([[-10,26],[10,26],[2,40],[-2,40]],grad(10,metal,0),slate,1);line(0,40,0,44,orange,3)
    });
    at(0,0,0,()=>{box(41,40,teal,slate,1.2,5);box(29,25,slate,'#88b2a9',1,4);circ(9,grad(8,metal));circ(5,orange)})
   }));
  }
 }

 // The pin grid and traces sit behind the links. Only the short foreground
 // paths animate, so the background never needs a per-frame redraw.
 function drawBoard(canvas,w,h,small,palette){
  const pixels=small?2.6:1.7;
  canvas.width=Math.round(w*1.2*pixels);
  canvas.height=Math.round(h*1.30*pixels);
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  ctx.translate(canvas.width/2,canvas.height/2);
  ctx.scale(pixels,pixels);
  ctx.lineCap='round';ctx.lineJoin='round';
  let seed=410;
  function random(min,max){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   return min+(max-min)*seed/4294967296;
  }
  function glow(x,y,r,color,alpha){
   const paint=ctx.createRadialGradient(x,y,0,x,y,r);
   paint.addColorStop(0,color);
   paint.addColorStop(.25,color+'74');
   paint.addColorStop(1,color+'00');
   ctx.globalAlpha=alpha;ctx.fillStyle=paint;
   ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  function dot(x,y,r,color,alpha){
   ctx.globalAlpha=alpha;ctx.fillStyle=color;
   ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  function spark(x,y,r,color,alpha=1){
   glow(x,y,r*6,color,alpha*.64);
   dot(x,y,r*1.65,color,alpha*.35);
   dot(x,y,r,color,alpha);
   dot(x,y,r*.5,'#fff',alpha);
  }
  function stroke(points,color,width,alpha){
   ctx.beginPath();ctx.moveTo(...points[0]);
   for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
   ctx.lineWidth=width;ctx.strokeStyle=color;ctx.globalAlpha=alpha;ctx.stroke();
  }
  ctx.globalCompositeOperation='lighter';
  const unit=small ? .56 : 1;
  const sample=()=>palette[Math.floor(random(0,palette.length))];
  for(let i=0;i<(small?430:1250);i++){
   const x=random(-.57,.57)*w,y=random(-.58,.58)*h;
   dot(x,y,random(.18,1.12)*unit,sample(),random(.08,.49));
   if(i%68===0)spark(x,y,1.28*unit,sample(),.62);
  }
  const gradient=ctx.createLinearGradient(-w*.32,0,w*.32,0);
  palette.forEach((col,i)=>gradient.addColorStop(i/3,col));
  glow(-144*unit,0,280*unit,palette[0],.16);
  glow(138*unit,0,280*unit,palette[3],.15);
  if(small)ctx.scale(.58,.58);
  for(let x=-640;x<=640;x+=20){
   for(let y=-300;y<=300;y+=20)dot(x,y,1.05,'#70dfec',.19);
  }
  // Mirror one quadrant's contacts; the trace lengths vary deterministically.
  palette.forEach((color,i)=>{
   ctx.save();ctx.scale(i<2?-1:1,i%2?1:-1);
   for(let j=0;j<15;j++){
    const y=9+j*8.4, bend=j<5?j*5:70+j*3, endX=308+random(26,79)+bend;
    const lead=209+j*4;
    const line=[[159,y],[lead,y]];
    if(j<3){
     const endY=y+71-j*4;
     line.push([280,endY],[320,endY]);
    }else{
     line.push([lead+bend,y+bend],[endX,y+bend]);
     if(j%4!==0)line.push([endX+67,y+bend+67],[596,y+bend+67]);
    }
    stroke(line,color,1.2,j===8 ? .88 : random(.15,.59));
    if(j%3===0)stroke(line,color,4,.06);
    dot(...line.at(-1),3,color,.64);
    dot(...line.at(-1),1.9,'#061318',1);
    if(j%5===1)spark(...line[2],2.3,color,.97);
    stroke([[147,y],[159,y]],color,3.2,.87);
    const up=162+random(20,120),fold=random(19,52);
    stroke([[y,162],[y,up],[y+fold,up+fold],[y+fold,329]],color,1.28,random(.18,.65));
    stroke([[y,147],[y,161]],color,3.2,.88);
    if(j%3===1)spark(y,up,2.1,color);
    if(j%3===0)spark(...line[0],1.8,color);
   }
   stroke([[0,181],[142,181],[181,142],[181,0]],color,1.7,.35);
   stroke([[89,189],[147,189],[189,147],[189,109]],color,2.4,.78);
   for(let j=0;j<5;j++)stroke([[151+j*5,188-j*5],[160+j*5,188-j*5]],color,1.6,.9);
   spark(151,151,4,color);
   ctx.restore();
  });
  for(const r of [165,171]){
   const p=.8*r;
   stroke([[-p,-r],[p,-r],[r,-p],[r,p],[p,r],[-p,r],[-r,p],[-r,-p],[-p,-r]],gradient,r===165?2.4:.9,r===165 ? .95 : .61);
  }
 }

 function phase(ms,from,to){return Math.min(1,Math.max(0,(ms-from)/(to-from)))}
 function smooth(x){return x*x*(3-2*x)}
 function blend(a,b,t){return a+(b-a)*t}

 // Start close to the clockwork, then settle into the hero without a cut.
 function thinkingIntro(){
  const target=thinker.getBoundingClientRect();
  const w=visual.clientWidth,h=visual.clientHeight;
  const visible=target.bottom>0&&target.top<h*.85;
  visual.append(clockwork);
  const size=clockwork.offsetWidth;
  clockwork.dispatchEvent(new Event('wind'));
  const x=visible?target.left+(target.width-w)/2:0;
  const y=visible?target.top+(target.height-h)/2:0;
  return ms=>{
   const lift=1-smooth(phase(ms,0,750));
   const land=smooth(phase(ms,1090,1760));
   const scale=blend(size*(1+.33*lift),visible?target.width:size*.94,land);
   clockwork.style.transform='translate3d('+x*land+'px,'+(y*land+scale*.115*lift)+'px,0) scale('+scale/size+')';
   clockwork.style.opacity=phase(ms,20,225);
   visual.style.opacity=1-smooth(phase(ms,visible?1730:1510,1890));
  };
 }

 // A pulse seeds the initials. Sample the site's typeface once, then send
 // the points down a bundle of curved paths to the real chip on the page.
 function neuralIntro(){
  const screen=document.createElement('canvas');
  visual.append(screen);
  const w=visual.clientWidth,h=visual.clientHeight,x=w/2,y=h/2;
  const dpr=Math.min(devicePixelRatio||1,2,2050/Math.max(w,h));
  screen.width=Math.round(w*dpr);screen.height=Math.round(h*dpr);
  const ctx=screen.getContext('2d');
  ctx.scale(dpr,dpr);
  const chip=document.querySelector('.visual .processor').getBoundingClientRect();
  const tx=chip.left+chip.width/2,ty=chip.top+chip.height/2;
  const unit=Math.min(w*.68,h*.62,430);
  const sky=ctx.createRadialGradient(x,y,0,x,y,Math.max(w,h)*.67);
  sky.addColorStop(0,'#0b1b38');sky.addColorStop(.56,'#030615');sky.addColorStop(1,'#010209');
  let seed=73;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const colors=['#67edff','#5fcfff','#a4e6ff','#82adff','#977fff','#c098ff','#e8c6ff'];
  const stars=Array.from({length:115},()=>[rand()*w,rand()*h,.3+rand(),rand()*6]);
  const stamp=document.createElement('canvas');
  stamp.width=320;stamp.height=200;
  const ink=stamp.getContext('2d');
  ink.font='700 186px Space, Arial, sans-serif';ink.textAlign='center';
  ink.fillText('DG',160,166);
  const alpha=ink.getImageData(0,0,320,200).data;
  const points=[];
  const interval=w<520?3.35:2.7;
  const radius=unit*interval/320;
  for(let v=1;v<199;v+=interval){
   for(let u=1;u<319;u+=interval){
    if(alpha[(Math.round(v)*320+Math.round(u))*4+3]<115)continue;
    const dx=(u-160)/320,dy=(v-100)/320;
    const jitter=rand();
    points.push({x:x+dx*unit,y:y+dy*unit,
     start:248+u*.79+jitter*126,fly:1040+u*.52+rand()*136,
     size:radius*(.23+rand()*.27),phase:rand()*6.28,
     color:colors[Math.max(0,Math.min(6,Math.floor(u/52+rand()*1.5-.65)))]});
   }
  }
  const nerves=Array.from({length:24},(_,i)=>{
   const angle=i*2.4,spread=(.24+.44*rand())*unit;
   const sx=x+Math.cos(angle)*spread,sy=y+Math.sin(angle)*spread;
   return {sx,sy,mx:sx+(tx-x)*.46,my:sy+(ty-y)*.35+(rand()-.5)*unit*.48,
           color:colors[i%colors.length]};
  });
  function glow(px,py,r,color,a){
   const g=ctx.createRadialGradient(px,py,0,px,py,r);
   g.addColorStop(0,color);g.addColorStop(1,color+'00');
   ctx.globalAlpha=a;ctx.fillStyle=g;ctx.fillRect(px-r,py-r,2*r,2*r);
  }
  function dot(px,py,r,color,a){
   ctx.globalAlpha=a;ctx.fillStyle=color;
   ctx.beginPath();ctx.arc(px,py,r,0,2*Math.PI);ctx.fill();
  }
  const beat=[[-.51,0],[-.33,0],[-.25,-.038],[-.19,0],[-.11,0],[-.065,.064],[.006,-.225],[.062,.185],[.118,-.03],[.17,0],[.25,0],[.315,-.05],[.38,0],[.51,0]];
  const ecg=[[-1,0],...beat.map(([px,py])=>[x+unit*.8*px,py*unit]),[w+1,0]];
  function pulse(px){
   let i=1;
   while(i<ecg.length-1&&ecg[i][0]<px)i++;
   const [ax,ay]=ecg[i-1],[bx,by]=ecg[i];
   return y+blend(ay,by,(px-ax)/(bx-ax));
  }
  return ms=>{
   const reveal=smooth(phase(ms,1340,1840));
   const exit=1-smooth(phase(ms,1700,1890));
   ctx.clearRect(0,0,w,h);
   ctx.globalCompositeOperation='source-over';
   ctx.globalAlpha=1-reveal;ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
   ctx.globalCompositeOperation='lighter';
   for(const [px,py,r,f] of stars)dot(px,py,r,'#bdeaff',(.28+.2*Math.cos(ms*.004+f))*(1-reveal));
   const bloom=phase(ms,255,710)*(1-phase(ms,1100,1590));
   glow(x-unit*.19,y,unit*.55,'#125fd9',bloom*.33);
   glow(x+unit*.2,y,unit*.58,'#6226c8',bloom*.34);
   if(ms<750){
    const tip=w*phase(ms,50,615),fade=1-smooth(phase(ms,455,745));
    const stroke=ctx.createLinearGradient(tip-w*.62,0,Math.max(1,tip),0);
    stroke.addColorStop(0,'#156df000');stroke.addColorStop(.65,'#3fbeff');stroke.addColorStop(1,'#c5fbff');
    ctx.beginPath();ctx.moveTo(0,y);
    for(const [px,py] of ecg)if(px>0&&px<tip)ctx.lineTo(px,y+py);
    ctx.lineTo(tip,pulse(tip));
    ctx.globalAlpha=fade;ctx.lineJoin='round';ctx.strokeStyle=stroke;
    ctx.shadowColor='#34bfff';ctx.shadowBlur=11;ctx.lineWidth=2.6;ctx.stroke();
    ctx.shadowBlur=0;ctx.lineWidth=1.15;ctx.stroke();
    glow(tip,pulse(tip),unit*.115,'#41c8ff',fade*.85);
    dot(tip,pulse(tip),3,'#f8fbff',fade);
   }
   const release=phase(ms,1070,1470);
   if(release>0){
    for(const n of nerves){
     ctx.beginPath();ctx.moveTo(n.sx,n.sy);ctx.quadraticCurveTo(n.mx,n.my,tx,ty);
     ctx.lineWidth=.95;ctx.strokeStyle=n.color;ctx.globalAlpha=.32*release*exit;ctx.stroke();
     dot(n.sx,n.sy,1.65,n.color,.82*release*exit);
    }
    glow(tx,ty,unit*.17,'#3cbbff',.72*release*exit);
   }
   for(let i=0;i<points.length;i++){
    const p=points[i];
    const assemble=phase(ms,p.start,p.start+282);
    if(!assemble)continue;
    const drift=1-smooth(assemble);
    const fly=phase(ms,p.fly,p.fly+530);
    const a=smooth(fly),b=1-a;
    if(a===1)continue;
    const n=nerves[i%nerves.length];
    const xx=p.x+drift*unit*(.16*Math.cos(p.phase)-.14);
    const yy=p.y+drift*(pulse(p.x)-p.y)+Math.sin(assemble*Math.PI)*Math.sin(p.phase)*unit*.28;
    const bend=2*a*b;
    const px=b*b*xx+bend*(2*n.sx-.5*(xx+tx))+a*a*tx;
    const py=b*b*yy+bend*(2*n.sy-.5*(yy+ty))+a*a*ty;
    const opacity=(.79+.21*Math.sin(ms*.005+p.phase))*Math.min(1,assemble*4)*(1-phase(fly,.69,1));
    dot(px,py,p.size*(1-.56*a),p.color,opacity*exit);
   }
  };
 }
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
  const R=389;const rings=[
    [665,189,-.43,'#56dfec',.60],
    [635,185,-.43,'#7bafed',.28],
    [580,305,.58,'#989cff',.32],
    [512,339,-1.1,'#78ffef',.16]
  ];
  function orbit(c,ring,start,end){
    const [a,b,tilt,color,opacity]=ring;
    c.beginPath();c.ellipse(0,0,a,b,tilt,start,end);
    c.lineWidth=1.6;c.strokeStyle=color;c.globalAlpha=opacity;c.stroke();c.globalAlpha=1;
  }
  function prepareArt(){
    ctx.save();ctx.clearRect(0,0,w,h);seed=318;
    ctx.translate(w/2,h/2);
  ctx.globalCompositeOperation='lighter';
  glow(ctx,-90,-80,550,'#065256a3');glow(ctx,137,67,520,'#31309bb0');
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
    glow(ctx,x,y,r*3,'#58eeeeb0');
    ctx.beginPath();ctx.moveTo(x-r*1.7,y);ctx.lineTo(x+r*1.7,y);ctx.moveTo(x,y-r);ctx.lineTo(x,y+r);ctx.strokeStyle='#ddfffa';ctx.stroke();dot(ctx,x,y,r*.21,'white');
  }
  flare(-467,-195,13);flare(415,287,14);flare(201,-451,11);
    ctx.restore();
  }
  let painted=false;
  let paused=reduced.matches,inView=true,req,prev=0,time=0;
  function draw(){
    if(document.documentElement.dataset.theme==='light')return;
    if(!painted){prepareArt();painted=true}
    context.clearRect(0,0,w,h);
    context.drawImage(art,0,0);
    context.save();
    context.translate(w/2,h/2);context.globalCompositeOperation='lighter';
    rings.forEach(([a,b,t],i)=>{
      const angle=(time*(.00018+i*.00004)+[2.45,.51,2.1,1.17][i])%tau;
      const x=a*cos(angle)*cos(t)-b*sin(angle)*sin(t);
      const y=a*cos(angle)*sin(t)+b*sin(angle)*cos(t);
      if(angle>Math.PI&&x*x+y*y<R*R)return;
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
    if(!paused&&inView&&!document.hidden&&document.documentElement.dataset.theme!=='light')req=requestAnimationFrame(animate);
    pause.setAttribute('aria-label',pause.title=paused?'Play animation':'Pause animation');
    pause.querySelector('path').setAttribute('d',paused?'M5 3L17 10 5 17Z':'M5 4h3v12H5zM12 4h3v12h-3z');
  }
  document.addEventListener('palettechange',()=>{draw();update()});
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
// Project Library and Project Orbit share a reader. Capture the same project content before visitors change
// the CMS cohort selector. Links retain their normal anchors without dialog support.
(()=>{
 const reader=document.querySelector('#reader');
 if(!reader?.showModal)return;
 const frame=reader.querySelector('.frame'), content=frame.querySelector('.contents');
 const hint=document.querySelector('.library figcaption span'), defaultHint=hint.textContent;
 const isOrbit=()=>document.documentElement.dataset.theme==='dark';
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
   if(isOrbit()){
     const label=page.querySelector('.eyeh');
     label.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="7.8"/><ellipse cx="12" cy="12" rx="12" ry="3.3" transform="rotate(-32 12 12)"/></svg> Project Orbit';
   }
   const list=page.querySelector('.list');
   shelf.forEach(({title,color,icon,study},i)=>{
     const b=document.createElement('button');
     b.type='button'; b.style.setProperty('--marker',color);
     b.append(icon.cloneNode(true),title);
     const feature=study.querySelector('.featured-mark');
     if(feature)b.append(feature.cloneNode(true));
     b.onclick=()=>openBook(i);
     list.append(b);
   });
   show(page);
 }
 function openBook(i,dir=0){
   current=i;
   const {study,id,icon,color,title,stat,findings}=shelf[i];
   const page=document.getElementById('spread').content.cloneNode(true);
   const pick=selector=>page.querySelector(selector);
   const orbit=isOrbit();
   reader.className=orbit?'project orbit':'project book';
   if(orbit){
     pick('.feature .eyeh').textContent='Project Orbit';
     pick('[data-shift="1"]').textContent='Next';
   }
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
   pick('.insights').prepend(study.querySelector('.project-meta').cloneNode(true));
   findings.forEach(node=>pick('.insights').append(node.cloneNode(true)));
   study.querySelectorAll('.acts a').forEach((a,n)=>{
     const link=a.cloneNode(true);
     link.target='_blank';link.rel='noopener';
     if(!n)link.className='primary';
     else if(link.hostname==='github.com')link.prepend(document.querySelector('.heroacts .gh').cloneNode(true));
     pick('.actions').append(link);
   });
   show(page,orbit?null:dir===0?'opening':dir===1?'turn':'turn reverse');
 }
 function move(dir){openBook((current+dir+shelf.length)%shelf.length,dir)}
 document.querySelectorAll('#about .index-key').forEach(button=>{
   button.hidden=false;
   button.addEventListener('click',openIndex);
 });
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

// The Thinking Mind. Coordinates follow the original 1254px engraving.
// Paint the metalwork once; rotate only the wheels when the scene is visible.
(()=>{
 const root=document.documentElement,mind=document.querySelector('.clockwork');
 const canvas=mind.querySelector('canvas'),ctx=canvas.getContext('2d');
 const control=document.querySelector('.thinker');
 if(!ctx)return;
 const tau=Math.PI*2,ink='#42220d',cream='#fff1c8',red='#9b2719';
 const wheels=[],points=[[491,524],[561,463],[646,470],[720,398],[787,395],[848,353],[913,320]];
 const line=(c,path,color,weight)=>{
  c.strokeStyle=color;c.lineWidth=weight;c.stroke(path);
 };
 function disc(c,x,y,r,fill,border,width=3){
  c.beginPath();c.arc(x,y,r,0,tau);
  if(fill){c.fillStyle=fill;c.fill()}
  if(border){c.strokeStyle=border;c.lineWidth=width;c.stroke()}
 }
 function brass(c,r){
  const gold=c.createLinearGradient(-r,-r,r,r);
  ['#85501b','#e19424','#ffe493','#d07e1e','#ffc34d','#955118'].forEach((v,i)=>gold.addColorStop(i/5,v));
  return gold;
 }
 function sprite(r,n){
  const img=document.createElement('canvas'),c=img.getContext('2d'),side=r+16;
  img.width=img.height=2*side;
  c.translate(side,side);
  c.lineJoin='round';
  const gear=new Path2D(),gold=brass(c,r);
  for(let i=0;i<n;i++){
   for(const [t,radius] of [[-.34,r-6],[-.17,r+6],[.17,r+6],[.34,r-6]]){
    const a=(i+t)*tau/n;
    gear.lineTo(radius*Math.cos(a),radius*Math.sin(a));
   }
  }
  gear.closePath();c.fillStyle=gold;c.fill(gear);
  line(c,gear,ink,3.7);
  disc(c,0,0,r-10,null,'#ffe3a3',2.5);
  disc(c,0,0,r-14,r>85?'#2e4937':'#f9dd95',ink,3);
  // Fine engraved hatch in the recess behind the spokes.
  c.save();
  c.beginPath();c.arc(0,0,r-16,0,tau);c.clip();
  for(let x=-r*2;x<=r*2;x+=5){
   c.beginPath();c.moveTo(x,-r);c.lineTo(x+r,r);
   c.strokeStyle='#56340e72';c.lineWidth=1.4;c.stroke();
  }
  c.restore();
  const arms=r>85?8:r>55?6:5,hub=Math.max(14,r*.27);
  for(let i=0;i<arms;i++){
   c.rotate(tau/arms);
   const w=r*.064;
   c.fillStyle=ink;c.fillRect(-w-1.8,-r+13,2*w+3.6,r-13);
   c.fillStyle='#e29b37';c.fillRect(-w,-r+14,2*w,r-14);
   c.fillStyle='#ffe2a0';c.fillRect(-w,-r+14,2,r-14);
  }
  disc(c,0,0,r-15,null,ink,2);
  disc(c,0,0,hub,gold,ink,3.5);
  disc(c,0,0,hub*.69,'#aa5f17',ink,2.5);
  disc(c,0,0,hub*.5,'#ffd880',ink,2);
  c.fillStyle=ink;c.fillRect(-hub*.31,-1.6,hub*.62,3.2);
  return img;
 }
 // Adjacent wheels share a tooth pitch. Their speeds and phases are linked.
 function wheel(x,y,n,parent){
  const r=n*6,p=wheels[parent],bearing=p?Math.atan2(y-p.y,x-p.x):0;
  const offset=p?bearing+Math.PI-((p.offset-bearing)*p.n+Math.PI)/n:0;
  const sign=p?-p.sign:1;
  wheels.push({x,y,n,r,sign,offset,img:sprite(r,n)});
 }
 wheel(400,302,13);
 wheel(555,227,16,0);
 wheel(724,247,13,1);
 wheel(604,368,9,1);
 wheel(718,610,18);
 wheel(864,477,15,4);
 wheel(977,546,7,5);
 wheel(864,628,10,5);

 const plate=document.createElement('canvas');
 plate.width=canvas.width;plate.height=canvas.height;
 const bg=plate.getContext('2d');
 bg.translate(-250,-75);bg.lineCap='round';bg.lineJoin='round';
 const interior=new Path2D('M297 315C296 199 425 122 556 122Q781 124 846 228C890 319 942 294 1009 382C1084 515 1014 649 910 694Q792 727 794 829Q760 780 666 739Q617 714 590 663Q567 632 521 612Q467 588 457 524Q444 453 372 423Q299 395 297 315Z');
 bg.clip(interior);
 for(let j=0;j<1200;j+=10){
  const hatch=new Path2D('M'+j+' 80l-430 820');
  line(bg,hatch,'#8859242b',1.6);
 }
 for(const {x,y,r} of wheels){
  disc(bg,x,y,r+14,null,'#915c2699',1.6);
  disc(bg,x,y,r+20,null,'#985b244f',1);
 }
 const rods=new Path2D('M256 350L400 302L555 227L724 247H876M555 227L604 368V480L718 610V805M604 368H864V477L977 546V697M458 580H602L718 610L864 477V628L788 704V845M400 302V122M724 247V113');
 line(bg,rods,ink,15);line(bg,rods,'#c4822d',9);line(bg,rods,'#ffdb83',3);
 points.forEach(([x,y],i)=>{
  const rail=new Path2D('M'+x+' '+y+'V'+[580,580,610,600,600,477,477][i]);
  line(bg,rail,'#603719',4.5);line(bg,rail,'#f1bf60',1.6);
 });
 // A miniature sun stamped into the brass plate.
 bg.save();bg.translate(499,386);
 const sun=new Path2D();
 for(let i=0;i<32;i++){
  const r=i%2?34:51;sun.lineTo(r*Math.cos(i*tau/32),r*Math.sin(i*tau/32));
 }
 sun.closePath();bg.fillStyle='#d98720';bg.fill(sun);line(bg,sun,'#853515',3);
 disc(bg,0,0,29,brass(bg,29),'#8c3811',3);disc(bg,0,0,23,null,'#ffe19a',1.5);
 bg.restore();
 ctx.translate(-250,-75);ctx.lineJoin='round';ctx.lineCap='round';
 let clock=0,last=0,frame=0,near=0,wind=3000,visible=true;
 const paused=()=>root.classList.contains('pause-library');
 function paint(){
  ctx.clearRect(250,75,816,810);
  ctx.drawImage(plate,250,75);
  wheels.forEach(({img,x,y,r,sign,n,offset},i)=>{
   const elapsed=Math.max(0,wind-90*i);
   const kick=1-Math.pow(1-Math.min(1,elapsed/900),3);
   ctx.save();
   ctx.translate(x,y);ctx.rotate(offset+sign*(clock+kick*tau*2)/n);
   ctx.drawImage(img,-r-16,-r-16);ctx.restore();
  });
  const count=points.length-1;
  const end=paused()?count:count*Math.min(1,Math.max(0,(wind-120)/1050));
  const trace=new Path2D();
  points.forEach(([x,y],i)=>{
   if(i<=end)trace.lineTo(x,y);
   else if(i<end+1){
    const [u,v]=points[i-1];trace.lineTo(x+(u-x)*(i-end),y+(v-y)*(i-end));
   }
  });
  line(ctx,trace,cream,22);line(ctx,trace,red,10);
  points.forEach(([x,y],i)=>{
   if(i>end)return;
   const t=wind<1550?end-i:(wind-1550)%5800/410-i;
   const pulse=paused()?0:Math.max(0,1-Math.abs(t));
   if(pulse>0){
    ctx.save();ctx.globalAlpha=pulse*.6;disc(ctx,x,y,17+14*pulse,'#ffa929');ctx.restore();
   }
   disc(ctx,x,y,15+3*pulse,cream,cream,9);
   disc(ctx,x,y,14+3*pulse,pulse>.55?'#ffcc62':cream,red,7);
  });
 }
 function tick(now){
  frame=requestAnimationFrame(tick);
  if(last&&now-last<30)return;
  const dt=last?Math.min(75,now-last):0;
  last=now;clock+=dt*(.0022+near*.004);wind+=dt;paint();
 }
 function sync(){
  cancelAnimationFrame(frame);last=0;
  control.disabled=paused();
  if(!visible||document.hidden)return;
  if(paused())wind=3000;
  paint();
  if(!paused())frame=requestAnimationFrame(tick);
 }
 function windUp(){if(!paused()){wind=0;sync()}}
 mind.addEventListener('wind',windUp);
 control.addEventListener('click',windUp);
 control.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch'||paused())return;
  const b=control.getBoundingClientRect();
  near=Math.max(0,1-2*Math.hypot((e.clientX-b.left)/b.width-.52,(e.clientY-b.top)/b.height-.33));
 });
 control.addEventListener('pointerleave',()=>near=0);
 new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['class']});
 document.addEventListener('visibilitychange',sync);
 if('IntersectionObserver' in window){
  new IntersectionObserver(entries=>{visible=entries[entries.length-1].isIntersecting;sync()}).observe(mind);
 }else document.addEventListener('palettechange',()=>{visible=!!mind.offsetWidth;sync()});
 sync();
})();

// Play each sign-off once, when that theme's quote actually comes into view.
(()=>{
 const root=document.documentElement;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if(reduced.matches||!('IntersectionObserver' in window))return;
 const watch=new IntersectionObserver(entries=>{
   for(const {target:quote,isIntersecting,intersectionRatio} of entries){
     if(!isIntersecting||intersectionRatio<.22)continue;
     watch.unobserve(quote);
     quote.classList.remove('waiting');
     if(reduced.matches||root.classList.contains('pause-library'))continue;

     const line=quote.querySelector('blockquote');
     const original=[...line.childNodes];
     let delay=0;
     for(const node of original){
       if(node.nodeType!==Node.TEXT_NODE)continue;
       const words=node.textContent.split(/(\s+)/).map(token=>{
         if(!token.trim())return token;
         const word=document.createElement('span');
         word.className='word';
         word.textContent=token;
         word.style.setProperty('--delay',delay+'ms');
         delay+=quote.classList.contains('analog-quote') ? 14*token.length+15 : 56;
         return word;
       });
       node.replaceWith(...words);
     }
     quote.classList.add('reveal');
     // Return to plain, selectable sentences when the reveal finishes.
     setTimeout(()=>{
       quote.classList.remove('reveal');
       line.replaceChildren(...original);
     },delay+500);
   }
 },{threshold:.22});
 document.querySelectorAll('.closing-quote').forEach(quote=>{
   quote.classList.add('waiting');
   watch.observe(quote);
 });
})();
