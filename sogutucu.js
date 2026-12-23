// Soğutucu takibi (Claude, 23.12.2026): temsilci okutur/talep eder, yönetici onaylar, depo teslim alır.
// index.html'deki yardımcıları kullanır (V, $, esc, fbToken, fsUrl, sv, ciz, aktifBolge, sekme, gSekme).
'use strict';
const SG={L:null,T:null,hata:'',yuk:false,anahtar:'',f:'tum',q:'',of:'bekliyor',ds:'okut',df:'tum'};
const S_DURUM={sifir:['Sıfır','m'],saglam:['Sağlam','y'],bos:['Boş duruyor','t'],arizali:['Arızalı','t'],yok:['Yerinde yok','k'],hurdaonay:['Hurda onayı bekliyor','t'],hurda:['Hurda','h']};
const S_TALEP={tasima:'Taşıma',gerial:'Geri alma',degisim:'Değişim',hurda:'Hurdaya ayırma',hurdacikis:'Hurda çıkışı'};
const S_SONUC={bekliyor:['Bekliyor','t'],onay:['Onaylandı','y'],red:['Reddedildi','k']};
const sR=(c,t)=>`<span class="sr ${c}">${esc(t)}</span>`, sD=d=>{const x=S_DURUM[d]||[d,'t'];return sR(x[1],x[0]);};
// Eksik evrak: ariyet hiç yok ya da var ama fotoğrafı eklenmemiş
const sEksik=d=>d.ariyet!=='var'?'Ariyet yok':d.ariyetFoto==='yok'?'Ariyet fotoğrafı yok':'';
const sRol=()=>V.sog?V.sog.rol:'';
const sBarkod=x=>String(x||'').trim().replace(/[ıİ]/g,'I').toUpperCase().replace(/[^A-Z0-9._-]/g,'').slice(0,60);
const sGecerli=b=>b.length>=3&&/[A-Z0-9]/.test(b);
const sId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,10);
const sT=z=>z?new Date(z).toLocaleDateString('tr-TR',{day:'2-digit',month:'2-digit',year:'numeric'}):'–';
const sG=t=>t?String(t).split('-').reverse().join('.'):'';
const sBugun=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
document.head.insertAdjacentHTML('beforeend',`<style>
.sr{display:inline-block;border-radius:6px;padding:2px 8px;font-size:12px;font-weight:600;white-space:nowrap}.sr.y{background:#e2f4e9;color:#14703b}.sr.k{background:#fbe6e4;color:#b02a21}.sr.t{background:#fff0d6;color:#8a5300}.sr.m{background:#e8f0fa;color:#0b5cab}.sr.h{background:#444c55;color:#fff}
.srs{display:flex;gap:6px;margin-top:6px;flex-wrap:wrap}.sbuyuk{width:100%;padding:14px;border:0;border-radius:12px;background:var(--mavi);color:#fff;font-weight:700;font-size:16px;margin-bottom:12px}.sbuyuk:disabled{opacity:.55}
#sogP{position:fixed;inset:0;z-index:20;background:var(--zemin);overflow-y:auto;padding:calc(12px + env(safe-area-inset-top)) 12px calc(28px + env(safe-area-inset-bottom))}#sogP>div{max-width:560px;margin:0 auto}
.sbas{display:flex;align-items:center;gap:10px;margin-bottom:12px;font-weight:700;font-size:17px}.sbas button{border:0;background:#fff;border-radius:10px;padding:9px 13px;font-size:15px}
.salan{display:block;color:var(--gri);font-size:13px;margin:12px 0 5px}.sin{width:100%;padding:12px;border:1px solid var(--cizgi);border-radius:10px;font-size:16px;background:#fff}
.ssec{display:flex;gap:6px;flex-wrap:wrap}.ssec button{flex:1 1 auto;border:1px solid var(--cizgi);background:#fff;border-radius:10px;padding:11px 10px;font-size:14px}.ssec button.on{background:var(--mavi);color:#fff;border-color:var(--mavi);font-weight:600}
.sfoto{display:flex;gap:10px;margin-top:6px}.sfoto label{flex:1;border:1.5px dashed #b6c1cd;border-radius:12px;min-height:92px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:13.5px;color:var(--mavi);background:#fff;overflow:hidden;padding:6px}.sfoto label.var{border-style:solid;border-color:var(--yesil)}.sfoto input{position:absolute;opacity:0;width:1px;height:1px}.sfoto img{max-height:120px;max-width:100%;border-radius:8px}
.skam{background:#1f262d;border-radius:14px;overflow:hidden;position:relative;margin-bottom:12px}.skam video{display:block;width:100%;max-height:52vh;object-fit:cover}.skam i{position:absolute;left:10%;right:10%;top:32%;height:36%;border:3px solid #4fd187;border-radius:12px}
.shata{color:var(--kirmizi);font-size:13.5px;min-height:20px;margin:8px 2px;font-weight:600}.ssonuc{display:flex;gap:8px;overflow-x:auto;margin-top:8px}.ssonuc img{height:130px;border-radius:8px;border:1px solid var(--cizgi)}
.sok button{background:var(--yesil)!important;color:#fff;border-color:var(--yesil)!important;font-weight:700}.sred button,button.sred{color:var(--kirmizi)!important;border-color:var(--kirmizi)!important}button.sonay{background:var(--yesil)!important;color:#fff;border-color:var(--yesil)!important;font-weight:700}
.smus{width:100%;text-align:left;border:0;border-bottom:1px solid var(--cizgi);background:#fff;padding:12px 4px;font-size:15px;display:block}.smus small{color:var(--gri)}
</style>`);

// ---------- Firestore ----------
const sYol=(k,id)=>`projects/${V.fb.projectId}/databases/(default)/documents/${k}/${id}`;
const sAl=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,sv(v)]));
async function sIste(yol,govde){const t=await fbToken();const r=await fetch(fsUrl()+yol,{method:govde?'POST':'GET',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:govde?JSON.stringify(govde):undefined});
  if(r.status===404)return null;if(!r.ok){const j=await r.json().catch(()=>({}));const e=new Error('sunucu '+r.status);e.kod=(([].concat(j)[0]||{}).error||{}).status||r.status;throw e;}return r.json();}
const sCoz=d=>{const o={_id:d.name.split('/').pop(),_t:d.updateTime};for(const [k,v] of Object.entries(d.fields||{}))o[k]=v.stringValue??v.timestampValue??v.bytesValue??'';return o;};
const sGetir=async b=>{const d=await sIste('/sogutucu/'+encodeURIComponent(b));return d?sCoz(d):null;};
// Verilen cari numaralarındaki dolaplar (en çok 30'arlı sorgu)
async function sKodSorgu(K){const P=[];for(let i=0;i<K.length;i+=30)P.push(K.slice(i,i+30));
  const R=await Promise.all(P.map(p=>sIste(':runQuery',{structuredQuery:{from:[{collectionId:'sogutucu'}],where:{fieldFilter:{field:{fieldPath:'kod'},op:'IN',value:{arrayValue:{values:p.map(k=>({stringValue:k}))}}}}}})));
  return R.flat().filter(x=>x.document).map(x=>sCoz(x.document));}
// Cari başka temsilciye geçtiyse dolabın bölgesi arkada düzeltilir; veren kişi ve diğer bilgiler değişmez
async function sBolgeDuzelt(L,sahip){for(const d of L){const y=d.yer==='cari'&&sahip(d.kod);if(!y||y===d.bolge)continue;d.bolge=y;
  if(['temsilci','onay'].includes(sRol()))sYaz([{update:{name:sYol('sogutucu',d.barkod),fields:sAl({bolge:y})},updateMask:{fieldPaths:['bolge']},currentDocument:{updateTime:d._t}}]).catch(()=>{}).then(()=>sGetir(d.barkod)).then(z=>{if(z)d._t=z._t;}).catch(()=>{});}return L;}
