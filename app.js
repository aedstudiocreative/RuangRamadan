'use strict';
const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`;
const pages = [['beranda','nav-home','Beranda'],['jadwal','nav-calendar','Jadwal'],['doa','doa-hands','Do’a'],['quran','quran','Qur’an'],['murotal','quran-audio','Murotal']];
const tasks = [['Salat lima waktu','Jaga yang wajib, satu waktu demi satu waktu.'],['Tilawah Al-Qur’an','Target contoh: 2 halaman hari ini.'],['Zikir & doa','Luangkan waktu sejenak untuk mengingat-Nya.'],['Sedekah','Kebaikan kecil juga berarti.'],['Salat tarawih','Isi malam dengan ibadah.'],['Refleksi harian','Satu hal yang ingin kamu perbaiki.']];
let checked = [true,true,false,false,false,false], meal = 'sahur', reminder = false, day = 0;
let menus = {sahur:['Nasi, telur & sayur bening','Air putih dan buah'],buka:['Air putih & kurma','Sup ayam dan nasi secukupnya']};
const escapeHtml = s => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const total = () => checked.filter(Boolean).length;
const pct = () => Math.round(total() / tasks.length * 100);
const ring = () => `<div class="progress-ring" style="--pct:${pct()}%"><span>${pct()}%</span></div>`;
const heading = (eyebrow,title,sub) => `<div class="intro"><span class="eyebrow">${eyebrow}</span><h1>${title}</h1><p>${sub}</p></div>`;

function home() {
  return `<div class="intro daily-intro"><h1 id="daily-title">${window.RamadanDaily.titleMarkup()}</h1><p>Temani harimu dengan niat baik dan langkah kecil.</p><small id="daily-caption">Renungan hari ini · Berganti setiap hari, WIB</small></div>`
    + `<div id="prayer-home">${window.RamadanPrayer.home()}</div>`
    + `<button class="panel qibla-teaser" type="button" data-open-qibla aria-haspopup="dialog" aria-controls="qibla-dialog"><span class="qibla-teaser-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2.2 5.1-4.8 2.1 2-5.1Z"/><path d="M12 3v2m9 7h-2"/></svg></span><span class="qibla-teaser-copy"><b>Arah Kiblat</b><small>Hitung bearing dari lokasi; panah hanya aktif jika kompas tersedia.</small></span><span class="qibla-teaser-action">Buka</span></button>`
    + `<div class="two-col"><section><div class="section-title"><h2>Ruang untuk berdoa</h2><button class="text-button" data-go="doa">Buka Do’a ${icon('arrow')}</button></div><button class="panel d-home-teaser meal-teaser" data-go="doa"><span class="icon-box">${icon('doa-hands')}</span><span><b>Doa, dzikir & Asmaul Husna</b><small>Arab & arti Indonesia · Bacaan untuk keseharian</small></span>${icon('arrow')}</button></section><section><div class="section-title"><h2>Ruang untuk tilawah</h2></div><div class="panel meal-teaser"><span class="icon-box">${icon('quran')}</span><div><b>Al-Qur’an & terjemahan</b><small>114 surah · 30 juz · Bahasa Indonesia</small></div><button class="text-button" data-go="quran" aria-label="Buka Al-Qur’an dan terjemahan Indonesia">${icon('arrow')}</button></div></section></div><div class="section-title"><h2>Dengarkan & renungkan</h2></div><button class="panel murotal-teaser" data-go="murotal">${icon('quran-audio')}<span><b>Murotal lengkap 30 juz</b><small>Mishary Rashid Alafasy · Streaming audio</small></span>${icon('arrow')}</button><blockquote class="quote">“Sedikit demi sedikit, jadikan kebaikan kebiasaan.”<small>Pengingat kecil untuk hari ini</small></blockquote>`;
}
function schedule() { return heading('RITME HARIAN','Waktu untuk<br><em>mendekat.</em>','Satu hari, banyak kesempatan untuk kembali.') + `<div id="prayer-schedule">${window.RamadanPrayer.schedule(day)}</div>`; }
function worship() { return heading('SEDIKIT, TETAPI KONSISTEN','Rawat niat.<br><em>Tumbuhkan kebiasaan.</em>','Checklist pribadi, bukan ukuran nilai ibadahmu.') + `<div class="panel big-progress">${ring()}<div><h2>${total()} dari 6 ditandai</h2><p>Setiap langkah baik punya arti.</p><span class="eyebrow" style="font-size:8px">PROGRES CONTOH HARI INI</span></div></div><div class="checklist">${tasks.map((t,i)=>`<label class="check-item"><input type="checkbox" data-task="${i}" ${checked[i]?'checked':''}><svg class="task-icon" aria-hidden="true"><use href="#${['prayer-mat','quran','tasbih','charity','mosque','reflection'][i]}"/></svg><span>${t[0]}<small>${t[1]}</small></span>${checked[i]?'<span class="done-label">Ditandai</span>':''}</label>`).join('')}</div><p class="hint">Coba centang atau batalkan. Perubahan hanya di halaman ini dan kembali ke contoh saat dimuat ulang.</p><button class="reset-button" id="reset-checks">Ulangi contoh checklist</button>`; }
function planner() { return heading('PERSIAPAN YANG MENENANGKAN','Sahur cukup.<br><em>Berbuka bersahaja.</em>','Rencanakan yang sederhana, sisakan ruang untuk ibadah.') + `<div class="meal-tabs" role="tablist" aria-label="Jenis rencana"><button role="tab" id="tab-sahur" aria-selected="${meal==='sahur'}" class="${meal==='sahur'?'active':''}" data-meal="sahur">${icon('lantern')}Sahur</button><button role="tab" id="tab-buka" aria-selected="${meal==='buka'}" class="${meal==='buka'?'active':''}" data-meal="buka">${icon('dates')}Buka puasa</button></div><section class="panel" role="tabpanel" aria-labelledby="tab-${meal}"><div class="meal-intro"><span class="icon-box">${icon(meal==='sahur'?'lantern':'dates')}</span><div><h2>${meal==='sahur'?'Menu sahur':'Menu berbuka'}</h2><p>Rencana hari ini · Contoh</p></div></div><ul class="menu-list">${menus[meal].map((m,i)=>`<li><span>${escapeHtml(m)}</span><button class="remove-menu" data-remove="${i}" aria-label="Hapus menu ${escapeHtml(m)}">×</button></li>`).join('')||'<li>Belum ada menu. Coba tambahkan ide.</li>'}</ul><form id="menu-form"><label for="menu-input" class="field-label">Tambahkan ide menu contoh</label><div class="add-row"><input id="menu-input" type="text" maxlength="80" autocomplete="off" placeholder="Misalnya: sup sayur" required><button class="primary" type="submit">Tambah</button></div></form><p class="hint">Jangan masukkan data pribadi. Hanya simulasi; tidak disimpan.</p></section><div class="section-title"><h2>Pengingat opsional</h2><small>Simulasi</small></div><section class="panel"><div class="reminder"><svg class="reminder-icon" aria-hidden="true"><use href="#lantern"/></svg><div class="reminder-copy"><h3>Pengingat sahur & buka</h3><p>Tidak mengirim notifikasi sungguhan.</p></div><button class="switch" id="reminder-toggle" role="switch" aria-label="Pengingat simulasi" aria-checked="${reminder}"></button></div><div class="reminder-state">${reminder?'Aktif di pratinjau saja · 15 menit sebelumnya (contoh)':'Nonaktif · Pilihan ada di tanganmu'}</div></section><p class="hint">Tidak ada izin notifikasi yang diminta. Fitur nyata baru dirancang setelah konsep disetujui.</p>`; }

let active = 'beranda', toastTimer;
function toast(message) { const el=document.getElementById('toast'); el.textContent=message; el.classList.add('show'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove('show'),3000); }
function render(focus=false) {
  if (window.RamadanQibla) window.RamadanQibla.leave();
  if (window.RamadanDoa) window.RamadanDoa.leave();
  if (window.RamadanQuran) window.RamadanQuran.leave();
  if (window.RamadanMurotal) window.RamadanMurotal.leave();
  active=location.hash.slice(1);
  if(active==='ibadah'){history.replaceState(null,'','#doa');active='doa';}
  if(active==='rencana'){history.replaceState(null,'','#quran');active='quran';}
  if(!pages.some(p=>p[0]===active))active='beranda';
  const qiblaAction=`<button type="button" class="nav-btn qibla-nav-action" data-open-qibla aria-haspopup="dialog" aria-controls="qibla-dialog" aria-label="Buka Kompas Kiblat">${icon('nav-qibla')}<span>Kiblat</span></button>`;
  document.querySelectorAll('#side-nav,#bottom-nav').forEach(nav=>{nav.innerHTML=pages.map(([id,ic,label])=>`<a href="#${id}" class="nav-btn ${active===id?'active':''}" ${active===id?'aria-current="page"':''}>${icon(ic)}<span>${label}</span></a>`).join('')+qiblaAction;});
  document.querySelector('.workspace').dataset.view=active;
  const main=document.getElementById('main');
  main.innerHTML=({beranda:home,jadwal:schedule,doa:window.RamadanDoa.view,quran:window.RamadanQuran.view,murotal:window.RamadanMurotal.view}[active])();
  const sectionEyebrow=main.querySelector('.intro > .eyebrow');
  const contextKicker=document.querySelector('.context-kicker');
  contextKicker.textContent=sectionEyebrow?sectionEyebrow.textContent:'RAMADAN, LEBIH BERMAKNA';
  if(sectionEyebrow)sectionEyebrow.remove();
  main.classList.remove('view-enter');void main.offsetWidth;main.classList.add('view-enter');
  if(focus){window.scrollTo(0,0);main.focus({preventScroll:true});}
  bind();window.RamadanDaily.refresh();window.RamadanPrayer.mount(active,day);
  if(active==='murotal')window.RamadanMurotal.mount();
  if(active==='quran')window.RamadanQuran.mount();
  if(active==='doa')window.RamadanDoa.mount();
}
function bind() {
  document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>location.hash=b.dataset.go);
  document.querySelectorAll('[data-open-qibla]').forEach(button=>button.onclick=()=>window.RamadanQibla.open());
  document.querySelectorAll('[data-task]').forEach(el=>el.onchange=()=>{const idx=Number(el.dataset.task);checked[idx]=el.checked;const y=window.scrollY;render();window.scrollTo(0,y);document.querySelector(`[data-task="${idx}"]`).focus({preventScroll:true});});
  document.querySelectorAll('[data-meal]').forEach(el=>el.onclick=()=>{meal=el.dataset.meal;render();document.querySelector(`[data-meal="${meal}"]`).focus({preventScroll:true});});
  document.querySelectorAll('[data-remove]').forEach(el=>el.onclick=()=>{menus[meal].splice(Number(el.dataset.remove),1);render();toast('Menu contoh dihapus dari pratinjau.');});
  const form=document.getElementById('menu-form');
  if(form)form.onsubmit=e=>{e.preventDefault();const text=document.getElementById('menu-input').value.trim();if(!text)return;if(menus[meal].length>=8){toast('Maksimal 8 menu untuk contoh ini.');return;}menus[meal].push(text.slice(0,80));render();document.getElementById('menu-input').focus({preventScroll:true});toast('Ditambahkan ke simulasi. Tidak disimpan.');};
  const toggle=document.getElementById('reminder-toggle');
  if(toggle)toggle.onclick=()=>{reminder=!reminder;render();document.getElementById('reminder-toggle').focus({preventScroll:true});toast(reminder?'Simulasi aktif. Tidak ada notifikasi dikirim.':'Simulasi pengingat dinonaktifkan.');};
  const reset=document.getElementById('reset-checks');
  if(reset)reset.onclick=()=>{checked=[true,true,false,false,false,false];render();toast('Checklist kembali ke data contoh.');};
  const prev=document.getElementById('prev-day'),next=document.getElementById('next-day');
  if(prev)prev.onclick=()=>{day=Math.max(0,day-1);render();};
  if(next)next.onclick=()=>{day=Math.min(2,day+1);render();};
}
const dialog=document.getElementById('info');
document.getElementById('preview-info').onclick=()=>dialog.showModal();
dialog.querySelectorAll('.close,.close-info').forEach(b=>b.onclick=()=>dialog.close());
dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}};
window.addEventListener('hashchange',()=>render(true));
render();window.RamadanPrayer.init();
