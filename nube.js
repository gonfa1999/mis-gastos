// Guarda los datos en el repositorio privado de GitHub. Cada cambio es un único commit con
// facturas.json, gastos.xlsx y el original, así nunca quedan a medias.
// Las claves viven solo en el navegador; nunca se escriben en el repositorio.
{
const C=self.CONFIG,API='https://api.github.com/repos/',CLAVES='mis-gastos-claves';
const CATS=['Móvil e internet','Gimnasio y deporte','Hogar y suministros','Alimentación','Ocio y restaurantes','Transporte','Compras','Salud','Otros'];
const lee=a=>{try{return JSON.parse(a().getItem(CLAVES))}catch{return null}};
let K=lee(()=>localStorage)||lee(()=>sessionStorage)||{};
const guarda=(k,fijo)=>{try{localStorage.removeItem(CLAVES);sessionStorage.removeItem(CLAVES);if(k)(fijo?localStorage:sessionStorage).setItem(CLAVES,JSON.stringify(k))}catch{throw{user:'Este navegador no deja guardar la clave. Prueba fuera del modo privado.'}}K=k||{}};
const J=C.carpeta+'/facturas.json',X=C.carpeta+'/gastos.xlsx',O=C.carpeta+'/originales/';
const espera=ms=>new Promise(r=>setTimeout(r,ms));
async function gh(ruta,o={},tok=K.github){let r;
 try{r=await fetch(API+C.repo+ruta,{method:o.m||'GET',cache:'no-store',headers:{Authorization:'Bearer '+tok,Accept:o.raw?'application/vnd.github.raw+json':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},body:o.b?JSON.stringify(o.b):undefined})}catch{throw{red:1,user:'No hay conexión con GitHub. Comprueba internet e inténtalo otra vez.'}}
 if(r.ok)return r;
 const lim=r.status===429||(r.status===403&&r.headers.get('x-ratelimit-remaining')==='0');
 throw{status:r.status,user:lim?'GitHub pide esperar un poco antes de seguir. Inténtalo en unos minutos.':r.status===401?'La clave de GitHub no es válida o ha caducado. Cámbiala en Ajustes.':r.status===403?'La clave de GitHub no tiene permiso. Necesita "Contents: Read and write" en este repositorio.':r.status===404?'No se encuentra el repositorio. Comprueba que la clave tiene acceso a '+C.repo+'.':'GitHub no ha respondido bien. Inténtalo otra vez.'}}
const gj=async(ruta,o,t)=>(await gh(ruta,o,t)).json();
const b64=async b=>{const u=new Uint8Array(b instanceof Blob?await b.arrayBuffer():b);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
const blobGit=async b=>(await gj('/git/blobs',{m:'POST',b:{content:await b64(b),encoding:'base64'}})).sha;

let docs=new Map(),oyente=null,cabeza='',ultima=0;const listos=new Map(),memoria=new Map(); // listos: originales subidos que esperan a su commit
const avisa=()=>oyente?.({docs:[...docs].map(([id,d])=>({id,data:()=>d})),metadata:{fromCache:false}});
const punta=async()=>(await gj('/git/ref/heads/'+C.rama)).object.sha;
async function baja(sha){try{const t=await(await gh('/contents/'+J+'?ref='+sha,{raw:1})).text(),j=JSON.parse(t);if(!Array.isArray(j.facturas))throw 0;return new Map(j.facturas.map(({id,...d})=>[id,d]))}
 catch(e){if(e?.status===404)return new Map();if(e?.user)throw e;throw{user:'El archivo datos/facturas.json está dañado. Recupera una versión anterior desde GitHub.'}}}
let cola=Promise.resolve();const turno=f=>{const p=cola.then(f);cola=p.catch(()=>{});return p};
const cuenta=m=>JSON.stringify([...m].filter(([,d])=>d.estado==='ok').sort((a,b)=>a[0]<b[0]?-1:1));

// Aplica un cambio sobre la última versión del repositorio. Si otro dispositivo se adelanta, repite.
const cambia=(id,nuevo)=>turno(async()=>{for(let v=0;;v++){
  const ref=await punta(),act=await baja(ref),sig=new Map(act),viejo=act.get(id),arbol=[];
  if(nuevo)sig.set(id,nuevo);else sig.delete(id);
  const usa=d=>[d?.vista,d?.original].filter(Boolean);
  for(const a of usa(nuevo))if(listos.has(a))arbol.push({path:O+a,mode:'100644',type:'blob',sha:listos.get(a)});
  if(!nuevo)for(const a of usa(viejo))if((await gh('/contents/'+O+a+'?ref='+ref,{m:'HEAD'}).catch(e=>{if(e.status===404)return null;throw e})))arbol.push({path:O+a,mode:'100644',type:'blob',sha:null});
  const txt=JSON.stringify({version:1,facturas:[...sig].map(([i,d])=>({id:i,...d}))},null,1);
  arbol.push({path:J,mode:'100644',type:'blob',sha:await blobGit(new Blob([txt]))});
  if(cuenta(act)!==cuenta(sig))arbol.push({path:X,mode:'100644',type:'blob',sha:await blobGit(await Excel.libro([...sig.values()],CATS))});
  const base=(await gj('/git/commits/'+ref)).tree.sha,tree=(await gj('/git/trees',{m:'POST',b:{base_tree:base,tree:arbol}})).sha;
  const message=nuevo?(nuevo.estado==='ok'?(viejo?.estado==='ok'?'Actualiza':'Añade')+' una factura':'Factura por revisar'):'Elimina una factura';
  const sha=(await gj('/git/commits',{m:'POST',b:{message,tree,parents:[ref]}})).sha;
  try{await gj('/git/refs/heads/'+C.rama,{m:'PATCH',b:{sha,force:false}})}catch(e){if((e.status===422||e.status===409)&&v<4){await espera(400*(v+1));continue}throw e}
  usa(nuevo).forEach(a=>listos.delete(a));docs=sig;cabeza=sha;avisa();return}});

const db={doc:p=>{const id=p.split('/')[1];return{set:d=>cambia(id,d),delete:()=>cambia(id,null)}},collection:()=>({onSnapshot(f,mal){oyente=f;sincroniza().catch(e=>mal?.(e))}})};
const sincroniza=()=>turno(async()=>{ultima=Date.now();const r=await punta();if(r===cabeza)return;docs=await baja(r);cabeza=r;avisa()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&oyente&&Date.now()-ultima>30000)sincroniza().catch(()=>{})});

const EXT={'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png'};
const assets={async upload(b){const id=(crypto.randomUUID?.()??Date.now().toString(36)+Math.random().toString(36).slice(2))+'.'+(EXT[b.type]||'bin');listos.set(id,await blobGit(b));memoria.set(id,URL.createObjectURL(b));return{id}},async delete(id){listos.delete(id)}};
const downloads={async save({filename,data}){const u=URL.createObjectURL(new Blob([data])),a=document.createElement('a');a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);return{status:'saved'}}};

