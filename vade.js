// Müşteri bazlı vade (Claude, 24.12.2026): temsilci listeden gün seçip onaya gönderir, yönetici/Taşkın onaylar.
// Onaylanana kadar müşteri genel vadeyle (30 gün) izlenir. Onaylanan vade Pusula'nın hesabına bir sonraki güncellemede girer (vade_cek.js).
// Veri dosyasında V.vade yoksa hiç görünmez. sogutucu.js'teki Firestore yardımcılarını kullanır.
const VT={L:null,anahtar:'',yuk:false,hata:'',alt:'',f:'bekliyor',tem:'',hz:0};
const vtAcik=()=>!!(V&&V.vade&&V.fb&&typeof sSorgu==='function');
const vtAnahtar=()=>{const b=aktifBolge();return b?b.fbBolge:'*';};
const vtSon=kod=>(VT.L||[]).find(t=>t.kod===String(kod));
const vtBekleyen=()=>(VT.L||[]).filter(t=>t.sonuc==='bekliyor');
const vtHata=e=>e.kod==='PERMISSION_DENIED'?'Bu işlem için yetki yok, yöneticiye bildirin.':e.kod==='FAILED_PRECONDITION'||e.kod==='ABORTED'?'Buna az önce karar verilmiş. Sayfayı yenileyin.':'Gönderilemedi. İnterneti kontrol edip tekrar basın.';
async function vtYukle(zorla){if(!vtAcik())return;const a=vtAnahtar();if(VT.anahtar===a&&(VT.yuk||VT.L||Date.now()-VT.hz<20000)&&!zorla)return;if(VT.anahtar!==a)VT.L=null;VT.anahtar=a;VT.yuk=true;
  try{const L=await(a==='*'?sSorgu('vade_talep'):sSorgu('vade_talep','bolge',a));if(VT.anahtar!==a)return;VT.L=L.sort((x,y)=>y.zaman.localeCompare(x.zaman));VT.hata='';}
  catch(e){if(VT.anahtar!==a)return;VT.hata='Vadeler okunamadı (internet?).';VT.hz=Date.now();}
  VT.yuk=false;sRozet();if(aktifBolge()){if(sekme==='cari')document.querySelectorAll('.vt').forEach(k=>{if(!k.querySelector('.form'))vtDoldur(k);});}
  else if(gSekme==='onay'&&!document.querySelector('#icerik textarea')){const y=scrollY;ciz();scrollTo(0,y);}}

// ---------- temsilci: cari kartının içinde ----------
const sb=t=>t.neden?`<br><span style="color:var(--gri)">Sebep: ${esc(t.neden)}</span>`:'';
function vtDurum(m){const t=vtSon(m.kod),s=m.vadeOn?`Vade: <b>${m.vade} gün</b>`:`Vade: <b>${m.vade} gün</b>${t?'':' <span style="color:var(--gri)">(henüz yazılmadı)</span>'}`;
  if(!t)return {s};
  if(t.sonuc==='bekliyor')return {s:s+`<br><b style="color:var(--turuncu)">${esc(t.gun)} gün yazıldı, onay bekliyor</b>${sb(t)}`,bekle:true};
  if(t.sonuc==='red')return {s:s+`<br><span class="kotu">${esc(t.gun)} gün reddedildi: ${esc(t.redNeden)}</span>`};
  return {s:m.vadeOn&&+t.gun===m.vade?s+sb(t):s+`<br><span class="iyi">${esc(t.gun)} gün onaylandı, sonraki güncellemede hesaba girer</span>${sb(t)}`};}
