// Cari iletişim bilgisi (23.12.2026): temsilci yetkili, görev, cep/WhatsApp ve mail girer; mutabakat programı bu bilgiyi öncelikli kullanır.
// Firebase 'iletisim' koleksiyonuna yalnız YENİ kayıt eklenir (eskisi silinmez/değişmez), cari başına en yeni kayıt geçerlidir. Veri dosyasında V.ilt yoksa hiç görünmez.
const ILT={};
const iltAcik=()=>!!(V&&V.ilt&&V.fb);
const iltTel=s=>{const m=/(?:^|\D)(?:(?:00|\+)?90|0)?[\s().-]*(5\d{2})[\s().-]*(\d{3})[\s().-]*(\d{2})[\s().-]*(\d{2})(?!\d)/.exec(String(s||''));return m?`0${m[1]} ${m[2]} ${m[3]} ${m[4]}`:'';};
const iltMail=s=>/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/.test(s);
const iltKuyruk=()=>{try{return JSON.parse(localStorage.getItem('karne_ilt_kuyruk')||'[]')}catch(_){return[]}};
const iltKuyrukYaz=k=>{try{localStorage.setItem('karne_ilt_kuyruk',JSON.stringify(k))}catch(_){}};
function iltBilgi(m,bolge){const r=(ILT[bolge]||{})[m.kod]||{},k=m.ilt||{};
  return {yetkili:r.yetkili||k.yetkili||'',gorev:r.gorev||k.gorev||'',tel:iltTel(r.tel)||iltTel(k.tel),mail:r.mail||k.mail||'',kim:r.kim||''};}
const iltEksik=(m,b)=>!iltBilgi(m,b).tel;
function iltOzet(m,bolge){const x=iltBilgi(m,bolge),s=[[x.yetkili,x.gorev].filter(Boolean).join(', '),x.tel,x.mail].filter(Boolean).map(esc).join('<br>');
  return (s||'<span class="kotu">İletişim bilgisi yok</span>')+(s&&!x.tel?'<br><span class="kotu">Cep numarası yok</span>':'');}
function iltHtml(m,b){if(!iltAcik())return '';
  return `<div class="ilt" data-kod="${esc(m.kod)}" style="border-top:1px solid var(--cizgi);padding:8px 0"><div class="iltO">${iltOzet(m,b.fbBolge)}</div>${V.fb.yazar?'<button class="iltB" style="margin-top:6px;width:100%;border:1px solid var(--cizgi);background:#fff;border-radius:8px;padding:10px 4px;font-size:13px">İletişim bilgisi gir / düzelt</button>':''}</div>`;}
async function iltYaz(d){const t=await fbToken(),id=Date.now().toString(36)+Math.random().toString(36).slice(2,8),f={};
  for(const k of ['bolge','kod','ad','yetkili','gorev','tel','mail','kim'])f[k]=sv(d[k]);
  const r=await fetch(fsUrl()+':commit',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify({writes:[{update:{name:`projects/${V.fb.projectId}/databases/(default)/documents/iletisim/${id}`,fields:f},updateTransforms:[{fieldPath:'zaman',setToServerValue:'REQUEST_TIME'}],currentDocument:{exists:false}}]})});
  if(!r.ok){const e=new Error('kayıt '+r.status);e.red=r.status>=400&&r.status<500&&r.status!==429;throw e;}}
let iltGon=null;
const iltKuyrukGonder=()=>iltGon||(iltGon=(async()=>{for(const d of iltKuyruk()){if(d.bolge!==(aktifBolge()||{}).fbBolge)continue;try{await iltYaz(d);}catch(e){return;}iltKuyrukYaz(iltKuyruk().filter(x=>x.yerel!==d.yerel));}})().finally(()=>{iltGon=null;}));
async function iltOku(bolge){const t=await fbToken(),R={};
  for(let n=0;;n+=1000){const r=await fetch(fsUrl()+':runQuery',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify({structuredQuery:{from:[{collectionId:'iletisim'}],where:{fieldFilter:{field:{fieldPath:'bolge'},op:'EQUAL',value:{stringValue:bolge}}},limit:1000,offset:n}})});
    if(!r.ok)throw new Error('okunamadı');const p=(await r.json()).filter(x=>x.document);
    for(const x of p){const o={};for(const [k,v] of Object.entries(x.document.fields))o[k]=v.stringValue??v.timestampValue??'';if(!R[o.kod]||o.zaman>R[o.kod].zaman)R[o.kod]=o;}
    if(p.length<1000)break;}
  for(const d of iltKuyruk())if(d.bolge===bolge)R[d.kod]=d;return R;}