async function sSorgu(kol,alan,deger){let L=[];for(let n=0;;n+=500){const q={from:[{collectionId:kol}],limit:500,offset:n};if(alan)q.where={fieldFilter:{field:{fieldPath:alan},op:'EQUAL',value:{stringValue:deger}}};
  const p=(await sIste(':runQuery',{structuredQuery:q})).filter(x=>x.document).map(x=>sCoz(x.document));L=L.concat(p);if(p.length<500)return L;}}
// eski: null → yeni kayıt; kayıt → yalnız o sürüm hâlâ geçerliyse yazar (iki kişi aynı anda değiştiremez)
const wDolap=(b,o,eski)=>({update:{name:sYol('sogutucu',b),fields:sAl(o)},...(eski?{updateMask:{fieldPaths:Object.keys(o)}}:{}),updateTransforms:[{fieldPath:'zaman',setToServerValue:'REQUEST_TIME'}],currentDocument:eski?{updateTime:eski._t}:{exists:false}});
const wYeni=(kol,o,id)=>({update:{name:sYol(kol,id||sId()),fields:sAl(o)},updateTransforms:[{fieldPath:'zaman',setToServerValue:'REQUEST_TIME'}],currentDocument:{exists:false}});
const wLog=o=>wYeni('sogutucu_log',{onaylayan:'',not:'',...o,eposta:V.fb.email});
function wFoto(o,b64){const w=wYeni('sogutucu_foto',o);w.update.fields.veri={bytesValue:b64};return w;}
const sYaz=writes=>sIste(':commit',{writes});
const sHata=e=>e.kod==='FAILED_PRECONDITION'||e.kod==='ALREADY_EXISTS'||e.kod==='ABORTED'?'Bu dolabın kaydı az önce değişti. Geri dönüp yeniden okutun.':e.kod==='PERMISSION_DENIED'?'Bu işlem için yetki yok.':'Kaydedilemedi. İnterneti kontrol edip tekrar basın.';

// ---------- fotoğraf ----------
async function sKucult(dosya,ariyet){const url=URL.createObjectURL(dosya);try{const im=new Image();await new Promise((r,x)=>{im.onload=r;im.onerror=x;im.src=url;});
  let en=ariyet?1600:1000,kal=ariyet?.72:.65;for(let i=0;i<7;i++){const o=Math.min(1,en/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*o);c.height=Math.round(im.naturalHeight*o);
    c.getContext('2d').drawImage(im,0,0,c.width,c.height);const b=c.toDataURL('image/jpeg',kal).split(',')[1];if(b.length*.75<550000)return b;en*=.85;kal-=.04;}throw new Error('büyük');}finally{URL.revokeObjectURL(url);}}

// ---------- barkod okuma ----------
let sKam=null;
function sKamKapat(){if(!sKam)return;const k=sKam;sKam=null;k.dur=true;try{k.akis&&k.akis.getTracks().forEach(t=>t.stop());}catch(_){}}
const sZx=()=>window.ZXing?Promise.resolve():new Promise((r,x)=>{const s=document.createElement('script');s.src='zxing.min.js';s.onload=r;s.onerror=x;document.head.appendChild(s);});
async function sKamAc(video,bul){sKamKapat();const k=sKam={dur:false};const kap=x=>{if(k.dur)return;const b=sBarkod(x);if(!sGecerli(b))return;sKamKapat();try{navigator.vibrate&&navigator.vibrate(80);}catch(_){}bul(b);};
  const akis=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}},audio:false});
  if(k.dur){akis.getTracks().forEach(t=>t.stop());return;}k.akis=akis;video.srcObject=akis;await video.play();
  if('BarcodeDetector'in window){try{const f=await BarcodeDetector.getSupportedFormats();if(f.includes('code_128')){const d=new BarcodeDetector({formats:f.filter(x=>x!=='unknown')});
    const don=async()=>{if(k.dur)return;try{const r=await d.detect(video);if(r.length){kap(r[0].rawValue);if(k.dur)return;}}catch(_){}setTimeout(don,150);};don();return;}}catch(_){}}
  await sZx();if(k.dur)return;const o=new ZXing.MultiFormatReader();o.setHints(new Map([[ZXing.DecodeHintType.TRY_HARDER,true]]));const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});let n=0;
  const tara=()=>{if(k.dur)return;const w=video.videoWidth,h=video.videoHeight;if(w){const dar=n++%3!==2,kw=w*(dar?.86:1),kh=h*(dar?.5:1),oran=Math.min(1,1280/kw);c.width=Math.round(kw*oran);c.height=Math.round(kh*oran);x.drawImage(video,(w-kw)/2,(h-kh)/2,kw,kh,0,0,c.width,c.height);
    try{kap(o.decode(new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(new ZXing.HTMLCanvasElementLuminanceSource(c)))).getText());}catch(_){}}setTimeout(tara,120);};tara();}

// ---------- panel ----------
function sPanel(baslik,ic){sKamKapat();let p=$('#sogP');if(!p){p=document.createElement('div');p.id='sogP';document.body.appendChild(p);document.body.style.overflow='hidden';}
  p.innerHTML=`<div><div class="sbas"><button id="sKapat">← Geri</button><span>${esc(baslik)}</span></div>${ic}</div>`;p.scrollTop=0;$('#sKapat').onclick=sKapat;return p;}
function sKapat(){sKamKapat();const p=$('#sogP');if(p)p.remove();document.body.style.overflow='';}
const sSec=(ad,L,sec)=>`<div class="ssec" data-ad="${ad}">${L.map(([k,a])=>`<button type="button" data-k="${esc(k)}" class="${k===sec?'on':''}">${esc(a)}</button>`).join('')}</div>`;
function sSecBagla(kok,degis){kok.querySelectorAll('.ssec button').forEach(b=>b.onclick=()=>{b.parentElement.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));degis&&degis(b.parentElement.dataset.ad,b.dataset.k);});}
const sDeger=(kok,ad)=>{const b=kok.querySelector(`.ssec[data-ad="${ad}"] button.on`);return b?b.dataset.k:'';};
const sFotoKutu=(t,a)=>`<label data-foto="${t}"><input type="file" accept="image/*" capture="environment"><span>📷 ${a}</span></label>`;
function sFotoBagla(kok,F){kok.querySelectorAll('[data-foto]').forEach(l=>{const i=l.querySelector('input');i.onchange=async()=>{const d=i.files[0];if(!d)return;const s=l.querySelector('span');s.textContent='Hazırlanıyor…';
  try{F[l.dataset.foto]=await sKucult(d,l.dataset.foto==='ariyet');s.innerHTML=`<img alt="" src="data:image/jpeg;base64,${F[l.dataset.foto]}">`;l.classList.add('var');}catch(_){delete F[l.dataset.foto];l.classList.remove('var');s.textContent='Fotoğraf okunamadı, tekrar çekin';}};});}
const sFirma=()=>(V.sog.firmalar||[]).map(x=>[x,x]), sCins=()=>(V.sog.cinsler||[]).map(x=>[x,x]);
const sMarkaYaz=x=>String(x||'').replace(/\s+/g,' ').trim().toLocaleUpperCase('tr').slice(0,40);
const sMarkalar=()=>[...new Set([...(V.sog.markalar||[]),...(SG.L||[]).map(d=>d.dmarka)].filter(Boolean))].sort((a,b)=>a.localeCompare(b,'tr'));
const sBilgi=d=>[d.firma,d.dmarka,d.cins].filter(Boolean).join(' · ');

