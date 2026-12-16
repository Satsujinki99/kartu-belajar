(function(){
'use strict';
const D=window.DATA;
const SUBS={pancasila:'Pancasila',indo:'B. Indonesia',eng:'B. Inggris'};
let sub='pancasila', list=[], idx=0, filt={}, shuf={pancasila:true,indo:false,eng:false}, order={};
const $=s=>document.querySelector(s);
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let ans={}; // sub -> {id: chosenKey}
function loadAns(){for(const s in SUBS)ans[s]=store.get('ans:'+s)||{};}
function saveAns(){store.set('ans:'+sub,ans[sub]);}
function esc(t){return String(t).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));}
function rnd(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function isCorrect(q,c){return sub==='pancasila'?c===q.skor:c===q.kunci;}
function qid(q){return sub==='pancasila'?q.no:q.id;}
function qOpts(q){ // returns [{key,text,tag}]
  if(sub==='pancasila'){
    const k=order['p'+q.no]||(order['p'+q.no]=(()=>{
      const ks=Object.keys(q.opsi);
      const fixed=ks.filter(x=>/^semua/i.test(q.opsi[x])), rest=ks.filter(x=>!fixed.includes(x));
      return (shuf.pancasila?rnd(rest):rest).concat(fixed);})());
    return k.map(x=>({key:x,text:q.opsi[x],tag:x}));
  }
  return q.opsi.map((t,i)=>({key:i,text:t}));
}
function build(){
  let src=D[sub].slice();
  if(sub==='pancasila'&&filt.pancasila) src=src.filter(q=>q.status===filt.pancasila);
  if(sub==='indo'&&filt.indo) src=src.filter(q=>q.kat===filt.indo);
  if(sub==='eng'&&filt.eng) src=src.filter(q=>q.passage===filt.eng);
  list=src; if(idx>=list.length) idx=0;
}
function toolbar(){
  const t=$('#toolbar'); let h='';
  if(sub==='pancasila'){
    h+=['','hijau','kuning','merah'].map(s=>`<button data-f="${s}" class="${(filt.pancasila||'')===s?'on':''}">${s?s[0].toUpperCase()+s.slice(1):'Semua'}</button>`).join('');
    h+=`<button id="shuf" class="${shuf.pancasila?'on':''}">Acak opsi</button>`;
  } else if(sub==='indo'){
    const cats=[...new Set(D.indo.map(q=>q.kat))];
    h+=`<select id="sel"><option value="">Semua kategori</option>${cats.map(c=>`<option ${filt.indo===c?'selected':''}>${c}</option>`).join('')}</select>`;
  } else {
    h+=`<select id="sel"><option value="">Semua teks</option>${D.passages.map(p=>`<option value="${p.id}" ${filt.eng===p.id?'selected':''}>${p.id} – ${p.judul}</option>`).join('')}</select>`;
  }
  h+=`<button id="rnd">Acak urutan kartu</button>`;
  t.innerHTML=h;
  t.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{filt.pancasila=b.dataset.f;idx=0;render();});
  const s=$('#shuf'); if(s) s.onclick=()=>{shuf.pancasila=!shuf.pancasila;order={};render();};
  const sel=$('#sel'); if(sel) sel.onchange=()=>{filt[sub]=sel.value;idx=0;render();};
  $('#rnd').onclick=()=>{list=rnd(list);idx=0;draw();};
}
function chips(){
  $('#navchips').innerHTML=list.map((q,i)=>{
    const a=ans[sub][qid(q)]; const c=a===undefined?'':(isCorrect(q,a)?'ok':'bad');
    return `<button class="chip ${c} ${sub==='pancasila'?'s-'+q.status:''} ${i===idx?'cur':''}" data-i="${i}">${sub==='pancasila'?q.no:(q.id)}</button>`;}).join('');
  document.querySelectorAll('.chip').forEach(b=>b.onclick=()=>{idx=+b.dataset.i;draw();});
}
function stats(){
  const done=Object.keys(ans[sub]).length;
  const ok=D[sub].filter(q=>{const a=ans[sub][qid(q)];return a!==undefined&&isCorrect(q,a);}).length;
  $('#stats').textContent=`${SUBS[sub]}: terjawab ${done}/${D[sub].length} • benar ${ok}`;
}
function draw(){
  const c=$('#card');
  if(!list.length){c.innerHTML='<p>Tidak ada kartu.</p>';chips();stats();return;}
  const q=list[idx], id=qid(q), chosen=ans[sub][id], answered=chosen!==undefined;
  let h='';
  if(sub==='eng'){const p=D.passages.find(p=>p.id===q.passage);
    h+=`<div class="passage"><h3>${esc(p.judul)}</h3><div class="org">${p.id} • ${esc(p.org)}</div>${p.teks.split(/\n\n/).map(x=>`<p>${esc(x)}</p>`).join('')}</div>`;}
  const cls=sub==='pancasila'?'s-'+q.status:'';
  h+=`<div class="card ${cls}"><div class="meta"><b>${idx+1}/${list.length}</b>`;
  if(sub==='pancasila') h+=`<span class="badge b-${q.status}">${q.status.toUpperCase()}</span><span>No. ${q.no}</span>`;
  else h+=`<span class="badge b-kat">${esc(q.kat)}</span>`;
  h+=`</div><div class="q">${esc(q.soal)}</div>`;
  if(sub==='pancasila'&&q.status!=='hijau'){
    h+=`<div class="note"><b>${q.status==='merah'?'Kunci dosen salah.':'Meragukan.'}</b> Kunci dosen: <b>${q.dosen}</b>${q.saran?` • Saran audit: <b>${esc(q.saran)}</b>`:''}<br>${esc(q.catatan)}${q.status==='merah'?'<br><i>Skor kartu ini memakai saran audit.</i>':''}</div>`;
  }
  h+=qOpts(q).map((o,i)=>{
    let k='opt'; 
    if(answered){ if(isCorrect(q,o.key)) k+=' right'; else if(o.key===chosen) k+=' wrong';
      if(sub==='pancasila'&&o.key===q.dosen&&q.status!=='hijau') k+=' dosen'; }
    const L='ABCDE'[i];
    return `<button class="${k}" data-k="${o.key}" ${answered?'disabled':''}><span class="l">${L}.</span><span>${esc(o.text)}</span>${o.tag&&sub==='pancasila'?`<small>asli ${o.tag}${answered&&o.key===q.dosen?' • kunci dosen':''}</small>`:''}</button>`;}).join('');
  if(answered){
    h+=`<div class="expl"><b>${isCorrect(q,chosen)?'✔ Benar':'✘ Salah'}.</b> `;
    if(sub==='pancasila') h+=`Jawaban skor: ${q.skor}. ${q.status==='hijau'?'Kunci dosen sesuai audit.':'Lihat catatan di atas.'}`;
    else h+=esc(q.bahas);
    h+='</div>';
  }
  h+='</div>';
  c.innerHTML=h;
  c.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{
    const k=sub==='pancasila'?b.dataset.k:+b.dataset.k; ans[sub][id]=k; saveAns(); draw();});
  chips(); stats();
}
function render(){build();toolbar();draw();}
$('#tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  sub=b.dataset.sub;idx=0;document.querySelectorAll('#tabs button').forEach(x=>x.classList.toggle('active',x===b));render();};
$('#prev').onclick=()=>{if(list.length){idx=(idx-1+list.length)%list.length;draw();}};
$('#next').onclick=()=>{if(list.length){idx=(idx+1)%list.length;draw();}};
document.addEventListener('keydown',e=>{
  if(e.target.tagName==='SELECT')return;
  if(e.key==='ArrowLeft')$('#prev').click();
  else if(e.key==='ArrowRight')$('#next').click();
  else if('1234'.includes(e.key)||e.key==='5'){const o=document.querySelectorAll('.opt:not(:disabled)')[+e.key-1];if(o)o.click();}
});
$('#reset').onclick=()=>{if(confirm('Reset progres '+SUBS[sub]+'?')){ans[sub]={};saveAns();draw();}};
$('#legend').textContent='Pancasila: hijau = kunci valid, kuning = meragukan, merah = kunci dosen salah. Soal B. Indonesia & B. Inggris dibuat AI.';
loadAns();render();
})();
