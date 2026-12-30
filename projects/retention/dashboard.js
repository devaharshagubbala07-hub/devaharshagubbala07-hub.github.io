loadStudy(fetch('data.json'), ({cohorts,monthly,products})=>{
  let windowDays=90, limit=5;
  const money=p=> '£'+count(Math.round(p/100));
  const label=m=>new Date(m+'-01T00:00:00').toLocaleDateString('en-GB',{month:'short',year:'numeric'});
  const active=()=>cohorts.slice($('trim').checked?1:0);
  const rate=r=>r['r'+windowDays]/r.buyers;
  function renderCohorts(){
    const rows=active(), buyers=sum(rows,'buyers'), repeat=sum(rows,'r'+windowDays);
    for(const b of $('windows').children) b.setAttribute('aria-pressed',+b.dataset.days===windowDays);
    $('headline').innerHTML='<b>'+pct(repeat,buyers)+'</b><span>'+count(repeat)+' of '+count(buyers)+' buyers<br>returned within '+windowDays+' days</span>';
    $('cohorts').innerHTML=rows.map(r=>'<tr><th scope="row">'+label(r.cohort)+'</th><td>'+r.buyers+'</td>'+
      [30,60,90].map(w=>{
        const n=r['r'+w], v=n/r.buyers;
        return '<td class="'+(w===windowDays?'active':'')+'" style="--heat:'+Math.round(v*150)+'%" title="'+n+' repeat buyers">'+pct(n,r.buyers)+'</td>';
      }).join('')+'</tr>').join('');
    const audience=buyers-sum(rows,'r30');
    $('advice').textContent='At day 30, '+count(audience)+' buyers had yet to return. Of those, '+pct(sum(rows,'r90')-sum(rows,'r30'),audience)+' came back by day 90. Test a day-31 reminder against a random holdout and compare gross sales per eligible shopper through day 90. Some would return without a reminder.';
  }
  const total=r=>r.first+r.prior;
  const max=Math.max(...monthly.map(total));
  $('month').innerHTML=monthly.map((r,i)=>'<option value="'+i+'">'+label(r.month)+'</option>').join('');
  function sales(i){
    const r=monthly[i], prev=monthly[i-1];
    $('month').value=i;
    $('sales').innerHTML='<b>'+money(total(r))+'</b><span>'+pct(r.prior,total(r))+' from<br>prior-month buyers</span>';
    $('bars').innerHTML=monthly.map((m,j)=>{
      const info=label(m.month)+': '+money(m.prior)+' prior, '+money(m.first)+' first';
      return '<button aria-pressed="'+(i===j)+'" title="'+info+'" aria-label="'+info+'" data-i="'+j+'"><i style="height:'+100*m.first/max+'%"></i><i style="height:'+100*m.prior/max+'%"></i><span>'+label(m.month).slice(0,3)+'</span></button>';
    }).join('');
    const change=n=>(n<0?'−':'+')+money(Math.abs(n));
    $('delta').innerHTML='<strong>'+money(r.prior)+'</strong> from prior-month buyers and <strong>'+money(r.first)+'</strong> from first-month buyers. '+
      (prev?'Compared with '+label(prev.month)+', those groups changed by '+change(r.prior-prev.prior)+' and '+change(r.first-prev.first)+', respectively.':'No earlier customer history is available.');
  }
  function ranked(){
    const order=$('sort').value;
    return [...products].sort((a,b)=>order==='buyers'?b.buyers-a.buyers:
      (rate(b)-rate(a))*(order==='low'?-1:1));
  }
  function drawItems(){
    $('productsNote').textContent='Share of buyers who returned within '+windowDays+' days for any item. All nine cohorts · at least 100 first-day buyers per product. These are associations, not product effects.';
    $('products').replaceChildren();
    for(const r of ranked().slice(0,limit)){
      const row=document.createElement('div');
      row.innerHTML='<span></span><span>'+r.buyers+' buyers</span><i style="--v:'+rate(r)*100+'%"></i><b>'+pct(r['r'+windowDays],r.buyers)+'</b>';
      row.firstChild.textContent=r.item.toLowerCase();
      $('products').append(row);
    }
    $('more').hidden=limit>=products.length;
  }
  $('windows').onclick=e=>{
    if(!e.target.dataset.days)return;
    windowDays=+e.target.dataset.days;renderCohorts();drawItems();
  };
  $('trim').onchange=renderCohorts;
  $('month').onchange=e=>sales(+e.target.value);
  $('bars').onclick=e=>{
    const bar=e.target.closest('button'); if(!bar)return;
    const j=+bar.dataset.i; sales(j); $('bars').children[j].focus({preventScroll:true});
  };
  $('sort').onchange=()=>{limit=5;drawItems()};
  $('more').onclick=()=>{limit+=10;drawItems()};
  $('cohortCSV').onclick=()=>csv('cohorts',[['first_month','buyers','returned_30d','returned_60d','returned_90d'],
    ...active().map(r=>[r.cohort,r.buyers,r.r30,r.r60,r.r90])]);
  $('salesCSV').onclick=()=>csv('sales',[['month','first_month_gbp','prior_month_gbp','gross_gbp'],
    ...monthly.map(r=>[r.month,r.first/100,r.prior/100,total(r)/100])]);
  $('itemCSV').onclick=()=>csv('products',[['sku','product','buyers','returned_'+windowDays+'d','repeat_pct'],
    ...ranked().map(r=>[r.sku,r.item,r.buyers,r['r'+windowDays],(100*rate(r)).toFixed(2)])]);
  renderCohorts();sales(monthly.length-1);drawItems();
});