// barkod ekranı: bul(barkod, elle)
function sOkut(baslik,bul,alt){const p=sPanel(baslik,`<div class="skam" id="sKamK"><video playsinline muted></video><i></i></div>${alt||''}<div class="kart"><label class="salan" style="margin-top:0">Okunmuyorsa numarayı yazın</label><input class="sin" id="sElle" autocapitalize="characters" autocomplete="off" placeholder="Barkod numarası"><div class="shata" id="sH"></div><button class="sbuyuk" style="margin:0" id="sElleB">Devam</button></div>`);
  const git=async(b,elle)=>{const h=$('#sH');if(h){h.style.color='var(--gri)';h.textContent=b+' aranıyor…';}try{await bul(b,elle);}catch(e){const h2=$('#sH');if(h2){h2.style.color='';h2.textContent='Kayda bakılamadı. İnterneti kontrol edin.';const v=p.querySelector('video');v&&sKamAc(v,x=>git(x,false)).catch(()=>{});}}};
  $('#sElleB').onclick=()=>{const b=sBarkod($('#sElle').value);if(!sGecerli(b)){$('#sH').style.color='';$('#sH').textContent='Barkod numarasını yazın';return;}sKamKapat();git(b,true);};
  sKamAc(p.querySelector('video'),b=>git(b,false)).catch(()=>{const k=$('#sKamK');if(k)k.outerHTML='<div class="uyari" style="margin:0 0 12px">Kamera açılamadı. Telefonun ayarlarından bu siteye kamera izni verin ya da numarayı yazın.</div>';});}

// kayıt formu; ayar: {barkod, elle, dolap, durumlar, ariyet, neden, ust, dugme, dolapFoto}
function sForm(baslik,a,kaydet){const d=a.dolap||{},F={},sec={durum:a.durum||'',ariyet:d.ariyet&&a.ariyetKalsin?d.ariyet:''};
  const p=sPanel(baslik,`${a.ust||''}<div class="kart"><label class="salan" style="margin-top:0">Barkod</label><div style="font-weight:700;font-size:18px">${esc(a.barkod)} ${a.elle?'':'<span class="iyi" style="font-size:13px">✓ okundu</span>'}</div>
   ${a.sabit?`<div style="color:var(--gri);font-size:13.5px">${esc(sBilgi(d))}</div>`:`<label class="salan">Dolap hangi firmanın?</label>${sSec('firma',sFirma(),d.firma)}<label class="salan">Dolap markası</label><input class="sin" id="sMar" list="sMarL" maxlength="40" autocomplete="off" autocapitalize="characters" placeholder="Dolabın üstünde yazan üretici markası" value="${esc(d.dmarka||'')}"><datalist id="sMarL">${sMarkalar().map(m=>`<option value="${esc(m)}">`).join('')}</datalist><label class="salan">Dolabın cinsi</label>${sSec('cins',sCins(),d.cins)}`}
   ${a.durumlar?`<label class="salan">${a.durumBaslik||'Durumu'}</label>${sSec('durum',a.durumlar.map(k=>[k,S_DURUM[k][0]]),sec.durum)}`:''}
   ${a.verenSor?`<label class="salan">Dolabı kim verdi?</label><input class="sin" id="sVer" maxlength="60" autocomplete="off" value="${esc(a.verenSor)}"><div class="not" style="margin-top:4px">Başkası verdiyse adını yazın. Sonradan değişmez.</div>`:''}
   ${a.neden?`<label class="salan">Neden?</label><textarea class="sin" id="sNeden" rows="2" maxlength="300" placeholder="Kısaca yazın"></textarea>`:''}
   ${a.ariyet?`<div id="sArB"><label class="salan">Ariyet sözleşmesi var mı?</label>${sSec('ariyet',[['var','Var'],['yok','Yok']],sec.ariyet)}<div id="sAr" ${sec.ariyet==='var'?'':'hidden'}><label class="salan">Ariyet tarihi</label><input class="sin" type="date" id="sArT" max="${sBugun()}" value="${esc(a.ariyetKalsin&&d.ariyetTarih||'')}"><div class="not">İmzalı ariyetin fotoğrafını şimdi ya da sonra ekleyebilirsiniz. Eklenene kadar “Eksik evrak” uyarısı kalır.</div></div></div>`:''}
   <label class="salan">Fotoğraf</label><div class="sfoto">${sFotoKutu('dolap','Dolap'+(a.elle?' (zorunlu)':''))}${a.ariyet?sFotoKutu('ariyet','Ariyet'):a.tip==='eski'?sFotoKutu('ariyet','Ariyet (isteğe bağlı)'):''}</div></div>
   <div class="shata" id="sH"></div><button class="sbuyuk" id="sKay">${a.dugme||'Kaydet'}</button>`);
  const arF=p.querySelector('[data-foto=ariyet]');if(arF&&a.ariyet)arF.hidden=sec.ariyet!=='var';
  sSecBagla(p,(ad,k)=>{if(ad==='ariyet'){$('#sAr').hidden=k!=='var';arF.hidden=k!=='var';}});sFotoBagla(p,F);
  const kay=$('#sKay'),h=m=>{$('#sH').textContent=m;};
  kay.onclick=async()=>{const o={firma:a.sabit?d.firma||'':sDeger(p,'firma'),cins:a.sabit?d.cins||'':sDeger(p,'cins'),dmarka:a.sabit?d.dmarka||'':sMarkaYaz($('#sMar').value),durum:a.durumlar?sDeger(p,'durum'):'',neden:a.neden?$('#sNeden').value.trim():'',veren:a.verenSor?$('#sVer').value.replace(/\s+/g,' ').trim():'',ariyet:a.ariyet?sDeger(p,'ariyet'):'',ariyetTarih:''};
    if(!a.sabit&&!o.firma)return h('Dolabın firmasını seçin');if(!a.sabit&&!o.dmarka)return h('Dolap markasını yazın');if(!a.sabit&&!o.cins)return h('Dolabın cinsini seçin');if(a.durumlar&&!o.durum)return h('Durumunu seçin');if(a.verenSor&&!o.veren)return h('Dolabı kimin verdiğini yazın');if(a.neden&&!o.neden)return h('Nedenini kısaca yazın');
    if(a.tip==='eski'){o.ariyet='var';o.ariyetFoto=F.ariyet?'var':'eski';}
    else if(a.ariyet){if(!o.ariyet)return h('Ariyet var mı, seçin');if(o.ariyet==='var'){o.ariyetTarih=$('#sArT').value;o.ariyetFoto=F.ariyet||a.ariyetKalsin&&d.ariyet==='var'&&d.ariyetFoto!=='yok'?'var':'yok';}else delete F.ariyet;}
    if(a.elle&&!F.dolap)return h('Barkod okunmadığı için dolabın fotoğrafını çekin');
    kay.disabled=true;h('');kay.textContent='Kaydediliyor…';try{await kaydet(o,F);sTamam(a.tamam||'Kaydedildi');}catch(e){kay.disabled=false;kay.textContent=a.dugme||'Kaydet';h(sHata(e));}};}
function sTamam(m){sKapat();const d=document.createElement('div');d.textContent='✓ '+m;d.style.cssText='position:fixed;left:16px;right:16px;bottom:90px;z-index:30;background:#14703b;color:#fff;border-radius:12px;padding:13px;text-align:center;font-weight:600';document.body.appendChild(d);setTimeout(()=>d.remove(),2600);sYukle(true);}
const sUyar=(b,m)=>sPanel(b,`<div class="kart"><div style="font-size:16px;font-weight:600">${m}</div></div><button class="sbuyuk" onclick="sKapat()">Tamam</button>`);
const sFotolar=(F,o)=>Object.entries(F).map(([tur,b])=>wFoto({talep:'',...o,tur,tarih:sBugun()},b));

// ---------- temsilci ----------
const sMusteriler=b=>{const m=new Map();[...(b.musteriler||[]),...((b.cari&&b.cari.musteri)||[]),...(b.almayanlar||[])].forEach(x=>{const k=String(x.kod||'').trim();if(k&&!m.has(k))m.set(k,{kod:k,ad:String(x.ad||'').trim()});});return [...m.values()].sort((x,y)=>x.ad.localeCompare(y.ad,'tr'));};
const S_TIP={yeni:'Yeni talep',eski:'Eski verilen'};
function sMusteriSec(b,tip){const L=sMusteriler(b),n=s=>s.toLocaleLowerCase('tr');const p=sPanel(S_TIP[tip]+': hangi cari?',`<input class="sin" id="sMq" placeholder="Cari adı ya da numarası" autocomplete="off"><div class="kart" style="margin-top:10px" id="sMl"></div>`);
  const yaz=()=>{const q=n($('#sMq').value.trim()),R=L.filter(m=>!q||n(m.ad).includes(q)||m.kod.includes(q));$('#sMl').innerHTML=R.slice(0,60).map(m=>`<button class="smus" data-k="${esc(m.kod)}">${esc(m.ad)}<br><small>${esc(m.kod)}</small></button>`).join('')+(R.length>60?`<div class="not">${R.length-60} cari daha var, aramaya devam edin</div>`:'')+(R.length?'':'<div class="bos">Listede yok. Yeni cari satış yapınca listeye gelir.</div>');
    p.querySelectorAll('.smus').forEach(x=>x.onclick=()=>sCariOkut(b,L.find(m=>m.kod===x.dataset.k),tip));};$('#sMq').oninput=yaz;yaz();}
