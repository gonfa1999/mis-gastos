// Crea el libro de Excel a partir de las facturas confirmadas.
self.Excel={async libro(facturas,CATS){
 if(!self.XLSX)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='libs/xlsx.full.min.js';s.onload=ok;s.onerror=()=>no({user:'No he podido cargar el creador de Excel. Comprueba la conexión.'});document.head.append(s)});
 const dia=s=>/^\d{4}-\d\d-\d\d$/.test(s||''),cent=n=>Math.round(n*100)/100,cat=f=>CATS.includes(f.categoria)?f.categoria:'Otros';
 const A=facturas.filter(f=>f.estado==='ok'&&dia(f.fecha)).sort((a,b)=>a.fecha<b.fecha?-1:1);
 const D=s=>dia(s)?{t:'n',v:Date.UTC(s.slice(0,4),s.slice(5,7)-1,s.slice(8))/864e5+25569,z:'dd/mm/yyyy'}:null,E=n=>n==null?null:{t:'n',v:n,z:'#,##0.00 "€"'},suma=(L,k)=>cent(L.reduce((t,f)=>t+(f[k]||0),0));
 const wb=XLSX.utils.book_new(),hoja=(n,filas,anchos)=>{const s=XLSX.utils.aoa_to_sheet(filas);s['!cols']=anchos.map(wch=>({wch}));s['!autofilter']={ref:s['!ref']};XLSX.utils.book_append_sheet(wb,s,n)};
 hoja('Facturas',[['Fecha','Proveedor','Categoría','Número','NIF','Base imponible','Tipo IVA (%)','IVA','IRPF','Total','Forma de pago','Vencimiento','Notas','Archivo subido','Original guardado'],...A.map(f=>[D(f.fecha),f.proveedor,cat(f),f.numero,f.nif,E(f.base),f.tipoIva,E(f.iva),E(f.irpf),E(f.total),f.pago,D(f.vencimiento),f.notas,f.archivo,f.original||f.vista?'originales/'+(f.original||f.vista):''])],[12,26,22,18,13,15,12,12,12,12,18,13,34,26,48]);
 hoja('Líneas',[['Fecha','Proveedor','Número','Concepto','Cantidad','Importe'],...A.flatMap(f=>(f.lineas||[]).map(l=>[D(f.fecha),f.proveedor,f.numero,l.concepto,l.cantidad,E(l.importe)]))],[12,26,18,44,10,12]);
 const fila=(t,L)=>[t,L.length,E(suma(L,'total')),E(suma(L,'base')),E(suma(L,'iva')),E(suma(L,'irpf')),...CATS.map(c=>E(suma(L.filter(f=>cat(f)===c),'total')))];
 hoja('Resumen',[['Mes','Facturas','Gasto total','Base imponible','IVA','IRPF',...CATS],...[...new Set(A.map(f=>f.fecha.slice(0,7)))].map(m=>fila(m,A.filter(f=>f.fecha.startsWith(m))))],[10,10,14,15,12,12,...CATS.map(()=>21)]);
 return XLSX.write(wb,{bookType:'xlsx',type:'array'})}};
