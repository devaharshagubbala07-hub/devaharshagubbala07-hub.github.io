loadStudy(fetch('data.json'), data=>{
  const places={IND:'Indianapolis',ORD:'Chicago O’Hare',CMH:'Columbus',DTW:'Detroit',CVG:'Cincinnati',STL:'St. Louis'};
  const airlines={DL:'Delta',NK:'Spirit',AS:'Alaska',OO:'SkyWest',F9:'Frontier',B6:'JetBlue',OH:'PSA Airlines',AA:'American',MQ:'Envoy Air',YX:'Republic',UA:'United',WN:'Southwest',G4:'Allegiant'};
  const times=['Before 9 am','9 am – noon','Noon – 3 pm','3 pm – 6 pm','6 pm onward'];
  const origins=Object.keys(places);
  $('origin').innerHTML='<option value="all">All six airports</option>'+origins.map(k=>'<option value="'+k+'">'+k+' · '+places[k]+'</option>').join('');
  $('origin').value='IND';
  let metric='late';
  const selected=()=>data.filter(r=>$('origin').value==='all'||r.airport===$('origin').value);
  function stats(rows,key){
    const n=sum(rows,metric),d=sum(rows,metric==='late'?'measured':'scheduled');
    return {key,n,d,rate:n/d};
  }
  function groups(rows,k,keys){
    return keys.map(key=>stats(rows.filter(r=>r[k]===key),key)).filter(r=>r.d);
  }
  function comparison(target,rows,name,buttons=false){
    const max=Math.max(.001,...rows.map(r=>r.rate));
    $(target).innerHTML=rows.map(({key,n,d,rate})=>{
      const start=buttons?'<button class="line" data-code="'+key+'" aria-pressed="'+(key===$('origin').value)+'">':'<div class="line">';
      return start+'<span>'+name(key)+'</span><i><i style="width:'+100*rate/max+'%"></i></i><b>'+pct(n,d)+'</b><span>'+count(n)+' / '+count(d)+'</span>'+(buttons?'</button>':'</div>');
    }).join('');
  }
  const ascending=(a,b)=>a.rate-b.rate;
  function draw(){
    const rows=selected(), code=$('origin').value, late=metric==='late';
    const location=places[code]||'All six airports';
    const [sched,total,cancel,delays]=['scheduled','measured','canceled','late'].map(k=>sum(rows,k));
    for(const el of $('metric').children) el.setAttribute('aria-pressed',el.dataset.kind===metric);
    $('stats').innerHTML=[
      ['Scheduled',count(sched),location],
      ['Late arrivals',pct(delays,total),count(delays)+' of '+count(total)+' measured'],
      ['Canceled',pct(cancel,sched),count(cancel)+' of '+count(sched)+' scheduled'],
      ['Other outcomes',count(sched-total-cancel),'Diverted or unmeasured']
    ].map(([label,value,n])=>'<div><span class="mini">'+label+'</span><b>'+value+'</b><span>'+n+'</span></div>').join('');
    const bands=groups(rows,'band',[0,1,2,3,4]);
    $('timeTitle').textContent=late?'Arrivals 15+ minutes late':'Canceled departures';
    comparison('bands',bands,i=>times[i]);
    comparison('airports',groups(data,'airport',origins).sort(ascending),k=>k,true);
    const sorted=[...bands].sort(ascending), lo=sorted[0], hi=sorted.at(-1);
    $('brief').innerHTML='<strong>'+location+' · '+(late?'Late arrivals':'Cancellations')+'</strong> ranged from '+pct(lo.n,lo.d)+' ('+times[lo.key]+') to '+pct(hi.n,hi.d)+' ('+times[hi.key]+'), a difference of '+((hi.rate-lo.rate)*100).toFixed(1)+' percentage points. '+
      (late?'Review connection buffers on the highest-delay departures. Compare the same routes and days of the week before changing schedules.':'Check rebooking coverage in the highest-rate window against the number of cancellations. Investigate route and weather patterns before reallocating staff.');
    const carriers=groups(rows,'carrier',Object.keys(airlines)).sort(ascending);
    const keep=carriers.filter(r=>r.d>=+$('min').value);
    $('airTitle').textContent=late?'Late arrivals by carrier':'Cancellations by carrier';
    comparison('carriers',keep,k=>airlines[k]+' · '+k);
    $('carrierNote').textContent=location+' · Showing '+keep.length+' of '+carriers.length+' carriers. Counts show '+(late?'late / measured arrivals.':'canceled / scheduled departures.')+' Route mix differs by carrier.';
  }
  $('metric').onclick=e=>{if(e.target.dataset.kind){metric=e.target.dataset.kind;draw()}};
  $('airports').onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    $('origin').value=b.dataset.code;draw();
    $('airports').querySelector('[aria-pressed=true]').focus({preventScroll:true});
  };
  $('origin').onchange=draw;
  $('min').onchange=draw;
  $('export').onclick=()=>csv('departures-2025-'+$('origin').value,[
    ['origin','reporting_carrier','scheduled_local','scheduled','measured','late_15plus','canceled','other'],
    ...selected().map(r=>[r.airport,r.carrier,times[r.band],r.scheduled,r.measured,r.late,r.canceled,r.scheduled-r.measured-r.canceled])]);
  draw();
});