function sCariOkut(b,m,tip){sOkut(m.ad,(bk,elle)=>sBuldu(b,m,bk,elle,tip));}
const sKim=b=>b?b.temsilci:V.ad;
async function sBuldu(b,m,bk,elle,tip){const e=await sGetir(bk),bol=b.fbBolge,kim=sKim(b),yer={yer:'cari',bolge:bol,kod:m.kod,ad:m.ad};
  const fo={barkod:bk,kod:m.kod,ad:m.ad,bolge:bol,kim};
  if(!e)return sForm(m.ad,{barkod:bk,elle,durumlar:['saglam','arizali','bos'],durum:'saglam',ariyet:tip==='yeni',tip,verenSor:tip==='eski'?kim:'',ust:`<div class="uyari" style="margin:0 0 12px"><b>${S_TIP[tip]}</b> · ${esc(m.ad)}${tip==='eski'?'<br>Ariyet var sayılır.':''}</div>`},(o,F)=>sYaz([wDolap(bk,{barkod:bk,...yer,veren:tip==='yeni'?kim:o.veren,verTarih:tip==='yeni'?sBugun():'',firma:o.firma,cins:o.cins,dmarka:o.dmarka,durum:o.durum,ariyet:o.ariyet,ariyetTarih:o.ariyetTarih,ariyetFoto:o.ariyetFoto,kim,gorulme:sBugun()},null),wLog({barkod:bk,islem:tip==='yeni'?'Yeni verildi':'Eski verilen kayıt',nereden:'',nereye:m.ad,bolge:bol,kim}),...sFotolar(F,fo)]));
  if(e.yer==='cikti')return sUyar(bk,'Bu dolap hurda olarak depodan çıkmış görünüyor. Yöneticiye bildirin.');
  if(e.yer==='cari'&&e.kod===m.kod)return sForm(m.ad,{barkod:bk,elle,dolap:e,durumlar:['saglam','arizali','bos'],durum:['saglam','arizali','bos'].includes(e.durum)?e.durum:'',ariyet:e.ariyetFoto!=='eski',ariyetKalsin:true,ust:'<div class="uyari" style="margin:0 0 12px">Bu dolap zaten bu caride kayıtlı. Bilgileri kontrol edip kaydedin.</div>'},(o,F)=>sYaz([wDolap(bk,{bolge:bol,firma:o.firma,cins:o.cins,dmarka:o.dmarka,durum:o.durum,...(e.ariyetFoto==='eski'?{}:{ariyet:o.ariyet,ariyetTarih:o.ariyetTarih,ariyetFoto:o.ariyetFoto}),kim,gorulme:sBugun()},e),wLog({barkod:bk,islem:'Yerinde görüldü',nereden:m.ad,nereye:m.ad,bolge:bol,kim,not:S_DURUM[o.durum][0]}),...sFotolar(F,fo)]));
  if(e.yer==='depo'){if(!['sifir','saglam'].includes(e.durum))return sUyar(bk,`Bu dolap depoda “${esc((S_DURUM[e.durum]||[e.durum])[0])}” görünüyor, cariye verilemez.`);
    return sForm(m.ad,{barkod:bk,elle,dolap:e,sabit:!!(e.firma&&e.cins),ariyet:true,ust:'<div class="uyari" style="margin:0 0 12px">Depodan çıkan dolap. Bu cariye yazılacak.</div>'},(o,F)=>sYaz([wDolap(bk,{...yer,veren:kim,verTarih:sBugun(),firma:o.firma,cins:o.cins,dmarka:o.dmarka,durum:'saglam',ariyet:o.ariyet,ariyetTarih:o.ariyetTarih,ariyetFoto:o.ariyetFoto,kim,gorulme:sBugun(),nereden:'Depo'},e),wLog({barkod:bk,islem:'Depodan çıkış',nereden:'Depo',nereye:m.ad,bolge:bol,kim}),...sFotolar(F,fo)]));}
  const esk=e.yer==='yolda'?`Depo yolunda (${e.nereden||'–'})`:e.ad;
  sForm('Taşıma talebi',{barkod:bk,elle,dolap:e,sabit:!!(e.firma&&e.cins),neden:true,durumlar:['saglam','arizali','bos'],durum:'saglam',ariyet:true,dugme:'Onaya gönder',tamam:'Onaya gönderildi',ust:`<div class="uyari" style="margin:0 0 12px"><b>Bu dolap başka yerde görünüyor</b><br>Şu an: <b>${esc(esk)}</b><br>Yeni yeri: <b>${esc(m.ad)}</b></div>`},
    (o,F)=>{const id=sId();return sYaz([wYeni('sogutucu_talep',{tur:'tasima',barkod:bk,yeniBarkod:'',firma:o.firma,cins:o.cins,dmarka:o.dmarka,eskiYer:e.yer,eskiBolge:e.bolge,eskiKod:e.kod,eskiAd:esk,yeniBolge:bol,yeniKod:m.kod,yeniAd:m.ad,durum:o.durum,ariyet:o.ariyet,ariyetTarih:o.ariyetTarih,ariyetFoto:o.ariyetFoto,neden:o.neden,kim,bolge:bol,sonuc:'bekliyor'},id),...sFotolar(F,{...fo,talep:id})]);});}
const sTemel=(d,b)=>({barkod:d.barkod,yeniBarkod:'',firma:d.firma,cins:d.cins,dmarka:d.dmarka||'',eskiYer:d.yer,eskiBolge:d.bolge,eskiKod:d.kod,eskiAd:d.ad||'Depo',yeniBolge:'',yeniKod:'',yeniAd:'',ariyet:'',ariyetTarih:'',ariyetFoto:'',kim:sKim(b),bolge:b?b.fbBolge:'D',sonuc:'bekliyor'});
function sGeriAl(b,d){sForm('Geri alma talebi',{barkod:d.barkod,dolap:d,sabit:true,neden:true,durumBaslik:'Dolap ne durumda?',durumlar:['saglam','arizali'],dugme:'Onaya gönder',tamam:'Onaya gönderildi',ust:`<div class="uyari" style="margin:0 0 12px"><b>${esc(d.ad)}</b> → <b>Depo</b></div>`},(o,F)=>{const id=sId();
  return sYaz([wYeni('sogutucu_talep',{...sTemel(d,b),tur:'gerial',yeniAd:'Depo',durum:o.durum,neden:o.neden},id),...sFotolar(F,{barkod:d.barkod,kod:d.kod,ad:d.ad,bolge:d.bolge,kim:sKim(b),talep:id})]);});}