// Claude, solo cuando se pulsa el botón y con la clave propia
const sample=()=>{};sample.limits=async()=>({images:{maxCount:5}});
sample.json=async(texto,{images,signal})=>{if(!K.claude)throw{user:'Para usar este botón, añade tu clave de la API de Claude en Ajustes. Se paga aparte.'};
 const content=[];for(const i of images)content.push({type:'image',source:{type:'base64',media_type:'image/jpeg',data:await b64(i)}});content.push({type:'text',text:texto});let r;
 try{r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',signal,headers:{'content-type':'application/json','x-api-key':K.claude,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify({model:C.modelo,max_tokens:8000,messages:[{role:'user',content}]})})}catch{throw signal.aborted?{code:'cancelled'}:{user:'No hay conexión con Claude. Inténtalo otra vez.'}}
 if(!r.ok)throw{user:r.status===401?'La clave de Claude no es válida. Cámbiala en Ajustes.':r.status===429?'Claude pide esperar un poco. Inténtalo en unos minutos.':r.status===404?'El modelo configurado no está disponible. Cámbialo en config.js.':'Claude no ha podido responder. Comprueba la clave y el saldo de tu cuenta.'};
 const t=(await r.json()).content?.filter(c=>c.type==='text').map(c=>c.text).join('')||'';try{return JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1))}catch{throw{user:'Claude no ha podido leer esta factura.'}}};

self.Nube={conectada:!!K.github,claude:!!K.claude,
 async url(id){if(!/^[\w.-]+$/.test(id||''))return'';if(!memoria.has(id)){const b=await(await gh('/contents/'+O+id+'?ref='+C.rama,{raw:1})).arrayBuffer();memoria.set(id,URL.createObjectURL(new Blob([b],{type:Object.keys(EXT).find(k=>EXT[k]===id.split('.').pop())||'application/octet-stream'})))}return memoria.get(id)},
 async conecta(github,claude,fijo){github=github||K.github;claude=claude||K.claude;if(!github)throw{user:'Pega la clave de GitHub para conectar.'};const r=await gj('',{},github);if(!r.private)throw{user:'Este repositorio es público. Ponlo en privado antes de guardar facturas.'};guarda({github,claude},fijo)},
 desconecta(){guarda(null)}};
self.claude={use:async n=>({db:K.github?db:null,assets:K.github?assets:null,downloads,sample:K.github?sample:null})[n]??null};
}