const iltYuk={};
async function iltBagla(b){if(!iltAcik()||!b.cari)return;
  document.querySelectorAll('.iltB').forEach(btn=>btn.onclick=()=>{const kutu=btn.parentElement,m=b.cari.musteri.find(x=>String(x.kod)===kutu.dataset.kod),eski=kutu.querySelector('.form');if(eski){eski.remove();return;}
    const x=iltBilgi(m,b.fbBolge),f=document.createElement('div');f.className='form';
    f.innerHTML=[['yetkili','Yetkili adı soyadı','text',80],['gorev','Görevi (sahibi, muhasebe…)','text',60],['tel','Cep / WhatsApp','tel',20],['mail','Mail','email',120]].map(([k,a,t,n])=>`<label style="display:block;font-size:12.5px;color:var(--gri)">${a}<input name="${k}" type="${t}" maxlength="${n}" autocomplete="off" value="${esc(x[k])}"></label>`).join('')+'<button>Kaydet</button> <span class="dur" aria-live="polite" style="font-size:12.5px;color:var(--kirmizi)"></span>';
    kutu.append(f);const al=k=>f.querySelector(`[name=${k}]`).value.trim(),dur=f.querySelector('.dur'),kay=f.querySelector('button');
    kay.onclick=async()=>{const tel=iltTel(al('tel')),mail=al('mail').toLowerCase();dur.style.color='var(--kirmizi)';
      if(al('tel')&&!tel){dur.textContent='Cep numarası hatalı (05xx xxx xx xx)';return;}
      if(mail&&!iltMail(mail)){dur.textContent='Mail adresi hatalı';return;}
      if(!tel&&!mail){dur.textContent='Cep numarası ya da mail yazın';return;}
      const d={bolge:b.fbBolge,kod:String(m.kod),ad:m.ad,yetkili:al('yetkili'),gorev:al('gorev'),tel,mail,kim:b.temsilci,yerel:new Date().toISOString()};
      kay.disabled=true;dur.style.color='var(--gri)';dur.textContent='Kaydediliyor…';let not='Kaydedildi ✓';
      try{await iltYaz(d);}catch(e){if(e.red){kay.disabled=false;dur.style.color='var(--kirmizi)';dur.textContent='Kaydedilemedi, yöneticiye bildirin ('+e.message+')';return;}iltKuyrukYaz(iltKuyruk().concat(d));not='İnternet yok: telefonda saklandı, bağlantı gelince gönderilecek';}
      (ILT[b.fbBolge]=ILT[b.fbBolge]||{})[d.kod]=d;kutu.querySelector('.iltO').innerHTML=iltOzet(m,b.fbBolge);f.innerHTML=`<span style="font-size:13px" class="iyi">${not}</span>`;setTimeout(()=>f.remove(),2500);};});
  if(iltYuk[b.fbBolge])return;iltYuk[b.fbBolge]=1;
  try{await iltKuyrukGonder();ILT[b.fbBolge]=await iltOku(b.fbBolge);}catch(e){iltYuk[b.fbBolge]=0;return;}
  if(sekme==='cari'&&aktifBolge()===b&&!document.querySelector('#icerik .form')){const a=[...document.querySelectorAll('.ilt')].filter(x=>!x.parentElement.hidden).map(x=>x.dataset.kod);if(document.activeElement&&document.activeElement.id==='cq')return;ciz();document.querySelectorAll('.ilt').forEach(x=>{if(a.includes(x.dataset.kod))x.parentElement.hidden=false;});}}
addEventListener('online',()=>{if(iltAcik()&&aktifBolge())iltKuyrukGonder();});