function sDegistir(b,d){sOkut('Yeni dolabı okutun',async(bk,elle)=>{if(bk===d.barkod)return sUyar(bk,'Eski dolabı okuttunuz. Yerine koyduğunuz dolabı okutun.');const y=await sGetir(bk);
  if(y&&!(y.yer==='depo'&&['sifir','saglam'].includes(y.durum)))return sUyar(bk,y.yer==='cari'?`Bu dolap <b>${esc(y.ad)}</b> carisinde görünüyor. Önce onun taşıma ya da geri alma talebini yapın.`:'Bu dolap depoda verilebilir görünmüyor.');
  sForm('Değişim talebi',{barkod:bk,elle,dolap:y,sabit:!!(y&&y.firma&&y.cins),neden:true,durumBaslik:'Alınan eski dolap ne durumda?',durumlar:['saglam','arizali'],durum:'arizali',ariyet:true,dugme:'Onaya gönder',tamam:'Onaya gönderildi',ust:`<div class="uyari" style="margin:0 0 12px"><b>${esc(d.ad)}</b><br>Eski dolap <b>${esc(d.barkod)}</b> depoya, yenisi <b>${esc(bk)}</b> cariye</div>`},(o,F)=>{const id=sId();
    return sYaz([wYeni('sogutucu_talep',{...sTemel(d,b),tur:'degisim',yeniBarkod:bk,yeniFirma:o.firma,yeniCins:o.cins,yeniDmarka:o.dmarka,yeniBolge:d.bolge,yeniKod:d.kod,yeniAd:d.ad,durum:o.durum,neden:o.neden,ariyet:o.ariyet,ariyetTarih:o.ariyetTarih,ariyetFoto:o.ariyetFoto},id),...sFotolar(F,{barkod:bk,kod:d.kod,ad:d.ad,bolge:d.bolge,kim:sKim(b),talep:id})]);});});}
function sDurumForm(b,d){sForm('Durum bildir',{barkod:d.barkod,dolap:d,sabit:true,durumlar:['saglam','arizali','bos','yok'],durum:d.durum,ust:`<div class="uyari" style="margin:0 0 12px"><b>${esc(d.ad)}</b></div>`},(o,F)=>sYaz([wDolap(d.barkod,{durum:o.durum,kim:sKim(b),...(o.durum==='yok'?{}:{gorulme:sBugun()})},d),wLog({barkod:d.barkod,islem:'Durum: '+S_DURUM[o.durum][0],nereden:d.ad,nereye:d.ad,bolge:d.bolge,kim:sKim(b)}),...sFotolar(F,{barkod:d.barkod,kod:d.kod,ad:d.ad,bolge:d.bolge,kim:sKim(b)})]));}
function sAriyet(b,d){const F={};const p=sPanel('Ariyet ekle',`<div class="kart"><b>${esc(d.ad)}</b><div style="color:var(--gri);font-size:13.5px">Barkod ${esc(d.barkod)} · ${esc(sBilgi(d))}</div><label class="salan">Ariyet tarihi</label><input class="sin" type="date" id="sArT" max="${sBugun()}" value="${esc(d.ariyetTarih||sBugun())}"><label class="salan">İmzalı ariyetin fotoğrafı</label><div class="sfoto">${sFotoKutu('ariyet','Ariyet')}</div></div><div class="shata" id="sH"></div><button class="sbuyuk" id="sKay">Kaydet</button>`);sFotoBagla(p,F);
  $('#sKay').onclick=async()=>{const t=$('#sArT').value,h=m=>{$('#sH').textContent=m;};if(!t)return h('Ariyet tarihini girin');if(!F.ariyet)return h('İmzalı ariyetin fotoğrafını çekin');const k=$('#sKay');k.disabled=true;k.textContent='Kaydediliyor…';
    try{await sYaz([wDolap(d.barkod,{ariyet:'var',ariyetTarih:t,ariyetFoto:'var',kim:sKim(b)},d),wLog({barkod:d.barkod,islem:'Ariyet eklendi',nereden:d.ad,nereye:d.ad,bolge:d.bolge,kim:sKim(b)}),...sFotolar(F,{barkod:d.barkod,kod:d.kod,ad:d.ad,bolge:d.bolge,kim:sKim(b)})]);sTamam('Ariyet kaydedildi');}catch(e){k.disabled=false;k.textContent='Kaydet';h(sHata(e));}};}

// ---------- yükleme ----------
const sAnahtar=()=>{const b=V.tur==='depo'?null:aktifBolge();return V.tur==='depo'?'D':b?b.fbBolge:'*';};
async function sDolaplar(a){if(a==='D')return sSorgu('sogutucu','bolge','D');
  if(a==='*'){const m=new Map();Object.values(V.bolgeler).forEach(b=>(b.musteriler||[]).forEach(x=>m.set(x.kod,b.fbBolge)));return sBolgeDuzelt(await sSorgu('sogutucu'),k=>m.get(k));}
  const b=aktifBolge(),K=(b.musteriler||[]).map(x=>x.kod),ks=new Set(K),[A,B]=await Promise.all([sSorgu('sogutucu','bolge',a),sKodSorgu(K)]),m=new Map([...A,...B].map(d=>[d.barkod,d]));
  return sBolgeDuzelt([...m.values()].filter(d=>d.yer==='cari'),k=>ks.has(k)?a:'');}
async function sYukle(zorla){const a=sAnahtar();if(SG.yuk&&SG.anahtar===a&&!zorla)return;if(SG.anahtar!==a){SG.L=null;SG.T=null;}SG.anahtar=a;SG.yuk=true;
  try{const [L,T]=await Promise.all([sDolaplar(a),a==='*'?sSorgu('sogutucu_talep'):sSorgu('sogutucu_talep','bolge',a)]);if(SG.anahtar!==a)return;SG.L=L;SG.T=T.sort((x,y)=>y.zaman.localeCompare(x.zaman));SG.hata='';}
  catch(e){if(SG.anahtar!==a)return;SG.hata=e.kod==='PERMISSION_DENIED'?'Soğutucu bölümü henüz açılmadı.':'Soğutucular okunamadı (internet?).';}
  SG.yuk=false;sCizGerek();sRozet();}
function sCizGerek(){if(V.tur==='depo')return sDepoCiz();const b=aktifBolge();if(b?sekme==='sog':['sog','onay'].includes(gSekme)){const y=scrollY,o=document.activeElement&&document.activeElement.id==='sq';ciz();if(o){const q=$('#sq');if(q){q.focus();q.setSelectionRange(q.value.length,q.value.length);}}scrollTo(0,y);}}
function sRozet(){const e=$('#sRozet');if(!e||!SG.T||SG.anahtar!=='*')return;const n=SG.T.filter(t=>t.sonuc==='bekliyor').length;e.textContent=n;e.hidden=!n;}
const sBekle=()=>SG.hata?`<div class="kart"><div class="bos">${esc(SG.hata)}</div></div>`:'<div class="kart"><div class="bos">Yükleniyor…</div></div>';
const sAcik=d=>(SG.T||[]).find(t=>t.sonuc==='bekliyor'&&(t.barkod===d.barkod||t.yeniBarkod===d.barkod));
const sSay=(e,d,k,c)=>`<div class="sayi"><div class="e">${e}</div><div class="d ${c||''}">${fmt(d)}</div>${k?`<div class="k">${k}</div>`:''}</div>`;
const sBul=(d,q)=>!q||[d.ad,d.kod,d.barkod,d.firma,d.cins,d.dmarka,d.veren].join(' ').toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr'));
const S_SUZ=[['tum','Tümü',()=>true],['evrak','Eksik evrak',d=>!!sEksik(d)],['onay','Onay bekleyen',d=>!!sAcik(d)],['ariza','Arızalı',d=>d.durum==='arizali'],['yok','Yerinde yok',d=>d.durum==='yok']];

