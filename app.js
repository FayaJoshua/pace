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
function task(t,event=false){return `<div class="swipe-row"><button type="button" class="swipe-delete" data-delete="${esc(t.id)}" tabindex="-1">Verwijderen</button><div class="task ${cls(t.category)} ${t.done?'done':''} ${event?'event':''}"><span class="time">${esc(t.time||'—')}</span><span class="stripe"></span><button class="taskname" data-edit="${esc(t.id)}">${esc(t.title)}<small>${esc(t.category)}${event?' · Taak':''}</small></button><button class="check" data-check="${esc(t.id)}" aria-label="${t.done?'Taak heropenen':'Taak afvinken'}">${t.done?'✓':''}</button></div></div>`}
const list=a=>sorted(a).map(t=>task(t)).join('')||empty();
function renderToday(){let all=data.tasks.filter(t=>t.date===today()),done=all.filter(t=>t.done),active=visible(all.filter(t=>!t.done)),undated=visible(data.tasks.filter(t=>!t.date&&!t.done));return `<header><div><small>${cap(fmt(today(),{weekday:'long'}))}</small><h1>${fmt(today(),{day:'numeric',month:'long'})}</h1></div><button data-theme aria-label="Thema wisselen">${document.documentElement.classList.contains('light')?'☾':'☼'}</button></header><div class="row"><small>Dagelijkse voortgang</small><small>${done.length} / ${all.length}</small></div><div class="progress"><i style="width:${all.length?100*done.length/all.length:0}%"></i></div><div class="cards">${['Werk','Privé'].map(c=>`<button class="${cls(c)}" data-filter="${c}">${c}<strong>${all.filter(t=>!t.done&&t.category===c).length}</strong>Openstaand</button>`).join('')}</div>${seg(['Alles','Werk','Privé'],filter,'filter')}<div class="section">DAGPLANNING</div>${list(active.filter(t=>t.time))}${active.some(t=>!t.time)?'<div class="section">ZONDER TIJD</div>'+list(active.filter(t=>!t.time)):''}${undated.length?'<div class="section">ZONDER DATUM</div>'+list(undated):''}<hr><button data-expand>Voltooid (${visible(done).length}) ${expanded?'⌃':'⌄'}</button>${expanded?list(visible(done)):''}`}
function startWeek(s){return shift(s,-(parse(s).getDay()+(data.settings.week==='Maandag'?6:0))%7)}
function dots(s){return `<span class="dots">${['Werk','Privé'].filter(c=>visible(data.tasks).some(t=>t.date===s&&t.category===c)).map(c=>`<i class="${cls(c)}"></i>`).join('')}</span>`}
function dayButton(s,weekday=false){return `<button data-day="${s}" class="${s===selected?'selected':''}">${weekday?'<small>'+fmt(s,{weekday:'short'})+'</small>':''}${parse(s).getDate()}${dots(s)}</button>`}
function agenda(){let d=parse(selected),start=startWeek(selected),heading=cap(fmt(selected,{month:'long',year:'numeric'})),html=`<header><h1>${heading}</h1><button data-today>Vandaag</button></header>${seg(['Dag','Week','Maand'],view,'view')}<div class="row"><button data-move="-1" aria-label="Vorige">‹</button><small>${view==='Maand'?heading:fmt(start,{day:'numeric',month:'short'})+' – '+fmt(shift(start,6),{day:'numeric',month:'short'})}</small><button data-move="1" aria-label="Volgende">›</button></div>`;
if(view==='Maand'){let first=new Date(d.getFullYear(),d.getMonth(),1),offset=(first.getDay()+(data.settings.week==='Maandag'?6:0))%7,len=new Date(d.getFullYear(),d.getMonth()+1,0).getDate(),days=data.settings.week==='Maandag'?['Ma','Di','Wo','Do','Vr','Za','Zo']:['Zo','Ma','Di','Wo','Do','Vr','Za'];html+=`<div class="calendar">${days.map(x=>'<small>'+x+'</small>').join('')}${'<span></span>'.repeat(offset)}${Array.from({length:len},(_,i)=>dayButton(dateKey(new Date(d.getFullYear(),d.getMonth(),i+1)))).join('')}</div><div class="row"><small style="color:var(--work)">Werk</small><small style="color:var(--private)">Privé</small></div>`}else if(view==='Dag')html+=`<div class="calendar">${Array.from({length:7},(_,i)=>dayButton(shift(start,i),true)).join('')}</div>`;
html+=seg(['Alles','Werk','Privé'],filter,'filter');const on=s=>visible(data.tasks.filter(t=>t.date===s));if(view==='Week')return html+Array.from({length:7},(_,i)=>{let s=shift(start,i);return `<div class="dayrow"><button class="daynum" data-day="${s}" data-open="1"><small>${fmt(s,{weekday:'short'})}</small><strong>${parse(s).getDate()}</strong></button><div class="dayitems">${list(on(s))}</div></div>`}).join('');let a=sorted(on(selected));html+=`<h2>${cap(fmt(selected,{weekday:'long',day:'numeric',month:'long'}))}</h2>`;if(view==='Maand')return html+list(a);if(!a.length)return html+empty();if(a.some(t=>!t.time))html+='<div class="section">ZONDER TIJD</div>'+list(a.filter(t=>!t.time));let prev=480;for(const t of a.filter(t=>t.time)){let [h,m]=t.time.split(':').map(Number),mins=h*60+m,end=mins+Number(t.duration||data.settings.duration),clock=n=>`${String(Math.floor(n/60)%24).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;if(mins>prev)html+=`<div class="free" style="${data.settings.timeline==='Normaal'?'padding-block:24px':''}">${clock(prev)} – ${clock(mins)} · Vrij</div>`;html+=task(t,true);prev=Math.max(prev,end)}return html}
const setting=(label,control)=>`<div class="setting"><span>${label}</span>${control}</div>`, select=(k,opts)=>`<select data-setting="${k}">${opts.map(x=>`<option value="${x}" ${String(data.settings[k])===x?'selected':''}>${x}${k==='duration'?' min':''}</option>`).join('')}</select>`, toggle=k=>`<input type="checkbox" data-setting="${k}" ${data.settings[k]?'checked':''}>`;
function settings(){return `<h1>Instellingen</h1><div class="section">GOOGLE AGENDA</div><div class="group">${setting('Google-account','<small>Nog niet gekoppeld</small>')}${setting('Automatisch synchroniseren',toggle('sync'))}${setting('Werk','<small>Pace – Werk</small>')}${setting('Privé','<small>Pace – Privé</small>')}</div><div class="section">WEERGAVE</div><div class="group">${setting('Thema',select('theme',['Automatisch','Licht','Donker']))}${setting('Week begint op',select('week',['Maandag','Zondag']))}${setting('Dagoverzicht',select('timeline',['Compact','Normaal']))}</div><div class="section">TAKEN</div><div class="group">${setting('Standaardduur',select('duration',['15','30','45','60','90']))}${setting('Standaardherinnering',select('reminder',['Geen','5 min','15 min','30 min','1 uur']))}${setting('Taken doorschuiven',toggle('rollover'))}${setting('Voltooide taken inklappen',toggle('hide'))}${setting('Takengeschiedenis','<button data-history>›</button>')}${history?list(data.tasks.filter(t=>t.done)):''}</div><div class="section">GEGEVENS & PRIVACY</div><div class="group">${setting('Back-up exporteren','<button data-export>›</button>')}${setting('Back-up importeren','<button data-import>›</button>')}<small>Gegevens worden lokaal opgeslagen in deze browser.</small></div><div class="brand"><h2>pace.</h2>Versie 1.0.7 · Your day. Your pace.</div>`}
const icons={Vandaag:'<path d="M9 6h12M9 12h12M9 18h12M3 6l1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2"/>',Agenda:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4M17 3v4M3 10h18M8 14h2M14 14h2M8 18h2"/>',Instellingen:'<circle cx="12" cy="12" r="3"/><path d="M10 3h4l1 3 3 1 3 3v4l-3 1-1 3-3 3h-4l-1-3-3-1-3-3v-4l3-1 1-3z"/>'};
function render(){theme();$('#screen').innerHTML=tab==='Vandaag'?renderToday():tab==='Agenda'?agenda():settings();$('#add').hidden=tab==='Instellingen';$('#nav').innerHTML=Object.keys(icons).map(n=>`<button data-tab="${n}" class="${n===tab?'active':''}"><svg viewBox="0 0 24 24">${icons[n]}</svg>${n}</button>`).join('')}
function dateControls(){let dated=!!form.elements.date.value;for(const k of ['time','reminder','repeat','sync'])form.elements[k].disabled=!dated;if(!dated){form.elements.time.value='';form.elements.reminder.value='Geen';form.elements.repeat.value='Nooit';form.elements.sync.checked=false}}
function openEditor(t){editing=t||null;form.reset();$('#editorTitle').textContent=t?'Taak bewerken':'Nieuwe taak';$('#remove').hidden=!t;for(const k of ['title','date','time','reminder','repeat','category'])form.elements[k].value=t?.[k]??({title:'',date:tab==='Agenda'?selected:today(),time:'',reminder:data.settings.reminder,repeat:'Nooit',category:filter==='Alles'?data.lastCategory:filter}[k]);form.elements.sync.checked=t?.sync??data.settings.sync;dateControls();dialog.showModal()}
$('#add').onclick=()=>openEditor();$('#close').onclick=()=>dialog.close();$('#clearDate').onclick=()=>{form.elements.date.value='';dateControls()};form.elements.date.onchange=()=>{if(form.elements.date.value&&form.elements.sync.disabled)form.elements.sync.checked=data.settings.sync;dateControls()};
form.onsubmit=e=>{
 e.preventDefault();
 try {
  const fields=form.elements;
  const title=fields.title.value.trim(), date=fields.date.value;
  if(!title){alert('Vul een taaknaam in.');return;}
  if(date&&(!/^\d{4}-\d{2}-\d{2}$/.test(date)||dateKey(parse(date))!==date)){alert('Kies een geldige datum.');return;}
  const t={...editing,id:editing?.id||crypto.randomUUID(),title,category:fields.category.value,date,time:date?fields.time.value:'',reminder:date?fields.reminder.value:'Geen',repeat:date?fields.repeat.value:'Nooit',sync:!!date&&fields.sync.checked,duration:editing?.duration||data.settings.duration,done:editing?.done||false};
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
