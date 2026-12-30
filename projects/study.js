const $ = id => document.getElementById(id);
const count = v => v.toLocaleString('en-US');
const pct = (n,d) => d ? (100*n/d).toFixed(1)+'%' : '—';
const sum = (rows,k) => rows.reduce((s,r)=>s+r[k],0);
function csv(name,rows){
  const body=rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([body],{type:'text/csv;charset=utf-8'}));
  link.download=name+'.csv'; link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
async function loadStudy(request,render){
  try{
    const r=await request;
    if(!r.ok) throw Error('Missing data');
    render(await r.json());
    $('loading').hidden=true;
    $('study').hidden=false;
  }catch(e){$('loading').textContent='The data could not load. Open the live dashboard or refresh this page.';console.error(e)}
}
