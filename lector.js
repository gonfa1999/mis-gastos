// Convierte el texto de una factura española en datos. Sin red y sin IA: solo reglas.
// Lector.parse(texto, conocidas) -> campos de la factura + dudas. Un dato que no aparece queda vacío.
{
const strip=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,''),low=s=>strip(s).toLowerCase(),key=s=>low(String(s||'')).replace(/[^a-z0-9]/g,''),cent=n=>Math.round(n*100)/100;
const CATS=['Móvil e internet','Gimnasio y deporte','Hogar y suministros','Alimentación','Ocio y restaurantes','Transporte','Compras','Salud','Otros'];
const MARCAS=[[0,'Movistar','Vodafone','Orange','Yoigo','MásMóvil','Digi','O2','Pepephone','Lowi','Simyo','Jazztel','Finetwork','Euskaltel','Adamo','Avatel'],
[1,'Basic-Fit','McFit','VivaGym','Altafit','GO fit','Synergym','Metropolitan','Anytime Fitness','Fitness Park','Dreamfit','Decathlon','Sprinter'],
[2,'Endesa','Iberdrola','Naturgy','Repsol Luz','TotalEnergies','Holaluz','Octopus Energy','Canal de Isabel II','Aguas de Alicante','Hidraqua','Aigües de Barcelona','Emasa','Leroy Merlin','Ikea'],
[3,'Mercadona','Carrefour','Lidl','Aldi','Consum','Alcampo','Eroski','Hipercor','Ahorramas','Masymas','Supermercados Dia','Bonpreu','Caprabo'],
[4,'Netflix','Spotify','HBO Max','Disney+','Filmin','Dazn','Glovo','Just Eat','McDonald\'s','Burger King','Telepizza','Starbucks','Cinesa','Yelmo','Ticketmaster'],
[5,'Renfe','Ouigo','Iryo','Alsa','Cabify','Uber','Bolt','Free Now','Cepsa','Repsol','Galp','Ballenoil','Plenoil','Vueling','Ryanair','Iberia','Vectalia'],
[6,'Amazon','El Corte Inglés','Zara','Pull&Bear','MediaMarkt','PcComponentes','Primark','Mango','Fnac','AliExpress','Zalando','Apple'],
[7,'Sanitas','Adeslas','DKV','Asisa','Vitaldent','Quirónsalud','General Óptica']].flatMap(([c,...m])=>m.map(n=>({c,n,re:new RegExp('(^|[^a-z0-9])'+low(n).replace(/[^a-z0-9]+/g,'[^a-z0-9]{0,2}')+'(?![a-z0-9])','g')})));
const PISTAS=[[1,/gimnasio|\bgym\b|fitness|crossfit|padel|piscina|cuota (de )?soci/],[0,/tarifa movil|telefonia|fibra|linea movil|\bdatos moviles|llamadas|\bgb\b|internet/],[2,/\bkwh\b|electricidad|energia|potencia contratada|suministro de agua|\bm3\b|alquiler|comunidad de propietarios|gas natural/],[7,/farmacia|clinica|dental|optica|fisioterap|medic/],[5,/gasolina|gasoleo|diesel|parking|aparcamiento|billete|taxi|peaje|autobus/],[3,/supermercado|fruteria|panaderia|carniceria|alimentacion|pescaderia/],[4,/restaurante|cafeteria|\bbar\b|cerveceria|menu|cine|entrada|comensal|suscripcion/],[6,/calzado|zapateria|\btalla\b|tienda|ropa|electronica|libreria/]];
const AMT=/(?<![\d.,\/-])-?\s?(?:\d{1,3}(?:[. ]\d{3})+|\d+)\s?[,.]\s?\d{2}(?![\d\/]|[.,]\d)(-?)/g;
const val=m=>{const neg=/-/.test(m),d=m.replace(/\D/g,'');return(neg?-1:1)*(+d/100)};
const amts=l=>[...l.matchAll(AMT)].filter(m=>!/^\s*%/.test(l.slice(m.index+m[0].length))).map(m=>val(m[0]));
const MES='ene feb mar abr may jun jul ago sep oct nov dic'.split(' ');
const iso=(d,m,y)=>{y=+y;if(y<100)y+=2000;const t=new Date(Date.UTC(y,m-1,d));return y>1999&&y<2100&&t.getUTCMonth()===m-1&&t.getUTCDate()===+d?t.toISOString().slice(0,10):''};
const dates=l=>{const s=low(l),o=[];for(const m of s.matchAll(/(?<!\d)(\d{1,2})\s?[\/.-]\s?(\d{1,2})\s?[\/.-]\s?(\d{4}|\d{2})(?!\d)/g))o.push([m.index,iso(m[1],m[2],m[3])]);for(const m of s.matchAll(/(?<!\d)(20\d\d)[-\/](\d\d)[-\/](\d\d)(?!\d)/g))o.push([m.index,iso(m[3],m[2],m[1])]);
 for(const m of s.matchAll(/(?<!\d)(\d{1,2})[\s-]*(?:de\s+)?(ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)[a-z]*\.?[\s-]*(?:del?\s+)?(20\d\d|\d\d(?!\d))/g))o.push([m.index,iso(m[1],MES.indexOf(m[2])+1,m[3])]);return o.filter(x=>x[1]).sort((a,b)=>a[0]-b[0]).map(x=>x[1])};
