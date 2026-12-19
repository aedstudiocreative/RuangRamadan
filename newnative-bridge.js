(()=>{'use strict';
const ORIGIN='https://aedkacrut.pages.dev',PATH='/app/ramadan/',MAX=4096,LIMIT=1000000;
const APP_ORIGIN='android-app://aedkacrut.pages.dev/com.aedkacrut.ruangramadan';
const trustedSender=e=>(e.origin===APP_ORIGIN&&e.source===null)||(e.origin===ORIGIN&&(e.source===null||e.source===window));
let port=null,nonce='',seq=0,ready=false;
const validId=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x);
const allowed=()=>window.isSecureContext&&location.origin===ORIGIN&&location.pathname===PATH&&window.top===window;
const bytes=s=>new TextEncoder().encode(s).length;
function snapshot(){
 const s=window.RamadanPrayer?.bridgeSnapshot?.()||{};
 return {chosenid:s.chosenid||'',catalogname:s.catalogname||'Lokasi belum tervalidasi',state:s.state||'loading'};
}
function closePort(p){try{p?.close()}catch{}}
function disconnect(){ready=false;nonce='';seq=0;closePort(port);port=null;document.getElementById('native-adzan-settings')?.remove()}
function post(payload){
 if(!allowed()||!ready||!port||seq>=LIMIT)return false;
 const message={v:1,...payload,nonce,seq:seq+1,path:PATH},raw=JSON.stringify(message);
 if(bytes(raw)>MAX){disconnect();return false}
 try{port.postMessage(raw);seq++;return true}catch{disconnect();return false}
}
function send(){
 const s=snapshot();if(!validId(s.chosenid)||!['ready','loading','error'].includes(s.state)||typeof s.catalogname!=='string'||s.catalogname.length>160)return;
 post({type:'CITY_STATE',state:s.state,cityId:s.chosenid,cityName:s.catalogname});
}
function addSettings(){
 if(document.getElementById('native-adzan-settings'))return;
 const parent=document.querySelector('#app-actions');if(!parent)return;
 const b=document.createElement('button');b.id='native-adzan-settings';b.type='button';b.className='text-button';b.textContent='Pengaturan Adzan (Android)';
 b.addEventListener('click',e=>{if(e.isTrusted&&ready)post({type:'OPEN_SETTINGS'})});parent.appendChild(b)
}
function validHello(raw){
 if(typeof raw!=='string'||bytes(raw)>MAX)return null;
 let m;try{m=JSON.parse(raw)}catch{return null}
 if(!m||Array.isArray(m)||Object.keys(m).length!==4||!['v','type','nonce','path'].every(k=>Object.hasOwn(m,k))||m.v!==1||m.type!=='RR_ADZAN_HELLO'||!validId(m.nonce)||m.path!==PATH)return null;
 return m
}
function acceptHello(candidate,m){
 if(ready&&nonce===m.nonce){if(candidate!==port)closePort(candidate);return}
 const old=port;ready=false;nonce=m.nonce;seq=0;port=candidate;if(old!==candidate)closePort(old);ready=true;addSettings();send()
}
function bindCandidate(candidate){
 if(!candidate||typeof candidate!=='object')return;
 candidate.onmessage=e=>{const m=validHello(e?.data);if(m)acceptHello(candidate,m)};
 candidate.onmessageerror=()=>{if(candidate===port)disconnect();else closePort(candidate)};
 try{candidate.start?.()}catch{}
}
function receive(e){
 if(!allowed()||e.isTrusted!==true||!trustedSender(e)||e.ports?.length!==1)return;
 const candidate=e.ports[0];
 if(e.data===''){bindCandidate(candidate);return}
 const m=validHello(e.data);if(m){acceptHello(candidate,m);return}
}
window.addEventListener('message',receive);
document.addEventListener('ramadan:prayer-state',send);
window.addEventListener('pagehide',disconnect);
})();