function vtHtml(m){return vtAcik()?`<div class="vt" data-kod="${esc(m.kod)}" style="border-top:1px solid var(--cizgi);padding:8px 0"></div>`:'';}
function vtDoldur(k){const b=aktifBolge(),m=b&&b.cari&&b.cari.musteri.find(x=>String(x.kod)===k.dataset.kod);if(!m)return;const d=vtDurum(m);
  k.innerHTML=`<div>${d.s}</div>${VT.hata?`<div class="kotu">${esc(VT.hata)}</div>`:''}${V.fb.yazar&&VT.L&&!d.bekle?`<button class="vtB" style="margin-top:6px;width:100%;border:1px solid var(--cizgi);background:#fff;border-radius:8px;padding:10px 4px;font-size:13px">${m.vadeOn||vtSon(m.kod)?'Vadeyi değiştir':'Vade yaz'}</button>`:''}`;
  const btn=k.querySelector('.vtB');if(btn)btn.onclick=()=>{const f=document.createElement('div');f.className='form';let gun=0;
    f.innerHTML=`<div style="font-size:12.5px;color:var(--gri);margin-bottom:6px">Müşterinin vadesini seçin</div><div class="ssec">${V.vade.secenek.map(g=>`<button type="button" data-gun="${g}" style="color:var(--yazi);padding:11px 4px;min-width:52px">${g} gün</button>`).join('')}</div><textarea class="vtN" rows="2" maxlength="300" placeholder="Bu vadenin sebebi ne? (zorunlu)" style="margin:8px 0 0"></textarea><button class="vtG" disabled style="width:100%;margin-top:8px;padding:11px;opacity:.5">Onaya gönder</button><div class="dur" aria-live="polite" style="font-size:12.5px;color:var(--kirmizi);margin-top:4px"></div>`;
    btn.replaceWith(f);const G=f.querySelector('.vtG');
    f.querySelectorAll('[data-gun]').forEach(x=>x.onclick=()=>{gun=+x.dataset.gun;f.querySelectorAll('[data-gun]').forEach(y=>{y.classList.toggle('on',y===x);y.style.color=y===x?'#fff':'var(--yazi)';});G.disabled=false;G.style.opacity=1;G.textContent=`${gun} günü onaya gönder`;});
    G.onclick=async()=>{const neden=f.querySelector('.vtN').value.trim(),dur=f.querySelector('.dur');if(neden.length<3){dur.textContent='Vadenin sebebini yazın';f.querySelector('.vtN').focus();return;}dur.textContent='';G.disabled=true;G.textContent='Gönderiliyor…';const o={bolge:b.fbBolge,kod:String(m.kod),ad:m.ad,gun:String(gun),neden,kim:b.temsilci,sonuc:'bekliyor'};
      try{await sYaz([wYeni('vade_talep',o)]);VT.L.unshift({...o,zaman:new Date().toISOString()});vtDoldur(k);}
      catch(e){G.disabled=false;G.textContent=`${gun} günü onaya gönder`;f.querySelector('.dur').textContent=vtHata(e);}};};}
function vtBagla(){if(!vtAcik())return;document.querySelectorAll('.vt').forEach(vtDoldur);vtYukle();}

// ---------- yönetici: Onay sekmesi ----------
function vtOnayEkran(){if(!VT.alt)VT.alt='sog';vtYukle();const nS=(SG.anahtar==='*'&&SG.T||[]).filter(t=>t.sonuc==='bekliyor').length,nV=VT.anahtar==='*'?vtBekleyen().length:0;
  setTimeout(()=>document.querySelectorAll('[data-vta]').forEach(x=>x.onclick=()=>{VT.alt=x.dataset.vta;if(VT.alt==='vade')vtYukle(true);ciz();}),0);
  return `<div class="cf" style="margin-bottom:12px">${[['sog','🧊 Soğutucu',nS],['vade','📅 Vade',nV]].map(([k,a,n])=>`<button data-vta="${k}" class="${k===VT.alt?'on':''}" style="flex:1;padding:10px;font-size:14px">${a} (${n})</button>`).join('')}</div>`+(VT.alt==='vade'?vtListe():sOnayEkran());}