function sogEkran(b){setTimeout(()=>sogBagla(b),0);if(!SG.L||SG.anahtar!==sAnahtar()){sYukle();return sBekle();}
  const C=SG.L.filter(d=>d.yer==='cari'),yaz=sRol()==='temsilci',R=C.filter(d=>S_SUZ.find(x=>x[0]===SG.f)[2](d)&&sBul(d,SG.q)).sort((x,y)=>x.ad.localeCompare(y.ad,'tr'));
  const bol=k=>b?'':Object.values(V.bolgeler).find(x=>x.fbBolge===k)?.temsilci||'';
  return `${yaz?'<div style="display:flex;gap:10px"><button class="sbuyuk" id="sYeni">➕ Yeni talep</button><button class="sbuyuk" id="sEski" style="background:#fff;color:var(--mavi);border:1.5px solid var(--mavi)">📋 Eski verilen</button></div>':''}${SG.hata?`<div class="uyari" style="margin:0 0 12px">${esc(SG.hata)}</div>`:''}
  <div class="kart"><div class="sayilar">${sSay('Carilerde',C.length,V.sog.firmalar.map(f=>`${f} ${C.filter(d=>d.firma===f).length}`).join(' · '))}${sSay('Eksik evrak',C.filter(sEksik).length,`Ariyet yok ${C.filter(d=>d.ariyet!=='var').length} · Fotoğraf yok ${C.filter(d=>d.ariyet==='var'&&sEksik(d)).length}`,C.some(sEksik)?'kotu':'')}${b?'':sSay('Depoda',SG.L.filter(d=>d.yer==='depo').length,['sifir','saglam','arizali','hurda'].map(k=>`${S_DURUM[k][0]} ${SG.L.filter(d=>d.yer==='depo'&&(d.durum===k||k==='hurda'&&d.durum==='hurdaonay')).length}`).join(' · '))+sSay('Depo yolunda',SG.L.filter(d=>d.yer==='yolda').length)}</div></div>
  ${b?'':`<div class="kart"><h2>Temsilci temsilci</h2><table><tr><th>Temsilci</th><th>Dolap</th><th>Eksik evrak</th><th>Arızalı</th></tr>${Object.values(V.bolgeler).map(x=>{const y=C.filter(d=>d.bolge===x.fbBolge);return `<tr class="tik" data-k="${esc(x.kod)}" data-s="sog"><td>${esc(x.temsilci)}</td><td>${y.length}</td><td class="${y.some(sEksik)?'kotu':''}">${y.filter(sEksik).length}</td><td>${y.filter(d=>d.durum==='arizali').length}</td></tr>`;}).join('')}</table></div>`}
  <div class="cf" style="margin-bottom:8px">${S_SUZ.map(([k,a,f])=>`<button data-sf="${k}" class="${k===SG.f?'on':''}">${a} (${C.filter(f).length})</button>`).join('')}</div><input class="sin" id="sq" placeholder="Cari adı, no ya da barkod ara" value="${esc(SG.q)}" style="margin-bottom:10px">
  ${R.length?R.slice(0,150).map(d=>{const t=sAcik(d);return `<div class="vk${sEksik(d)?' kir':''}" data-b="${esc(d.barkod)}"><div class="s"><span>${esc(d.ad)}</span></div><div class="a">${esc(d.kod)}${bol(d.bolge)?' · '+esc(bol(d.bolge)):''}</div><div class="a">Barkod <b>${esc(d.barkod)}</b> · ${esc(sBilgi(d))} · Görülme ${sG(d.gorulme)}</div>${d.veren?`<div class="a">Veren: <b>${esc(d.veren)}</b>${d.verTarih?' · '+sG(d.verTarih):''}</div>`:''}
    <div class="srs">${sD(d.durum)}${sEksik(d)?sR('k','⚠ Eksik evrak: '+sEksik(d)):d.ariyetFoto==='eski'?sR('y','Ariyet var (eski dolap)'):sR('y','Ariyet var'+(d.ariyetTarih?' · '+sG(d.ariyetTarih):''))}${t?sR('t','Onay bekliyor: '+S_TALEP[t.tur].toLocaleLowerCase('tr')):''}</div>
    ${yaz&&!t?`${sEksik(d)?`<div class="dbtn"><button data-i="ariyet" class="on">📄 ${d.ariyet==='var'?'Ariyet fotoğrafı ekle':'Ariyet ekle'}</button></div>`:''}<div class="dbtn"><button data-i="degistir">Değiştir</button><button data-i="gerial">Geri al</button><button data-i="durum">Durum</button></div>`:''}
    ${sRol()==='onay'&&!b?'<div class="dbtn"><button data-i="sil" class="sred" style="flex:0 0 auto;padding:7px 12px">Yanlış kaydı sil</button></div>':''}</div>`;}).join('')+(R.length>150?`<div class="bos">${R.length-150} dolap daha var, arama yapın</div>`:''):'<div class="kart"><div class="bos">Kayıt yok.</div></div>'}
  ${b?`<div class="kart"><h2>${yaz?'Taleplerim':'Talepler'}</h2>${SG.T.length?SG.T.slice(0,25).map(t=>`<div class="mus"><span>${esc(t.barkod)} · ${S_TALEP[t.tur]}<br><small style="white-space:normal">${esc(t.eskiAd)} → ${esc(t.yeniAd)}</small>${t.redNeden?`<br><small class="kotu" style="white-space:normal">${esc(t.redNeden)}</small>`:''}</span>${sR(S_SONUC[t.sonuc][1],S_SONUC[t.sonuc][0])}</div>`).join(''):'<div class="bos">Talep yok</div>'}</div>`:''}`;}
function sogBagla(b){const y=$('#sYeni');if(y){y.onclick=()=>sMusteriSec(b,'yeni');$('#sEski').onclick=()=>sMusteriSec(b,'eski');}const q=$('#sq');if(q)q.oninput=()=>{SG.q=q.value;sCizGerek();};
  document.querySelectorAll('[data-sf]').forEach(x=>x.onclick=()=>{SG.f=x.dataset.sf;sCizGerek();});
  document.querySelectorAll('.vk[data-b] [data-i]').forEach(x=>x.onclick=()=>{const d=SG.L.find(z=>z.barkod===x.closest('.vk').dataset.b),i=x.dataset.i;if(i==='sil'){if(x.dataset.e!=='1'){x.dataset.e='1';x.textContent='Emin misiniz? Silmek için tekrar basın';return;}x.disabled=true;
      sYaz([{delete:sYol('sogutucu',d.barkod),currentDocument:{updateTime:d._t}},wLog({barkod:d.barkod,islem:'Kayıt silindi',nereden:d.ad,nereye:'',bolge:d.bolge,kim:V.ad})]).then(()=>sTamam('Kayıt silindi')).catch(e=>{x.textContent=sHata(e);});return;}
    ({ariyet:sAriyet,degistir:sDegistir,gerial:sGeriAl,durum:sDurumForm})[i](b,d);});}

// ---------- yönetici onayı ----------
function sOnayEkran(){setTimeout(sOnayBagla,0);if(!SG.T||SG.anahtar!=='*'){sYukle();return sBekle();}
  const n=k=>SG.T.filter(t=>t.sonuc===k).length,R=SG.T.filter(t=>t.sonuc===SG.of),on=sRol()==='onay',H=R.filter(t=>t.tur==='hurda');
  return `<div class="cf" style="margin-bottom:10px">${[['bekliyor','Bekleyen'],['onay','Onaylanan'],['red','Reddedilen']].map(([k,a])=>`<button data-of="${k}" class="${k===SG.of?'on':''}">${a} (${n(k)})</button>`).join('')}</div>
  ${on&&SG.of==='bekliyor'&&H.length>1?`<button class="sbuyuk" id="sHep" style="background:#444c55">Hurdaya ayırmaların hepsini onayla (${H.length})</button>`:''}<div class="shata" id="sOH"></div>
  ${R.length?R.slice(0,80).map(t=>`<div class="vk" data-t="${esc(t._id)}"><div class="s"><span>${S_TALEP[t.tur]}</span><span style="color:var(--gri);font-weight:400;font-size:12.5px">${esc(t.barkod)}${t.yeniBarkod?' → '+esc(t.yeniBarkod):''}</span></div><div style="margin-top:4px">${esc(t.eskiAd)} → <b>${esc(t.yeniAd)}</b></div>
    <div class="a">${esc(sBilgi(t))}</div><div class="a">Talep eden: <b>${esc(t.kim)}</b> · ${zf(t.zaman)}</div>${t.neden?`<div class="a">Neden: ${esc(t.neden)}</div>`:''}<div class="srs">${t.durum?sD(t.durum):''}${['tasima','degisim'].includes(t.tur)?(t.ariyet!=='var'?sR('k','Yeni ariyet yok'):t.ariyetFoto==='yok'?sR('k','Ariyet var, fotoğrafı yok'):sR('y','Yeni ariyet var'+(t.ariyetTarih?' · '+sG(t.ariyetTarih):''))):t.tur==='gerial'?sR('t','Ariyet kapanacak'):''}</div>
    ${t.sonuc==='bekliyor'?`<div class="dbtn"><button data-o="foto">🖼 Fotoğraflar</button></div><div class="ssonuc" hidden></div>${on?'<div class="dbtn"><button data-o="onay" class="sonay">✓ Onayla</button><button data-o="red" class="sred">Reddet</button></div>':''}<div class="shata"></div>`:`<div class="a">${S_SONUC[t.sonuc][0]}: <b>${esc(t.onaylayan)}</b>${t.redNeden?' · '+esc(t.redNeden):''}</div>`}</div>`).join(''):'<div class="kart"><div class="bos">Talep yok.</div></div>'}`;}
