'use strict';
const $=s=>document.querySelector(s), form=$('#taskForm'), dialog=$('#editor');
const key='pace-v1'; const defaults={theme:'Automatisch',week:'Maandag',timeline:'Compact',duration:'30',reminder:'Geen',sync:true,rollover:true,hide:true};
let data={tasks:[],settings:{...defaults},lastCategory:'Privé'};try{const saved=JSON.parse(localStorage.getItem(key));if(saved&&Array.isArray(saved.tasks))data={...data,...saved,settings:{...defaults,...saved.settings}}}catch(e){console.warn(e)}
const dateKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`, today=()=>dateKey(new Date()), parse=s=>new Date(s+'T12:00:00'), shift=(s,n)=>{let d=parse(s);d.setDate(d.getDate()+n);return dateKey(d)}, fmt=(s,o)=>parse(s).toLocaleDateString('nl-NL',o), cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
let tab='Vandaag',view='Dag',selected=today(),filter='Alles',expanded=!data.settings.hide,history=false,editing=null;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cls=c=>c==='Werk'?'work':'private', visible=a=>a.filter(t=>filter==='Alles'||t.category===filter), sorted=a=>[...a].sort((a,b)=>(a.time||'99').localeCompare(b.time||'99')), empty=()=>'<div class="empty">Niets gepland</div>';
function save(){try{localStorage.setItem(key,JSON.stringify(data))}catch(e){alert('Opslaan mislukt. Exporteer een back-up.')}}
function rollover(){if(data.settings.rollover){let changed=false;for(const t of data.tasks)if(!t.done&&t.date&&t.date<today()){t.date=today();changed=true}if(changed)save()}}
function theme(){document.documentElement.classList.toggle('light',data.settings.theme==='Licht'||(data.settings.theme==='Automatisch'&&matchMedia('(prefers-color-scheme: light)').matches))}
const seg=(items,val,k)=>`<div class="segment">${items.map(x=>`<button data-${k}="${x}" class="${x===val?'active':''}">${x}</button>`).join('')}</div>`;
function task(t,event=false){return `<div class="swipe-row"><button type="button" class="swipe-delete" data-delete="${esc(t.id)}" tabindex="-1">Verwijderen</button><div class="task ${cls(t.category)} ${t.done?'done':''} ${event?'event':''}"><span class="time">${esc(t.time||'—')}${t.time?'<small class="end-clock">'+esc(endClock(t))+'</small>':''}</span><span class="stripe"></span><button class="taskname" data-edit="${esc(t.id)}">${esc(t.title)}<small>${esc(t.category)}${event?' · Taak':''}</small></button><button class="check" data-check="${esc(t.id)}" aria-label="${t.done?'Taak heropenen':'Taak afvinken'}">${t.done?'✓':''}</button></div></div>`}
const list=a=>sorted(a).map(t=>task(t)).join('')||empty();
function renderToday(){let all=data.tasks.filter(t=>t.date===today()),done=all.filter(t=>t.done),active=visible(all.filter(t=>!t.done)),undated=visible(data.tasks.filter(t=>!t.date&&!t.done));return `<header><div><small>${cap(fmt(today(),{weekday:'long'}))}</small><h1>${fmt(today(),{day:'numeric',month:'long'})}</h1></div><button data-theme aria-label="Thema wisselen">${document.documentElement.classList.contains('light')?'☾':'☼'}</button></header><div class="row"><small>Dagelijkse voortgang</small><small>${done.length} / ${all.length}</small></div><div class="progress"><i style="width:${all.length?100*done.length/all.length:0}%"></i></div><div class="cards">${['Werk','Privé'].map(c=>`<button class="${cls(c)}" data-filter="${c}">${c}<strong>${all.filter(t=>!t.done&&t.category===c).length}</strong>Openstaand</button>`).join('')}</div>${seg(['Alles','Werk','Privé'],filter,'filter')}<div class="section">DAGPLANNING</div>${list(active.filter(t=>t.time))}${active.some(t=>!t.time)?'<div class="section">ZONDER TIJD</div>'+list(active.filter(t=>!t.time)):''}${undated.length?'<div class="section">ZONDER DATUM</div>'+list(undated):''}<hr><button data-expand>Voltooid (${visible(done).length}) ${expanded?'⌃':'⌄'}</button>${expanded?list(visible(done)):''}`}
function startWeek(s){return shift(s,-(parse(s).getDay()+(data.settings.week==='Maandag'?6:0))%7)}
function dots(s){return `<span class="dots">${['Werk','Privé'].filter(c=>visible(data.tasks).some(t=>t.date===s&&t.category===c)).map(c=>`<i class="${cls(c)}"></i>`).join('')}</span>`}
function dayButton(s,weekday=false){return `<button data-day="${s}" class="${s===selected?'selected':''}">${weekday?'<small>'+fmt(s,{weekday:'short'})+'</small>':''}${parse(s).getDate()}${dots(s)}</button>`}
function agenda(){let d=parse(selected),start=startWeek(selected),heading=cap(fmt(selected,{month:'long',year:'numeric'})),html=`<header><h1>${heading}</h1><button data-today>Vandaag</button></header>${seg(['Dag','Week','Maand'],view,'view')}<div class="row"><button data-move="-1" aria-label="Vorige">‹</button><small>${view==='Maand'?heading:fmt(start,{day:'numeric',month:'short'})+' – '+fmt(shift(start,6),{day:'numeric',month:'short'})}</small><button data-move="1" aria-label="Volgende">›</button></div>`;
if(view==='Maand'){let first=new Date(d.getFullYear(),d.getMonth(),1),offset=(first.getDay()+(data.settings.week==='Maandag'?6:0))%7,len=new Date(d.getFullYear(),d.getMonth()+1,0).getDate(),days=data.settings.week==='Maandag'?['Ma','Di','Wo','Do','Vr','Za','Zo']:['Zo','Ma','Di','Wo','Do','Vr','Za'];html+=`<div class="calendar">${days.map(x=>'<small>'+x+'</small>').join('')}${'<span></span>'.repeat(offset)}${Array.from({length:len},(_,i)=>dayButton(dateKey(new Date(d.getFullYear(),d.getMonth(),i+1)))).join('')}</div><div class="row"><small style="color:var(--work)">Werk</small><small style="color:var(--private)">Privé</small></div>`}else if(view==='Dag')html+=`<div class="calendar">${Array.from({length:7},(_,i)=>dayButton(shift(start,i),true)).join('')}</div>`;
html+=seg(['Alles','Werk','Privé'],filter,'filter');const on=s=>visible(data.tasks.filter(t=>t.date===s));if(view==='Week')return html+Array.from({length:7},(_,i)=>{let s=shift(start,i);return `<div class="dayrow"><button class="daynum" data-day="${s}" data-open="1"><small>${fmt(s,{weekday:'short'})}</small><strong>${parse(s).getDate()}</strong></button><div class="dayitems">${list(on(s))}</div></div>`}).join('');let a=sorted(on(selected));html+=`<h2>${cap(fmt(selected,{weekday:'long',day:'numeric',month:'long'}))}</h2>`;if(view==='Maand')return html+list(a);if(!a.length)return html+empty();if(a.some(t=>!t.time))html+='<div class="section">ZONDER TIJD</div>'+list(a.filter(t=>!t.time));let prev=480;for(const t of a.filter(t=>t.time)){let [h,m]=t.time.split(':').map(Number),mins=h*60+m,end=mins+Number(t.duration||data.settings.duration),clock=n=>`${String(Math.floor(n/60)%24).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;if(mins>prev)html+=`<div class="free" style="${data.settings.timeline==='Normaal'?'padding-block:24px':''}">${clock(prev)} – ${clock(mins)} · Vrij</div>`;html+=task(t,true);prev=Math.max(prev,end)}return html}
const setting=(label,control)=>`<div class="setting"><span>${label}</span>${control}</div>`, select=(k,opts)=>`<select data-setting="${k}">${opts.map(x=>`<option value="${x}" ${String(data.settings[k])===x?'selected':''}>${x}${k==='duration'?' min':''}</option>`).join('')}</select>`, toggle=k=>`<input type="checkbox" data-setting="${k}" ${data.settings[k]?'checked':''}>`;
function settings(){return `<h1>Instellingen</h1><div class="section">GOOGLE AGENDA</div><div class="group">${googleSettings()}${setting('Automatisch synchroniseren',toggle('sync'))}${setting('Werk','<small>Pace – Werk</small>')}${setting('Privé','<small>Pace – Privé</small>')}</div><div class="section">WEERGAVE</div><div class="group">${setting('Thema',select('theme',['Automatisch','Licht','Donker']))}${setting('Week begint op',select('week',['Maandag','Zondag']))}${setting('Dagoverzicht',select('timeline',['Compact','Normaal']))}</div><div class="section">TAKEN</div><div class="group">${setting('Standaardduur',select('duration',['15','30','45','60','90']))}${setting('Standaardherinnering',select('reminder',['Geen','5 min','15 min','30 min','1 uur']))}${setting('Taken doorschuiven',toggle('rollover'))}${setting('Voltooide taken inklappen',toggle('hide'))}${setting('Takengeschiedenis','<button data-history>›</button>')}${history?list(data.tasks.filter(t=>t.done)):''}</div><div class="section">GEGEVENS & PRIVACY</div><div class="group">${setting('Back-up exporteren','<button data-export>›</button>')}${setting('Back-up importeren','<button data-import>›</button>')}<small>Gegevens worden lokaal opgeslagen in deze browser.</small></div><div class="brand"><h2>pace.</h2>Versie 1.1.5 · Your day. Your pace.</div>`}
const icons={Vandaag:'<path d="M9 6h12M9 12h12M9 18h12M3 6l1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2"/>',Agenda:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4M17 3v4M3 10h18M8 14h2M14 14h2M8 18h2"/>',Instellingen:'<circle cx="12" cy="12" r="3"/><path d="M10 3h4l1 3 3 1 3 3v4l-3 1-1 3-3 3h-4l-1-3-3-1-3-3v-4l3-1 1-3z"/>'};
function render(){theme();$('#screen').innerHTML=tab==='Vandaag'?renderToday():tab==='Agenda'?agenda():settings();$('#add').hidden=tab==='Instellingen';$('#nav').innerHTML=Object.keys(icons).map(n=>`<button data-tab="${n}" class="${n===tab?'active':''}"><svg viewBox="0 0 24 24">${icons[n]}</svg>${n}</button>`).join('')}
const timeHour=$('#timeHour'),timeMinute=$('#timeMinute'),endHour=$('#endHour'),endMinute=$('#endMinute');
function minutesOf(v){const [h,m]=v.split(':').map(Number);return h*60+m;}
function clockOf(n){n=(n%1440+1440)%1440;return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');}
function endClock(t){return clockOf(minutesOf(t.time)+Number(t.duration||30));}
function setPicker(hour,minute,value){const [h,m]=value.split(':');hour.value=h||'';minute.querySelectorAll('[data-legacy]').forEach(o=>o.remove());if(m&&!Array.from(minute.options).some(o=>o.value===m)){const o=new Option(m,m);o.dataset.legacy='1';minute.add(o);}minute.value=m||'00';}
function showTime(){const start=form.elements.time.value;setPicker(timeHour,timeMinute,start);timeHour.disabled=!form.elements.date.value;timeMinute.disabled=timeHour.disabled||!start;$('#endTimeRow').hidden=!start||timeHour.disabled;endHour.disabled=endMinute.disabled=$('#endTimeRow').hidden;setPicker(endHour,endMinute,form.elements.endTime.value);}
function changeTime(){if(!timeMinute.value)timeMinute.value='00';const start=timeHour.value?timeHour.value+':'+timeMinute.value:'';form.elements.time.value=start;form.elements.endTime.value=start?clockOf(minutesOf(start)+Number(data.settings.duration)):'';showTime();}
function changeEnd(){form.elements.endTime.value=endHour.value?endHour.value+':'+(endMinute.value||'00'):'';}
timeHour.onchange=changeTime;timeMinute.onchange=changeTime;endHour.onchange=changeEnd;endMinute.onchange=changeEnd;
function dateControls(){let dated=!!form.elements.date.value;for(const k of ['time','reminder','repeat','sync'])form.elements[k].disabled=!dated;if(!dated){form.elements.time.value='';form.elements.endTime.value='';form.elements.reminder.value='Geen';form.elements.repeat.value='Nooit';form.elements.sync.checked=false}showTime()}
function openEditor(t){editing=t||null;form.reset();$('#editorTitle').textContent=t?'Taak bewerken':'Nieuwe taak';$('#remove').hidden=!t;for(const k of ['title','date','time','reminder','repeat','category'])form.elements[k].value=t?.[k]??({title:'',date:tab==='Agenda'?selected:today(),time:'',reminder:data.settings.reminder,repeat:'Nooit',category:filter==='Alles'?data.lastCategory:filter}[k]);form.elements.endTime.value=t?.time?endClock(t):'';form.elements.sync.checked=t?.sync??data.settings.sync;dateControls();dialog.showModal()}
$('#add').onclick=()=>openEditor();$('#close').onclick=()=>dialog.close();$('#clearDate').onclick=()=>{form.elements.date.value='';dateControls()};form.elements.date.onchange=()=>{if(form.elements.date.value&&form.elements.sync.disabled)form.elements.sync.checked=data.settings.sync;dateControls()};
form.onsubmit=e=>{
 e.preventDefault();
 try {
  const fields=form.elements;
  const title=fields.title.value.trim(), date=fields.date.value;
  if(!title){alert('Vul een taaknaam in.');return;}
  if(date&&(!/^\d{4}-\d{2}-\d{2}$/.test(date)||dateKey(parse(date))!==date)){alert('Kies een geldige datum.');return;}
  const start=fields.time.value,end=fields.endTime.value;
  if(date&&start&&(!end||end===start)){alert('Kies een eindtijd die verschilt van de begintijd.');return;}
  const duration=date&&start?(minutesOf(end)-minutesOf(start)+1440)%1440:Number(data.settings.duration);
  const t={...editing,id:editing?.id||crypto.randomUUID(),title,category:fields.category.value,date,time:date?fields.time.value:'',reminder:date?fields.reminder.value:'Geen',repeat:date?fields.repeat.value:'Nooit',sync:!!date&&fields.sync.checked,duration,done:editing?.done||false};
  const updated={...data,tasks:editing?data.tasks.map(x=>x.id===t.id?t:x):[...data.tasks,t],lastCategory:t.category};
  localStorage.setItem(key,JSON.stringify(updated));
  data=updated;
  if(date&&date!==today()){tab='Agenda';selected=date;view='Dag';}
  else if(tab==='Agenda'&&date){selected=date;}
  else if(!date){tab='Vandaag';}
  if(filter!=='Alles'&&filter!==t.category)filter=t.category;dialog.close();render();
  const notice=document.createElement('div');notice.textContent=date?'Taak opgeslagen · '+fmt(date,{day:'numeric',month:'long'}):'Taak opgeslagen';notice.setAttribute('role','status');notice.style.cssText='position:fixed;top:calc(12px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:1000;background:#333;color:#fff;padding:12px 18px;border-radius:12px;max-width:90%;text-align:center;pointer-events:none;';document.body.append(notice);setTimeout(()=>notice.remove(),3000);
 }catch(error){console.error(error);alert('Taak verwerken mislukt: '+error.message);}
};$('#remove').onclick=()=>{if(editing&&confirm('Taak verwijderen?')){data.tasks=data.tasks.filter(t=>t.id!==editing.id);save();dialog.close();render()}};
function nextDate(t){let s=t.date;if(!s||t.repeat==='Nooit')return '';if(t.repeat==='Dagelijks')return shift(s,1);if(t.repeat==='Wekelijks')return shift(s,7);if(t.repeat==='Elke werkdag'){do{s=shift(s,1)}while([0,6].includes(parse(s).getDay()));return s}let d=parse(s),day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+(t.repeat==='Jaarlijks'?12:1));d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));return dateKey(d)}
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;let d=b.dataset;if(d.tab){tab=d.tab;filter='Alles';window.scrollTo(0,0)}else if(d.filter)filter=d.filter;else if(d.view)view=d.view;else if(d.day){selected=d.day;if(d.open)view='Dag'}else if(d.move){if(view==='Maand'){let p=parse(selected);selected=dateKey(new Date(p.getFullYear(),p.getMonth()+Number(d.move),1))}else selected=shift(selected,7*Number(d.move))}else if('today'in d)selected=today();else if('expand'in d)expanded=!expanded;else if('history'in d)history=!history;else if('theme'in d){data.settings.theme=document.documentElement.classList.contains('light')?'Donker':'Licht';save()}else if(d.edit){let t=data.tasks.find(t=>t.id===d.edit);if(t)openEditor(t);return}else if(d.check){let t=data.tasks.find(t=>t.id===d.check);if(t){t.done=!t.done;t.completedAt=t.done?new Date().toISOString():null;if(t.done){let next=nextDate(t);if(next&&!data.tasks.some(x=>x.previousId===t.id))data.tasks.push({...t,id:crypto.randomUUID(),previousId:t.id,date:next,done:false,completedAt:null})}save()}}else if('export'in d){let url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='pace-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return}else if('import'in d){$('#importFile').click();return}else return;render()});
document.addEventListener('change',e=>{let k=e.target.dataset.setting;if(k){data.settings[k]=e.target.type==='checkbox'?e.target.checked:e.target.value;if(k==='hide')expanded=!data.settings.hide;if(k==='rollover')rollover();save();render()}});
$('#importFile').onchange=async e=>{try{let x=JSON.parse(await e.target.files[0].text());if(!Array.isArray(x.tasks)||!x.tasks.every(t=>t&&typeof t.id==='string'&&typeof t.title==='string'&&['Werk','Privé'].includes(t.category)&&typeof t.date==='string'&&(!t.date||/^\d{4}-\d{2}-\d{2}$/.test(t.date))&&typeof t.time==='string'))throw Error();if(confirm('Huidige taken en instellingen vervangen door deze back-up?')){data={tasks:x.tasks,settings:{...defaults,...x.settings},lastCategory:x.lastCategory==='Werk'?'Werk':'Privé'};save();render()}}catch{alert('Ongeldige back-up.')}e.target.value=''};

// Google Calendar: explicit connection and calendar provisioning only.
const GOOGLE_CLIENT='11537422645-ff2gtdda0ik5b2242ka39g0pkv1vvm69.apps.googleusercontent.com';
const GOOGLE_SCOPE='https://www.googleapis.com/auth/calendar.app.created';
const googleKey='pace-google-calendars-v1';
let googleCalendars={};try{googleCalendars=JSON.parse(localStorage.getItem(googleKey)||'{}')||{}}catch{}
let googleToken='',googleExpiry=0,googleBusy=false,googleMessage='Nog niet gekoppeld',googleVerified=false,googleTimer;
function googleConnected(){return !!googleToken&&Date.now()<googleExpiry}
function googleSettings(){return `<div class="google-connect"><small role="status">${esc(googleMessage)}</small><button class="google-action" data-google-connect ${googleBusy?'disabled':''}>${googleConnected()?'Opnieuw koppelen':'Google-account koppelen'}</button>${googleConnected()?`<button class="google-action" data-google-create ${googleBusy||googleVerified?'disabled':''}>Agenda’s aanmaken / controleren</button><button class="google-action" data-google-sync ${googleBusy||!googleVerified?'disabled':''}>Nu synchroniseren</button><button data-google-disconnect ${googleBusy?'disabled':''}>Verbinding verbreken</button>`:''}<small>Alleen Pace-agenda’s. Synchronisatie werkt zolang Pace geopend en verbonden is.</small></div>`}
function googleRefresh(){if(tab==='Instellingen')render()}
async function googleApi(path,method='GET',body){if(!googleConnected())throw Error('Koppel Google opnieuw.');const response=await fetch('https://www.googleapis.com/calendar/v3/'+path,{method,headers:{Authorization:'Bearer '+googleToken,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});if(!response.ok){if(response.status===401){googleToken='';googleExpiry=0;googleVerified=false;clearTimeout(googleTimer);googleMessage='Google-sessie niet geldig. Koppel Google opnieuw.';}const detail=await response.json().catch(()=>null);throw Object.assign(Error(response.status===401?'Google-sessie niet geldig. Koppel Google opnieuw.':'Google Agenda: HTTP '+response.status+' · '+(detail?.error?.message||path)),{status:response.status});}return response.status===204?null:response.json()}
function googleConnect(){if(googleBusy)return;if(!window.google?.accounts?.oauth2){googleMessage='Google-inlogfunctie niet geladen. Controleer internet en probeer opnieuw.';googleRefresh();return;}googleToken='';googleExpiry=0;googleVerified=false;clearTimeout(googleTimer);googleBusy=true;googleMessage='Wachten op Google…';googleRefresh();try{const client=google.accounts.oauth2.initTokenClient({client_id:GOOGLE_CLIENT,scope:GOOGLE_SCOPE,callback:r=>{googleBusy=false;if(r.error||!r.access_token){googleMessage='Koppelen niet gelukt: '+(r.error||'geen toegang');googleRefresh();return;}if(!google.accounts.oauth2.hasGrantedAllScopes(r,GOOGLE_SCOPE)){googleMessage='Benodigde toestemming ontbreekt.';googleRefresh();return;}googleToken=r.access_token;googleExpiry=Date.now()+Number(r.expires_in||3600)*1000-30000;googleVerified=false;googleMessage='Verbonden. Controleer of maak de Pace-agenda’s aan.';clearTimeout(googleTimer);googleTimer=setTimeout(()=>{googleToken='';googleVerified=false;googleMessage='Sessie verlopen. Koppel Google opnieuw.';googleRefresh()},Math.max(0,googleExpiry-Date.now()));googleRefresh()},error_callback:r=>{googleBusy=false;googleMessage='Google-inlogvenster: '+(r.type||'niet beschikbaar');googleRefresh()}});client.requestAccessToken({prompt:'select_account'});}catch(e){googleBusy=false;googleMessage=e.message;googleRefresh()}}
async function googleCreate(){if(googleBusy||!googleConnected())return;if(!googleCalendars.Werk&&!googleCalendars['Privé']&&!confirm('Maak twee nieuwe agenda’s aan in het gekozen Google-account? Doe dit slechts op één apparaat; deze testversie herkent agenda’s op andere apparaten nog niet.'))return;googleBusy=true;googleMessage='Agenda’s controleren…';googleRefresh();try{for(const category of ['Werk','Privé']){if(googleCalendars[category]){await googleApi('calendars/'+encodeURIComponent(googleCalendars[category]));}}for(const category of ['Werk','Privé']){if(!googleCalendars[category]){const cal=await googleApi('calendars','POST',{summary:'Pace – '+category,timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone||'Europe/Amsterdam'});if(!cal.id)throw Error('Geen agenda-ID ontvangen.');googleCalendars[category]=cal.id;localStorage.setItem(googleKey,JSON.stringify(googleCalendars));}}googleVerified=true;googleMessage='Pace – Werk en Pace – Privé zijn klaar.';}catch(e){googleMessage=e.status===401?e.message:e.message+' Controleer het gekozen account. Er worden geen vervangende agenda’s aangemaakt voor opgeslagen ID’s.';}finally{googleBusy=false;googleRefresh()}}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if('googleConnect'in b.dataset)googleConnect();else if('googleCreate'in b.dataset)googleCreate();else if('googleSync'in b.dataset)syncGoogle(true);else if('googleDisconnect'in b.dataset){googleToken='';googleExpiry=0;googleVerified=false;clearTimeout(googleTimer);googleMessage='Verbinding verbroken. Agenda’s blijven bestaan.';googleRefresh()}});
// Sync ledger is local to this browser and calendar pair, never imported from backups.
const ledgerKey='pace-google-events-v1';
let ledger={};try{ledger=JSON.parse(localStorage.getItem(ledgerKey)||'{}')||{}}catch{}
function persistLedger(){localStorage.setItem(ledgerKey,JSON.stringify(ledger))}
function eventBody(t){const reminder={'Op tijdstip':0,'5 min':5,'15 min':15,'30 min':30,'1 uur':60}[t.reminder];let start,end;if(t.time){const d=new Date(t.date+'T'+t.time+':00');start={dateTime:d.toISOString()};end={dateTime:new Date(+d+60000*Number(t.duration||30)).toISOString()};}else{start={date:t.date};end={date:shift(t.date,1)}}return {summary:t.title,start,end,reminders:{useDefault:false,overrides:reminder===undefined||t.done?[]:[{method:'popup',minutes:reminder}]}}}
async function eventId(t){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t.id));return 'pace'+Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')}
async function deleteEvent(cal,id){try{await googleApi('calendars/'+encodeURIComponent(cal)+'/events/'+id,'DELETE')}catch(e){if(![404,410].includes(e.status))throw e}}
async function syncGoogle(manual=false){if(googleBusy||!googleVerified||!googleConnected()||(!manual&&!data.settings.sync)||!navigator.onLine)return;const pair=JSON.stringify(googleCalendars);const entries=ledger[pair]||(ledger[pair]={});const desired=new Map(data.tasks.filter(t=>t.date&&t.sync).map(t=>[t.id,t]));googleBusy=true;let changed=0;try{for(const [id,entry] of Object.entries(entries)){const t=desired.get(id);if(!t||googleCalendars[t.category]!==entry.cal){await deleteEvent(entry.cal,entry.id);delete entries[id];persistLedger();changed++}}for(const t of desired.values()){const cal=googleCalendars[t.category];if(!cal)continue;const body=eventBody(t),signature=JSON.stringify(body),id=await eventId(t),path='calendars/'+encodeURIComponent(cal)+'/events';if(!manual&&entries[t.id]?.signature===signature)continue;let exists=!!entries[t.id];if(exists){try{await googleApi(path+'/'+id,'PATCH',body)}catch(e){if(![404,410].includes(e.status))throw e;exists=false;}}if(!exists){try{await googleApi(path,'POST',{...body,id})}catch(e){if(e.status!==409)throw e;await googleApi(path+'/'+id,'PATCH',body)}}entries[t.id]={cal,id,signature};persistLedger();changed++}if(changed||manual)googleMessage='Gesynchroniseerd · '+new Date().toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'});}catch(e){googleMessage='Synchronisatie mislukt: '+e.message;}finally{googleBusy=false;if(changed||manual||googleMessage.startsWith('Synchronisatie mislukt'))googleRefresh()}}
setInterval(()=>{if(!document.hidden)syncGoogle()},3000);window.addEventListener('online',()=>syncGoogle());
matchMedia('(prefers-color-scheme: light)').addEventListener('change',render);document.addEventListener('visibilitychange',()=>{if(!document.hidden){rollover();render()}});rollover();render();


// Swipe gestures and undo; shared by every task view.
let gesture=null, suppressUntil=0, undoTimer;
function reveal(row, open){
 if(open) document.querySelectorAll('.swipe-row.open').forEach(r=>{if(r!==row) reveal(r,false)});
 row.classList.toggle('open',open);
 row.querySelector('[data-delete]').tabIndex=open?0:-1;
 row.querySelector('.check').tabIndex=open?-1:0;
}
const screen=$('#screen');
screen.addEventListener('pointerdown',e=>{
 const row=e.target.closest('.swipe-row');
 if(!row||e.target.closest('[data-delete]')||!e.isPrimary||e.button!==0)return;
 gesture={row,x:e.clientX,y:e.clientY,id:e.pointerId,drag:false,base:row.classList.contains('open')?-112:0};
});
window.addEventListener('pointermove',e=>{
 const g=gesture;if(!g||g.id!==e.pointerId)return;
 const dx=e.clientX-g.x,dy=e.clientY-g.y;
 if(!g.drag&&Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){gesture=null;return;}
 if(!g.drag&&Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)){g.drag=true;g.row.setPointerCapture(e.pointerId);g.row.classList.add('dragging');}
 if(g.drag){g.row.querySelector('.task').style.transform=`translateX(${Math.max(-112,Math.min(0,g.base+dx))}px)`;}
});
function endGesture(e,cancel=false){
 const g=gesture;if(!g||g.id!==e.pointerId)return;gesture=null;
 if(!g.drag)return;
 g.row.classList.remove('dragging');g.row.querySelector('.task').style.transform='';
 reveal(g.row,cancel?g.base<0:g.base+e.clientX-g.x<-56);suppressUntil=Date.now()+350;
}
window.addEventListener('pointerup',e=>endGesture(e));window.addEventListener('pointercancel',e=>endGesture(e,true));
screen.addEventListener('click',e=>{
 if(Date.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation();return;}
 const b=e.target.closest('[data-delete]');if(!b)return;
 e.preventDefault();e.stopImmediatePropagation();const row=b.closest('.swipe-row');
 const index=data.tasks.findIndex(t=>t.id===b.dataset.delete);if(index<0)return;
 const removed=data.tasks[index], updated={...data,tasks:data.tasks.filter(t=>t.id!==removed.id)};
 try{localStorage.setItem(key,JSON.stringify(updated));}catch(err){alert('Verwijderen mislukt.');return;}
 data=updated;render();clearTimeout(undoTimer);$('#undoNotice')?.remove();
 const notice=document.createElement('div');notice.id='undoNotice';notice.className='undo-notice';notice.setAttribute('role','status');notice.innerHTML='<span>Taak verwijderd</span><button type="button">Ongedaan maken</button>';document.body.append(notice);
 notice.querySelector('button').onclick=()=>{const tasks=[...data.tasks];if(!tasks.some(t=>t.id===removed.id))tasks.splice(Math.min(index,tasks.length),0,removed);const restored={...data,tasks};try{localStorage.setItem(key,JSON.stringify(restored));}catch(err){alert('Herstellen mislukt.');return;}data=restored;clearTimeout(undoTimer);notice.remove();render();};
 undoTimer=setTimeout(()=>notice.remove(),5000);
},true);

if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js")
            .then(() => {
                console.log("Pace: offline ondersteuning actief.");
            })
            .catch(error => {
                console.error("Service Worker fout:", error);
            });
    });
}
