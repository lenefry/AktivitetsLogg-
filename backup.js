(() => {
 const keys=['aktivlogg','aktivlogg-typer','aktivlogg-aktivitetstyper','aktivlogg-steder','aktivlogg-oversikt-innstillinger','aktivlogg-badenavn'];
 const stamp='aktivlogg-siste-sikkerhetskopi';
 const status=document.createElement('p'); status.setAttribute('role','status');
 const update=()=>{const last=Number(localStorage.getItem(stamp)||0);status.textContent=last&&Date.now()-last<7*86400000?'Sist startet eksport: '+new Date(last).toLocaleDateString('nb-NO'):'Husk sikkerhetskopi: lagre en JSON-fil i Filer eller iCloud Drive minst ukentlig.';};
 document.querySelector('#exportBtn').before(status); update();
 const reminder=status.cloneNode();document.querySelector('#view-dashboard .hero').after(reminder);const refresh=()=>{update();reminder.textContent=status.textContent;reminder.hidden=!!Number(localStorage.getItem(stamp))&&Date.now()-Number(localStorage.getItem(stamp))<7*86400000;};refresh();
 const exportBtn=document.querySelector('#exportBtn');
 exportBtn.onclick=async()=>{try{const data=Object.fromEntries(keys.map(k=>[k,JSON.parse(localStorage.getItem(k)||'null')]));const filename='aktivitetslogg-sikkerhetskopi-'+new Date().toISOString().slice(0,10)+'.json';const file=new File([JSON.stringify({format:'aktivitetslogg',version:1,data},null,2)],filename,{type:'application/json'});let shared=false;if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file]});shared=true;}catch(err){if(err.name==='AbortError')return;}}if(!shared){const url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}localStorage.setItem(stamp,String(Date.now()));refresh();}catch(err){alert('Kunne ikke eksportere sikkerhetskopien. Prøv igjen eller bruk CSV.');}};
 exportBtn.closest('.settings-card').classList.add('backup-card');

 const validText=v=>typeof v==='string';
 const readFile=f=>typeof f.text==='function'?f.text():new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsText(f);});
 function normalizeBackup(b){
  const legacy=Array.isArray(b);const d=legacy?{'aktivlogg':b}:b?.data;
  if(d&&typeof d==='object')for(const k of keys){if(typeof d[k]==='string'){try{d[k]=JSON.parse(d[k]);}catch{}}}
  if(!legacy&&(b?.format!=='aktivitetslogg'||b.version!==1))throw Error('Ukjent filformat. Velg en JSON-sikkerhetskopi.');
  if(!d||!Array.isArray(d.aktivlogg))throw Error('Filen mangler aktivitetsloggen.');
  const ids=new Set();
  d.aktivlogg=d.aktivlogg.map((e,i)=>{
   if(!e||!validText(e.activity)||!e.activity.trim()||!validText(e.date)||!Number.isFinite(Date.parse(e.date)))throw Error('Ugyldig aktivitet eller dato i registrering '+(i+1)+'.');
   const id=String(e.id||crypto.randomUUID());const uniqueId=ids.has(id)?crypto.randomUUID():id;ids.add(uniqueId);
   const num=k=>{const v=String(e[k]??'').trim().replace(/\u2212/g,'-').replace(',','.');if(v&&!Number.isFinite(Number(v)))throw Error('Ugyldig '+k+' i registrering '+(i+1)+'.');return v;};
   return {id:uniqueId,activity:e.activity,date:e.date,place:String(e.place??''),note:String(e.note??''),duration:Number(num('duration'))||0,air:num('air'),water:num('water')};
  });
  for(const k of keys.slice(1,4)){if(d[k]!=null&&(!Array.isArray(d[k])||!d[k].every(validText)))throw Error('Ugyldig liste: '+k);}
  if(d[keys[5]]!=null&&!validText(d[keys[5]]))throw Error('Ugyldig badeaktivitet.');
  const o=d[keys[4]];if(o!=null){if(typeof o!=='object'||Array.isArray(o))throw Error('Ugyldige oversiktsinnstillinger.');d[keys[4]]={year:/^(all|\d{4})$/.test(String(o.year))?String(o.year):'all',period:['week','month','half','year'].includes(o.period)?o.period:'week'};}
  return {d,legacy};
 }
 const picker=document.querySelector('#importInput');document.querySelector('#restoreBtn').onclick=()=>{picker.value='';picker.click();};
 picker.onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const {d,legacy}=normalizeBackup(JSON.parse((await readFile(f)).replace(/^\uFEFF/,'')));if(!confirm('Gjenopprette '+d.aktivlogg.length+' registreringer? Dagens logg erstattes. Ta sikkerhetskopi først.'))return;const previous=keys.map(k=>localStorage.getItem(k));try{for(const k of keys){if(legacy&&k!=='aktivlogg')continue;if(d[k]==null){if(k==='aktivlogg-aktivitetstyper'||k==='aktivlogg-steder'||k==='aktivlogg-typer')continue;localStorage.removeItem(k);}else localStorage.setItem(k,JSON.stringify(d[k]));}}catch(err){keys.forEach((k,i)=>previous[i]===null?localStorage.removeItem(k):localStorage.setItem(k,previous[i]));throw err;}entries=JSON.parse(localStorage.getItem('aktivlogg'));customTypes=JSON.parse(localStorage.getItem('aktivlogg-typer')||'[]');activityCatalog=JSON.parse(localStorage.getItem('aktivlogg-aktivitetstyper')||'[]');savedPlaces=JSON.parse(localStorage.getItem('aktivlogg-steder')||'[]');refreshActivityOptions();renderCustomTypes();render();status.textContent='Gjenopprettet '+entries.length+' registreringer.';alert(status.textContent);location.reload();}catch(err){alert('Kunne ikke gjenopprette: '+(err.message||'Ukjent feil'));}finally{e.target.value='';}};
 const reset=document.createElement('button');reset.type='button';reset.className='secondary';reset.textContent='Start på nytt med to eksempler';exportBtn.closest('.settings-card').append(reset);
 reset.onclick=()=>{if(!confirm('Dette erstatter hele den lokale loggen og faste valg med to eksempler. Har du lagret en sikkerhetskopi?'))return;if(!confirm('Bekreft at du vil slette dagens lokale registreringer.'))return;const old=keys.map(k=>localStorage.getItem(k));try{localStorage.setItem(keys[0],JSON.stringify(exampleEntries()));localStorage.setItem(keys[1],'[]');localStorage.setItem(keys[2],JSON.stringify(BASE_TYPES));localStorage.setItem(keys[3],JSON.stringify(DEFAULT_PLACES));localStorage.removeItem(keys[4]);localStorage.removeItem(keys[5]);}catch(err){keys.forEach((k,i)=>old[i]===null?localStorage.removeItem(k):localStorage.setItem(k,old[i]));alert('Kunne ikke nullstille.');return;}location.reload();};
})();