const wKarar=(t,o)=>({update:{name:sYol('sogutucu_talep',t._id),fields:sAl(o)},updateMask:{fieldPaths:Object.keys(o)},updateTransforms:[{fieldPath:'karar',setToServerValue:'REQUEST_TIME'}],currentDocument:{updateTime:t._t}});
async function sOnayla(t){const e=await sGetir(t.barkod),ayni=e&&e.yer===t.eskiYer&&e.kod===t.eskiKod;if(!ayni){const x=new Error();x.kod='yer';throw x;}
  const o=V.ad,W=[wKarar(t,{sonuc:'onay',onaylayan:o})],log=(barkod,islem,nereden,nereye,bolge)=>W.push(wLog({barkod,islem,nereden,nereye,bolge,kim:t.kim,onaylayan:o,not:t.neden}));
  const depoya={yer:'yolda',bolge:'D',kod:'',ad:'',veren:'',verTarih:'',ariyet:'',ariyetTarih:'',ariyetFoto:'',durum:t.durum,nereden:t.eskiAd,kim:t.kim};
  if(t.tur==='tasima'){W.push(wDolap(t.barkod,{yer:'cari',bolge:t.yeniBolge,kod:t.yeniKod,ad:t.yeniAd,veren:t.kim,verTarih:sGun(t.zaman),firma:t.firma,cins:t.cins,dmarka:t.dmarka,durum:t.durum,ariyet:t.ariyet,ariyetTarih:t.ariyetTarih,ariyetFoto:t.ariyetFoto||'',nereden:t.eskiAd,kim:t.kim,gorulme:sGun(t.zaman)},e));log(t.barkod,'Taşıma',t.eskiAd,t.yeniAd,t.yeniBolge);}
  else if(t.tur==='gerial'){W.push(wDolap(t.barkod,depoya,e));log(t.barkod,'Geri alma',t.eskiAd,'Depo',t.eskiBolge);}
  else if(t.tur==='degisim'){const y=await sGetir(t.yeniBarkod);if(y&&!(y.yer==='depo'&&['sifir','saglam'].includes(y.durum))){const x=new Error();x.kod='yeni';throw x;}
    W.push(wDolap(t.barkod,depoya,e),wDolap(t.yeniBarkod,{barkod:t.yeniBarkod,yer:'cari',bolge:t.yeniBolge,kod:t.yeniKod,ad:t.yeniAd,veren:t.kim,verTarih:sGun(t.zaman),firma:t.yeniFirma,cins:t.yeniCins,dmarka:t.yeniDmarka,durum:'saglam',ariyet:t.ariyet,ariyetTarih:t.ariyetTarih,ariyetFoto:t.ariyetFoto||'',nereden:y?'Depo':'',kim:t.kim,gorulme:sGun(t.zaman)},y));log(t.barkod,'Değişim (eski)',t.eskiAd,'Depo',t.eskiBolge);log(t.yeniBarkod,'Değişim (yeni)',y?'Depo':'',t.yeniAd,t.yeniBolge);}
  else if(t.tur==='hurda'){W.push(wDolap(t.barkod,{durum:'hurda',kim:t.kim},e));log(t.barkod,'Hurdaya ayrıldı','Depo','Depo','D');}
  else if(t.tur==='hurdacikis'){W.push(wDolap(t.barkod,{yer:'cikti',bolge:'X',kim:t.kim},e));log(t.barkod,'Hurda çıkışı','Depo','Hurdacı','D');}
  await sYaz(W);}
