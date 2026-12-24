// Cari › Sözler ve "Takvime ekle" (Claude, 24.12.2026). Sözler 'donus' kayıtlarından gelir; kurallar "Vadesi geçen" ekranıyla aynıdır (vDurum).
let szAlt='cari';
const szGun=s=>`${s.slice(0,4)}-${s.slice(4,6)}-${s.slice(6,8)}`;
const szAd=s=>new Date(szGun(s)+'T12:00').toLocaleDateString('tr-TR',{day:'numeric',month:'long',weekday:'long'});
// Hâlâ açık sözler: carinin son cevabı söz ise ve sonrasında Prof'ta ödeme görünmüyorsa
function szAcik(b){const v=VD[vk(b)];if(!b.cari||!v)return [];const asof=String(b.cari.asof).split('.').reverse().join(''),bg=gunYaz(new Date());
  return b.cari.musteri.map(m=>{const d=vDurum(m,v.L,asof);if(d.tur!=='soz'&&d.tur!=='sozgecti')return null;const k=v.L.find(x=>x.kod===m.kod&&x.durum==='soz'),s=k.sozTarih.replace(/-/g,'');
    return {m,k,s,n:gunFark(bg,s)};}).filter(Boolean).sort((x,y)=>x.s.localeCompare(y.s)||y.m.acik-x.m.acik);}
function szUst(b){const n=szAcik(b).length;return `<div class="cf" style="margin-bottom:10px">${[['cari','💰 Cariler'],['soz',`📅 Sözler (${n})`]].map(([k,a])=>`<button data-sz="${k}" class="${k===szAlt?'on':''}" style="flex:1;padding:10px;font-size:14px">${a}</button>`).join('')}</div>`;}
function szBagla(b){document.querySelectorAll('[data-sz]').forEach(x=>x.onclick=()=>{szAlt=x.dataset.sz;ciz();scrollTo(0,0);});
  document.querySelectorAll('[data-tak]').forEach(x=>x.onclick=()=>{const z=szAcik(b).find(y=>String(y.m.kod)===x.dataset.tak);if(z)szTakvim(z.m.ad,z.k.sozTarih);});szRozet(b);}
function szListe(b){const v=VD[vk(b)];if(!v||v.yuk)return '<div class="kart"><div class="bos">Yükleniyor…</div></div>';
  const L=szAcik(b),G=[['Günü geçenler',z=>z.n<0,'kotu'],['Bugün',z=>z.n===0,''],['Yarın',z=>z.n===1,''],['Sonraki günler',z=>z.n>1,'']];
  return (v.hata?'<div class="uyari" style="margin:0 0 10px">Sözler okunamadı (internet?). Liste eksik olabilir.</div>':'')+(L.length?G.map(([a,f,c])=>{const R=L.filter(f);return R.length?`<div class="kart"><h2 class="${c}">${a} (${R.length})<span style="float:right">${tl(R.reduce((t,z)=>t+z.m.acik,0))}</span></h2>${R.map(({m,k,s,n})=>`<div style="padding:9px 0;border-top:1px solid var(--cizgi)"><div style="display:flex;justify-content:space-between;gap:10px"><span style="font-weight:600">${esc(m.ad)}</span><b style="white-space:nowrap">${tl(m.acik)}</b></div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:3px"><small style="color:var(--gri)"><span class="${n<0?'kotu':''}">${esc(szAd(s))}${n<0?` · ${-n} gün geçti`:''}</span>${m.gecen>=1?`<br>vadesi geçen ${tl(m.gecen)}`:''}${k.not?`<br>${esc(k.not)}`:''}</small>${n>0&&V.fb.yazar?`<button data-tak="${esc(m.kod)}" style="flex:0 0 auto;border:1px solid var(--cizgi);background:#fff;border-radius:8px;padding:8px 10px;font-size:12.5px;color:var(--mavi)">Takvime ekle</button>`:''}</div></div>`).join('')}</div>`:'';}).join(''):'<div class="kart"><div class="bos">Bekleyen söz yok.</div></div>')
   +`<div class="not" style="margin:0 4px">Tutar carinin açık bakiyesidir (${esc(b.cari?b.cari.asof:'–')}). Ödemesi Prof'ta görünen söz listeden kalkar. Söz günü gelince müşteri "Vadesi geçen" listesine de döner.</div>`;}
function szRozet(b){const e=$('#szRozet');if(!e)return;const n=szAcik(b).filter(z=>z.n===0).length;e.textContent=n;e.hidden=!n;}
function szYenile(b){if(aktifBolge()!==b)return;szRozet(b);if(sekme!=='cari')return;if(szAlt==='soz'){const y=scrollY;ciz();scrollTo(0,y);}else{const x=document.querySelector('[data-sz=soz]');if(x)x.textContent=`📅 Sözler (${szAcik(b).length})`;}}
// Söz günü 09:00. iPhone: uyarısı içinde takvim dosyası; Android: Google Takvim'in hazır doldurulmuş ekranı (uyarı zamanı telefonun takvim ayarından)
const szIos=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
function szTakvim(ad,t){const g=t.replace(/-/g,''),bas='Ödeme sözü: '+ad,not="Pusula > Cari > Sözler";
  if(!szIos()){window.open('https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:bas,dates:`${g}T090000/${g}T091500`,ctz:'Europe/Istanbul',details:not}),'_blank','noopener');return;}
  const k=s=>s.replace(/[\\;,]/g,x=>'\\'+x).replace(/\s+/g,' ');
  const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Sistem Pazarlama//Pusula//TR','BEGIN:VEVENT',`UID:${Date.now()}@pusula`,`DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g,'')}`,`DTSTART:${g}T060000Z`,`DTEND:${g}T061500Z`,'SUMMARY:'+k(bas),'DESCRIPTION:'+k(not),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+k(bas),'TRIGGER:PT0S','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n');
  const u=URL.createObjectURL(new Blob([ics],{type:'text/calendar;charset=utf-8'})),a=document.createElement('a');a.href=u;a.download='odeme-sozu.ics';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);}
// Söz kaydedilince altta çıkan kutu; bugünün sözü için gerekmez
function szSor(ad,t){const e=$('#szK');if(e)e.remove();if(t.replace(/-/g,'')<=gunYaz(new Date()))return;const d=document.createElement('div');d.id='szK';
  d.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(78px + env(safe-area-inset-bottom));z-index:15;background:#1f262d;color:#fff;border-radius:14px;padding:12px 14px;box-shadow:0 6px 24px #0005';
  d.innerHTML=`<div style="font-weight:600">Söz kaydedildi: ${esc(szAd(t.replace(/-/g,'')))}</div><div style="font-size:12.5px;opacity:.8;margin-top:2px">${esc(ad)}</div><div style="display:flex;gap:8px;margin-top:10px"><button data-e style="flex:1;border:0;border-radius:9px;padding:11px;background:#fff;color:#0b5cab;font-weight:700">Takvime ekle</button><button data-k style="flex:0 0 auto;border:1px solid #ffffff55;border-radius:9px;padding:11px 14px;background:none;color:#fff">Gerek yok</button></div>`;
  document.body.append(d);d.querySelector('[data-k]').onclick=()=>d.remove();d.querySelector('[data-e]').onclick=()=>{szTakvim(ad,t);d.remove();};}
if(V&&!$('#uyg').hidden)ciz();