const okNif=s=>{const L='TRWAGMYFPDXBNJZSQVHLCKE';if(/^[XYZ\d]\d{7}[A-Z]$/.test(s))return L[+s.slice(0,8).replace(/^[XYZ]/,c=>'XYZ'.indexOf(c))%23]===s[8];if(!/^[A-HJNP-SUVW]\d{7}[\dA-J]$/.test(s))return false;let t=0;for(let i=1;i<8;i++){let n=+s[i];if(i%2){n*=2;n=(n/10|0)+n%10}t+=n}const c=(10-t%10)%10;return s[8]===String(c)||s[8]==='JABCDEFGHI'[c]};

function parse(text,known=[]){
 const L=String(text).split(/\n/).map(s=>s.replace(/\s+/g,' ').trim()).filter(Boolean),N=L.map(low),all=N.join('\n'),K=key(text),dudas=[],o={proveedor:'',nif:'',numero:'',fecha:'',vencimiento:'',base:null,tipoIva:'',iva:null,irpf:null,total:null,pago:'',categoria:'',notas:'',lineas:[]};
 if(K.length<12)return{...o,dudas:['no he podido leer el texto; usa el botón o rellena los datos'],pobre:true};

 // NIF: solo los que tienen la letra de control correcta. Primero empresas, y nunca el del cliente.
 const nifs=[];L.forEach((l,i)=>{for(const m of l.toUpperCase().matchAll(/(?<![A-Z0-9])(?:ES[- ]?)?([A-HJNP-SUVWXYZ]?[-. ]?\d{1,2}[. ]?\d{3}[. ]?\d{3}[- ]?[A-Z\d]?)(?![A-Z0-9])/g)){const s=m[1].replace(/[^A-Z0-9]/g,'');if(okNif(s))nifs.push({s,cli:/cliente|titular|abonado|socio|datos de envio/.test((N[i-1]||'')+' '+N[i]),emp:/^[A-W]/.test(s)})}});
 const byNif=known.find(f=>f.nif&&nifs.some(n=>n.s===key(f.nif).toUpperCase().replace(/^ES(?=.{9}$)/,'')));
 const nif=nifs.find(n=>n.emp&&!n.cli)||nifs.find(n=>n.emp)||nifs.find(n=>!n.cli);

 // Proveedor: ya confirmado > marca conocida > razón social > primera línea
 const byName=known.filter(f=>key(f.proveedor).length>4&&K.includes(key(f.proveedor))).sort((a,b)=>key(b.proveedor).length-key(a.proveedor).length)[0],vieja=byNif||byName;
 const br=MARCAS.map(b=>({...b,h:[...all.matchAll(b.re)]})).filter(b=>b.h.length).sort((a,b)=>b.h.length-a.h.length||a.h[0].index-b.h[0].index)[0];
 if(vieja){o.proveedor=vieja.proveedor;o.nif=byNif?byNif.nif:vieja.nif||'';o.categoria=vieja.categoria;if(!byNif&&nif)o.nif=nif.s}
 else{o.nif=nif?nif.s:'';if(br)o.proveedor=br.n;else{
   const s=L.find((l,i)=>/(^|[\s,])s\.?\s?(l|a)\.?(\s?u\.?)?($|[\s,.;-])/i.test(l)&&!/cliente|titular/.test(N[i])&&key(l).length>5);
   if(s)o.proveedor=s.replace(/^.*?(raz[oó]n social|emisor|proveedor)\s*:?\s*/i,'').replace(/\s*[-|,;]?\s*(c\.?i\.?f|n\.?i\.?f)\b.*$/i,'').slice(0,60).trim();
   else{const f=L.slice(0,6).find((l,i)=>(l.match(/\p{L}/gu)||[]).length>=4&&!/^(factura|ticket|fecha|cliente|n[ºo.]|pagina|copia|recibo|tel)/.test(N[i])&&!amts(l).length&&!dates(l).length);o.proveedor=(f||'').slice(0,60)}
   dudas.push(o.proveedor?'el nombre del proveedor es una deducción.':'no encuentro el proveedor.')}
  if(br)o.categoria=CATS[br.c];else{const p=PISTAS.map(([c,re])=>[c,(all.match(new RegExp(re.source,'g'))||[]).length]).sort((a,b)=>b[1]-a[1])[0];o.categoria=CATS[p[1]?p[0]:8];if(!p[1])dudas.push('no sé qué categoría poner.')}}

 // Fechas
 const lbl=re=>{for(let i=0;i<L.length;i++){const m=N[i].match(re);if(!m)continue;const same=dates(L[i].slice(Math.min(L[i].length,m.index)));if(same[0])return same[0];if(!dates(L[i]).length&&L[i+1]){const nx=dates(L[i+1]);if(nx[0])return nx[0]}}return''};
 o.vencimiento=lbl(/vencimiento|fecha (de )?(cargo|cobro|limite)|fecha prevista de cobro/);
 o.fecha=lbl(/fecha (de )?(la )?(factura|emision|expedicion|compra|operacion)|emitida el|f\. ?factura/)||lbl(/\bfecha\b(?!.*(vencimiento|cargo|cobro|limite|alta|nacimiento))/)||dates(L.filter((l,i)=>!/vencimiento|cargo|cobro|periodo|nacimiento|garantia|desde|hasta/.test(N[i])).join('\n'))[0]||'';
 if(!o.fecha)dudas.push('no encuentro la fecha.');if(o.vencimiento===o.fecha)o.vencimiento='';

 // Número
 for(let i=0;i<L.length&&!o.numero;i++){const m=N[i].match(/(?:(?:n[uº°o]?m?(?:ero)?[.º°:]*\s*(?:de\s+)?(?:la\s+)?(?:factura|fra|ticket|tique|documento|recibo))|(?:(?:factura|fra|ticket|tique|recibo)(?: simplificada)?(?:\s*(?:n[uº°o]?m?(?:ero)?[.º°]*))?))\s*[.:#ºº°-]*\s*/);if(!m)continue;const t=L[i].slice(m.index+m[0].length)||L[i+1]||'',x=t.match(/^[A-Z0-9][A-Z0-9\/._-]*\d[A-Z0-9\/._-]*/i);if(x&&!dates(x[0]).length&&!amts(t.slice(0,x[0].length)).length&&x[0].length>2)o.numero=x[0].replace(/[.,-]+$/,'')}

 // Total: etiquetas de más a menos claras; el importe va en la misma línea o en la siguiente
 const nxt=i=>{const a=amts(L[i]);if(a.length)return a;return L[i+1]&&!/[a-z]{4}/.test(N[i+1])?amts(L[i+1]):[]};
 const no=/sub-?\s?total|total (base|iva|i\.v\.a|impuestos|descuento|dto|ahorr|articulos|unidades|consumo|cuota|servicios|energia)|base imponible|anterior/;let cand=[];
 [/total (a pagar|a abonar|factura|importe|compra|ticket|con iva|iva incl)|importe (total|a pagar|de la factura)|a pagar/,/\btota[l1i]\b|t0tal/,/\bimporte\b|entregado|tarjeta/].forEach((re,p)=>N.forEach((l,i)=>{if(re.test(l)&&!(no.test(l)&&!/total (a pagar|factura)/.test(l))){const a=nxt(i);if(a.length)cand.push({v:a.at(-1),p})}}));
 // Desglose: base e IVA que aparecen impresos y además cuadran entre sí
 const V=[...new Set(L.flatMap(amts))].filter(v=>v!==0),R=[21,10,4,5,7,3];
 const irl=N.findIndex(l=>/irpf|retencion/.test(l));if(irl>=0){const a=nxt(irl);if(a.length)o.irpf=Math.abs(a.at(-1))}
 const rows=[];L.forEach((l,i)=>{const a=amts(l),p=[...N[i].matchAll(/(\d{1,2})(?:[.,]\d{1,2})?\s?%/g)].map(m=>+m[1]).filter(x=>R.includes(x));for(const r of p){let hit=null;for(const b of a)for(const q of a)if(!hit&&b!==q&&Math.abs(b*r/100-q)<.016)hit={r,b,q};if(hit&&!rows.some(x=>x.b===hit.b&&x.r===r)){rows.push(hit);break}}});
 const fit=T=>{const ir=o.irpf||0;if(rows.length){const b=cent(rows.reduce((s,x)=>s+x.b,0)),q=cent(rows.reduce((s,x)=>s+x.q,0));if(Math.abs(b+q-ir-T)<.03)return{b,q,t:[...new Set(rows.map(x=>x.r))].join(', ')}}
  for(const r of R)for(const b of V)if(Math.abs(b)<=Math.abs(T)+ir)for(const q of V)if(Math.abs(b+q-ir-T)<.015&&Math.abs(b*r/100-q)<.016)return{b,q,t:String(r)};
  const lb=N.findIndex(l=>/base imponible|total base|subtotal/.test(l));if(lb>=0)for(const b of nxt(lb)){const q=cent(T+ir-b);if(q>0&&q<b*.22&&V.includes(q))return{b,q,t:''}}return null};
 cand.sort((a,b)=>a.p-b.p);let pick=null,f=null;for(const c of cand){f=c.v?fit(c.v):null;if(f){pick=c.v;break}}
 if(pick==null&&cand.length){const p0=cand.filter(c=>c.p===cand[0].p).map(c=>c.v);pick=p0.at(-1);if(cand[0].p>1||new Set(p0).size>1)dudas.push('el total es una deducción.')}
 if(pick==null){for(const v of[...V].sort((a,b)=>b-a))if(f=fit(v)){pick=v;break}if(pick!=null)dudas.push('el total es una deducción.')}
 if(pick==null)dudas.push('no encuentro el total.');o.total=pick;if(f){o.base=f.b;o.iva=f.q;o.tipoIva=f.t}
 if(/\$|\busd\b|£|\bgbp\b/.test(all)&&!/€|\beur/.test(all))dudas.push('puede no estar en euros; escribe los importes en euros.');

 o.pago=/bizum/.test(all)?'Bizum':/domicilia|recibo bancario|adeudo/.test(all)?'Domiciliación':/tarjeta|visa|mastercard|contactless/.test(all)?'Tarjeta':/transferencia/.test(all)?'Transferencia':/efectivo/.test(all)?'Efectivo':'';
 const per=L.find((l,i)=>/periodo|facturacion del/.test(N[i])&&dates(l).length>1);if(per)o.notas=per.slice(0,120);

 // Detalle: solo si las líneas suman la base o el total; si no, mejor vacío que inventado
 const li=[];for(let i=0;i<L.length;i++){if(/total|base imp|\biva\b|i\.v\.a|irpf|entregado|cambio|tarjeta|saldo|vencimiento|a pagar/.test(N[i])){if(/total/.test(N[i])&&li.length)break;continue}const a=amts(L[i]);if(!a.length)continue;let t=L[i].replace(AMT,' ').replace(/[€]|\b(eur|uds?)\b\.?|\d{1,2}\s?%/gi,' ').replace(/\s+/g,' ').trim();const q=t.match(/^(\d{1,3})\s*x?\s+(?=\p{L})/iu)||t.match(/\s(\d{1,3})$/);if(q)t=t.replace(q[0],' ').trim();if((t.match(/\p{L}/gu)||[]).length<3)continue;li.push({concepto:t.replace(/^[\W_]+|[\W_]+$/g,'').slice(0,120),cantidad:q?+q[1]:1,importe:a.at(-1)})}
 const ls=cent(li.reduce((s,l)=>s+l.importe,0));if(li.length&&[o.total,o.base].some(v=>v!=null&&Math.abs(v-ls)<.02))o.lineas=li.slice(0,60);
 return{...o,dudas,pobre:!o.total||!o.fecha||!o.proveedor}}
self.Lector={parse};if(typeof module!=='undefined')module.exports=self.Lector;
}