function vtListe(){setTimeout(vtOnayBagla,0);if(!VT.L||VT.anahtar!=='*')return `<div class="kart"><div class="bos">${VT.hata?esc(VT.hata):'Yükleniyor…'}</div></div>`;
  const on=V.vade.rol==='onay',M=new Map();let top=0,yazili=0;for(const b of Object.values(V.bolgeler))for(const m of (b.cari&&b.cari.musteri)||[]){M.set(String(m.kod),m);top++;if(m.vadeOn||VT.L.some(t=>t.kod===String(m.kod)&&t.sonuc==='onay'))yazili++;}
  const K=[...new Set(VT.L.map(t=>t.bolge))].map(k=>[k,fbBolgeAd(k)]).sort((a,b)=>a[1].localeCompare(b[1],'tr')),S=VT.L.filter(t=>!VT.tem||t.bolge===VT.tem),R=S.filter(t=>t.sonuc===VT.f);
  return `<div class="cf" style="margin-bottom:8px">${[['bekliyor','Onay bekleyen'],['onay','Onaylanan'],['red','Reddedilen']].map(([k,a])=>`<button data-vtf="${k}" class="${k===VT.f?'on':''}">${a} (${S.filter(t=>t.sonuc===k).length})</button>`).join('')}</div>
  <select id="vtTem" style="width:100%;padding:10px;border:1px solid var(--cizgi);border-radius:10px;font-size:14.5px;background:#fff;margin-bottom:8px"><option value="">Bütün temsilciler</option>${K.map(([k,a])=>`<option value="${esc(k)}"${k===VT.tem?' selected':''}>${esc(a)}</option>`).join('')}</select>
  <div class="not" style="margin:0 2px 10px">Vadesi onaylanan ${yazili} / ${top} borçlu cari. Diğerleri 30 günle izlenir.</div>
  ${on&&VT.f==='bekliyor'&&R.length>1?`<button class="sbuyuk" id="vtHep" style="background:#444c55">Listedekilerin hepsini onayla (${R.length})</button>`:''}<div class="shata" id="vtOH"></div>
  ${R.length?R.slice(0,150).map(t=>{const m=M.get(t.kod);return `<div class="vk" data-vt="${esc(t._id||'')}"><div class="s"><span>${esc(t.ad)}</span><span>${m&&t.sonuc==='bekliyor'?`${m.vade} → `:''}${esc(t.gun)} gün</span></div><div class="a">${esc(t.kim)} · ${zf(t.zaman)}</div><div style="font-size:13.5px;margin-top:4px">Sebep: <b>${esc(t.neden)}</b></div>
    ${t.sonuc==='bekliyor'?`${m?`<div class="a">Bakiye <b>${tl(m.acik)}</b>${m.gecen>=1?` · vadesi geçen <b class="kotu">${tl(m.gecen)}</b> (${m.maxGec} gün)`:''}</div>`:''}${on?'<div class="dbtn"><button data-vo="onay" class="sonay">✓ Onayla</button><button data-vo="red" class="sred">Reddet</button></div><div class="shata" style="min-height:0;margin:0"></div>':''}`:`<div class="a">${t.sonuc==='onay'?'Onaylayan':'Reddeden'}: <b>${esc(t.onaylayan)}</b>${t.redNeden?' · '+esc(t.redNeden):''}</div>`}</div>`;}).join('')+(R.length>150?`<div class="bos">${R.length-150} kayıt daha var</div>`:''):'<div class="kart"><div class="bos">Kayıt yok.</div></div>'}`;}
async function vtKarar(t,sonuc,redNeden){const o={sonuc,onaylayan:V.ad,redNeden:redNeden||''};
  await sYaz([{update:{name:sYol('vade_talep',t._id),fields:sAl(o)},updateMask:{fieldPaths:Object.keys(o)},updateTransforms:[{fieldPath:'karar',setToServerValue:'REQUEST_TIME'}],currentDocument:{updateTime:t._t}}]);Object.assign(t,o);}
function vtOnayBagla(){const yeni=()=>{const y=scrollY;sRozet();ciz();scrollTo(0,y);};
  document.querySelectorAll('[data-vtf]').forEach(x=>x.onclick=()=>{VT.f=x.dataset.vtf;ciz();});const s=$('#vtTem');if(s)s.onchange=()=>{VT.tem=s.value;ciz();};
  const h=$('#vtHep');if(h)h.onclick=async()=>{if(h.dataset.e!=='1'){h.dataset.e='1';h.textContent='Emin misiniz? Onaylamak için tekrar basın';return;}h.disabled=true;let n=0,k=0;
    for(const t of vtBekleyen().filter(t=>!VT.tem||t.bolge===VT.tem)){h.textContent=`Onaylanıyor… ${++n}`;try{await vtKarar(t,'onay');}catch(_){k++;}}yeni();if(k)$('#vtOH').textContent=`${n-k} onaylandı, ${k} onaylanamadı. Tekrar deneyin.`;};
  document.querySelectorAll('[data-vt]').forEach(k=>{const t=VT.L.find(x=>x._id===k.dataset.vt),hh=k.querySelector('.shata');k.querySelectorAll('[data-vo]').forEach(x=>x.onclick=async()=>{
    if(x.dataset.vo==='red'){if(k.querySelector('textarea'))return;const f=document.createElement('div');f.innerHTML='<textarea class="sin" rows="2" maxlength="200" placeholder="Neden reddedildi? Temsilci görecek" style="margin-top:8px"></textarea><div class="dbtn"><button class="sred">Reddi gönder</button></div>';x.parentElement.after(f);
      f.querySelector('button').onclick=async e=>{const n=f.querySelector('textarea').value.trim();if(!n){hh.textContent='Nedenini yazın';return;}e.target.disabled=true;try{await vtKarar(t,'red',n);yeni();}catch(er){e.target.disabled=false;hh.textContent=vtHata(er);}};return;}
    x.disabled=true;x.textContent='Onaylanıyor…';try{await vtKarar(t,'onay');yeni();}catch(e){x.disabled=false;x.textContent='✓ Onayla';hh.textContent=vtHata(e);}});});}
if(V&&!$('#uyg').hidden)ciz();