const sGun=z=>{const d=new Date(z);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
async function sReddet(t,neden){const W=[wKarar(t,{sonuc:'red',onaylayan:V.ad,redNeden:neden})];if(t.tur==='hurda'){const e=await sGetir(t.barkod);if(e&&e.durum==='hurdaonay')W.push(wDolap(t.barkod,{durum:'arizali'},e));}
  W.push(wLog({barkod:t.barkod,islem:S_TALEP[t.tur]+' reddedildi',nereden:t.eskiAd,nereye:t.yeniAd,bolge:t.bolge,kim:t.kim,onaylayan:V.ad,not:neden}));await sYaz(W);}
const sOHata=e=>e.kod==='yer'?'Dolabın yeri talepten sonra değişmiş. Bu talebi reddedin, temsilci yeniden okutsun.':e.kod==='yeni'?'Yeni dolap artık verilebilir değil. Talebi reddedin.':sHata(e);
function sOnayBagla(){document.querySelectorAll('[data-of]').forEach(x=>x.onclick=()=>{SG.of=x.dataset.of;ciz();});
  const h=$('#sHep');if(h)h.onclick=async()=>{if(h.dataset.e!=='1'){h.dataset.e='1';h.textContent='Emin misiniz? Onaylamak için tekrar basın';return;}h.disabled=true;let n=0,k=0;for(const t of SG.T.filter(t=>t.sonuc==='bekliyor'&&t.tur==='hurda')){h.textContent=`Onaylanıyor… ${++n}`;try{await sOnayla(t);}catch(_){k++;}}sTamam(k?`${n-k} onaylandı, ${k} onaylanamadı`:`${n} hurda onaylandı`);};
  document.querySelectorAll('.vk[data-t]').forEach(k=>{const t=SG.T.find(x=>x._id===k.dataset.t),hh=k.querySelector('.shata');k.querySelectorAll('[data-o]').forEach(x=>x.onclick=async()=>{const i=x.dataset.o;
    if(i==='foto'){const g=k.querySelector('.ssonuc');g.hidden=false;g.innerHTML='Yükleniyor…';try{const F=await sSorgu('sogutucu_foto','talep',t._id);g.innerHTML=F.length?F.map(f=>`<img alt="${esc(f.tur)}" src="data:image/jpeg;base64,${f.veri}">`).join(''):'Fotoğraf eklenmemiş.';g.querySelectorAll('img').forEach(m=>m.onclick=()=>{const p=sPanel(m.alt==='ariyet'?'Ariyet':'Dolap',`<img src="${m.src}" style="width:100%;border-radius:10px">`);});}catch(_){g.textContent='Fotoğraflar okunamadı.';}return;}
    if(i==='red'){const f=document.createElement('div');f.innerHTML='<textarea class="sin" rows="2" maxlength="200" placeholder="Neden reddedildi? Temsilci görecek" style="margin-top:8px"></textarea><div class="dbtn"><button class="sred">Reddi gönder</button></div>';if(k.querySelector('textarea'))return;x.parentElement.after(f);f.querySelector('button').onclick=async e=>{const n=f.querySelector('textarea').value.trim();if(!n){hh.textContent='Nedenini yazın';return;}e.target.disabled=true;try{await sReddet(t,n);sTamam('Reddedildi');}catch(er){e.target.disabled=false;hh.textContent=sHata(er);}};return;}
    x.disabled=true;x.textContent='Onaylanıyor…';try{await sOnayla(t);sTamam('Onaylandı');}catch(e){x.disabled=false;x.textContent='✓ Onayla';hh.textContent=sOHata(e);}});});}

// ---------- depo ----------
function sDepoBaslat(){$('#giris').hidden=true;$('#uyg').hidden=false;$('#hAd').textContent='Depo';$('#hBolge').textContent='Soğutucu takibi';$('#hTarih').textContent='';sDepoCiz();sYukle();}
function sDepoCiz(){const Y=(SG.L||[]).filter(d=>d.yer==='yolda'),D=(SG.L||[]).filter(d=>d.yer==='depo');
  $('#nav').innerHTML=[['okut','📷','Okut'],['depo','🧊','Depodakiler'],['yolda','🚚','Yolda']].map(([k,i,a])=>`<button data-d="${k}" class="${k===SG.ds?'aktif':''}"><span>${i}</span>${a}${k==='yolda'&&Y.length?`<em>${Y.length}</em>`:''}</button>`).join('');
  document.querySelectorAll('nav button').forEach(x=>x.onclick=()=>{SG.ds=x.dataset.d;sDepoCiz();scrollTo(0,0);});
  const ic=$('#icerik');if(!SG.L){ic.innerHTML=sBekle();return;}const say=k=>D.filter(d=>d.durum===k||k==='hurda'&&d.durum==='hurdaonay').length,uy=SG.hata?`<div class="uyari" style="margin:0 0 12px">${esc(SG.hata)}</div>`:'';
  const satir=(d,ek)=>`<div class="vk" data-b="${esc(d.barkod)}"><div class="s"><span>${esc(d.barkod)}</span></div><div class="a">${esc(sBilgi(d))}</div><div class="a">${d.nereden?esc(d.nereden)+' · ':''}${sT(d.zaman)}</div><div class="srs">${d.yer==='yolda'?sR('t','Yolda'):''}${sD(d.durum)}</div>${ek||''}</div>`;
  if(SG.ds==='okut'){const bg=sBugun();ic.innerHTML=uy+`<button class="sbuyuk" id="sDO">📷 Dolap okut</button><div class="kart"><h2>Depoda ${D.length} dolap</h2><div class="sayilar">${['sifir','saglam','arizali','hurda'].map(k=>sSay(S_DURUM[k][0],say(k))).join('')}</div><div class="not">Bugün okutulan: <b>${D.filter(d=>d.gorulme===bg).length}</b></div></div>${Y.length?`<div class="uyari">Sahadan gelecek <b>${Y.length}</b> dolap var. Gelince okutun.</div>`:''}`;$('#sDO').onclick=sDepoOkut;}
  else if(SG.ds==='yolda'){ic.innerHTML=uy+(Y.length?Y.map(d=>satir(d,'<div class="dbtn"><button data-i="al">📷 Okut, teslim al</button></div>')).join(''):'<div class="kart"><div class="bos">Yolda dolap yok.</div></div>');ic.querySelectorAll('[data-i=al]').forEach(x=>x.onclick=sDepoOkut);}
  else{const F=[['tum','Tümü'],['sifir','Sıfır'],['saglam','Sağlam'],['arizali','Arızalı'],['hurda','Hurda']],R=D.filter(d=>(SG.df==='tum'||d.durum===SG.df||SG.df==='hurda'&&d.durum==='hurdaonay')&&sBul(d,SG.q));
    ic.innerHTML=uy+`<div class="cf" style="margin-bottom:8px">${F.map(([k,a])=>`<button data-df="${k}" class="${k===SG.df?'on':''}">${a} (${k==='tum'?D.length:say(k)})</button>`).join('')}</div>${R.length?R.map(d=>satir(d,sAcik(d)?'<div class="srs">'+sR('t','Onay bekliyor')+'</div>':d.durum==='hurda'?'<div class="dbtn"><button data-i="cikis">Hurda depodan çıkacak</button></div>':'')).join(''):'<div class="kart"><div class="bos">Kayıt yok.</div></div>'}`;
    ic.querySelectorAll('[data-df]').forEach(x=>x.onclick=()=>{SG.df=x.dataset.df;sDepoCiz();});
    ic.querySelectorAll('[data-i=cikis]').forEach(x=>x.onclick=()=>{const d=SG.L.find(z=>z.barkod===x.closest('.vk').dataset.b);sForm('Hurda çıkışı',{barkod:d.barkod,dolap:d,sabit:true,neden:true,dugme:'Onaya gönder',tamam:'Onaya gönderildi'},(o,Fo)=>{const id=sId();return sYaz([wYeni('sogutucu_talep',{...sTemel(d,null),tur:'hurdacikis',eskiAd:'Depo',yeniAd:'Hurdacı',durum:'hurda',neden:o.neden},id),...sFotolar(Fo,{barkod:d.barkod,kod:'',ad:'Depo',bolge:'D',kim:V.ad,talep:id})]);});});}}
function sDepoOkut(){sOkut('Dolap okut',async(bk,elle)=>{const e=await sGetir(bk),kim=V.ad;
  if(e&&e.yer==='cari')return sForm('Depoya geldi mi?',{barkod:bk,elle,dolap:e,sabit:true,neden:true,durumlar:['saglam','arizali'],dugme:'Onaya gönder',tamam:'Onaya gönderildi',ust:`<div class="uyari" style="margin:0 0 12px">Bu dolap hâlâ <b>${esc(e.ad)}</b> carisinde görünüyor. Geri alma onayına gönderilecek; onaylanınca “Yolda” bölümünden teslim alın.</div>`},(o,F)=>{const id=sId();return sYaz([wYeni('sogutucu_talep',{...sTemel(e,null),tur:'gerial',yeniAd:'Depo',durum:o.durum,neden:o.neden},id),...sFotolar(F,{barkod:bk,kod:e.kod,ad:e.ad,bolge:'D',kim,talep:id})]);});
  if(e&&(e.yer==='cikti'||e.durum==='hurda'))return sUyar(bk,e.yer==='cikti'?'Bu dolap hurda olarak çıkmış görünüyor. Yöneticiye bildirin.':'Bu dolap hurda olarak kayıtlı.');
  if(e&&e.durum==='hurdaonay')return sUyar(bk,'Bu dolabın hurda onayı bekleniyor.');
  const yol=e&&e.yer==='yolda';sForm(yol?'Teslim al':'Depo sayımı',{barkod:bk,elle,dolap:e,sabit:!!(yol&&e.firma&&e.cins),durumBaslik:'Dolap nasıl?',durumlar:(yol?['saglam','arizali']:['sifir','saglam','arizali']).concat('hurdaonay'),durum:e&&!yol?e.durum:'',ust:yol?`<div class="uyari" style="margin:0 0 12px"><b>${esc(e.nereden)}</b> → Depo</div>`:'',dugme:yol?'✓ Teslim aldım':'Kaydet, sıradakini okut'},async(o,F)=>{
    const W=[wDolap(bk,{barkod:bk,yer:'depo',bolge:'D',kod:'',ad:'',firma:o.firma,cins:o.cins,dmarka:o.dmarka,durum:o.durum,ariyet:'',ariyetTarih:'',ariyetFoto:'',nereden:e?e.nereden||'':'',kim,gorulme:sBugun()},e),wLog({barkod:bk,islem:yol?'Depo teslim aldı':e?'Depo sayımı':'Depo ilk kayıt',nereden:yol?e.nereden:'',nereye:'Depo',bolge:'D',kim,not:o.durum==='hurdaonay'?'Hurda':S_DURUM[o.durum][0]}),...sFotolar(F,{barkod:bk,kod:'',ad:'Depo',bolge:'D',kim})];
    if(o.durum==='hurdaonay')W.push(wYeni('sogutucu_talep',{...sTemel({barkod:bk,firma:o.firma,cins:o.cins,dmarka:o.dmarka,yer:'depo',bolge:'D',kod:'',ad:'Depo'},null),tur:'hurda',yeniAd:'Hurda',durum:'hurdaonay',neden:''}));
    await sYaz(W);if(!yol)setTimeout(sDepoOkut,50);});
  const h=[...document.querySelectorAll('#sogP [data-k=hurdaonay]')][0];if(h)h.textContent='Hurda';});}
