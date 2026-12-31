/* Offline label interpretation: OCR supplies literal text; no network or remote catalog. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SalaLabel=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const normalize=s=>String(s||'').normalize('NFKC').replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g,'').replace(/[\u2010-\u2015\u2212]/g,'-');
 const refKey=s=>normalize(s).trim().toUpperCase();
 const areaKey=s=>normalize(s).toLowerCase().replace(/fili di sutura\s*\/\s*/,'fili ').replace(/materiale\s*3[°º]\s*piano/,'materiale terzo piano').trim();
 const validRef=s=>/^[A-Z0-9][A-Z0-9./-]{1,39}$/i.test(s||'');
 function iso(y,m,d){y=+y;m=+m;d=+d;if(y<2000||y>2099||m<1||m>12||d<1||d>31)return '';let t=new Date(Date.UTC(y,m-1,d));return t.getUTCFullYear()===y&&t.getUTCMonth()===m-1&&t.getUTCDate()===d?[y,String(m).padStart(2,'0'),String(d).padStart(2,'0')].join('-'):'';}
 function dateStr(s){let m=String(s||'').match(/^(20\d{2})[-/.](\d{2})[-/.](\d{2})$/);return m?iso(m[1],m[2],m[3]):'';}
 function namesFor(ref,gtin,area,entries){let matched=entries.filter(x=>(ref&&refKey(x.ref)===refKey(ref))||(!ref&&gtin&&x.gtin===gtin));let same=matched.filter(x=>areaKey(x.area)===areaKey(area));if(same.length)matched=same;let prior=matched.filter(x=>x.existing);if(prior.length)matched=prior;return [...new Set(matched.map(x=>String(x.name||'').trim()).filter(Boolean))];}
 function parse(raw,native={},entries=[],area=''){
  let t=normalize(raw),notes=[],result={name:'',ref:'',lot:'',expiry:'',gtin:'',notes};
  let gt=t.match(/\(\s*0\s*1\s*\)[ \t]*([0-9]{14})(?=\s|\(|$)/);if(gt)result.gtin=gt[1];
  let d=t.match(/\(\s*1\s*7\s*\)\s*([0-9][ \t]*[0-9][ \t]*[0-9][ \t]*[0-9][ \t]*[0-9][ \t]*[0-9])(?=\s|\(|$)/);
  let gsDate='';if(d){let v=d[1].replace(/[ \t]/g,'');gsDate=iso('20'+v.slice(0,2),v.slice(2,4),v.slice(4));if(!gsDate)notes.push('Scadenza GS1 non valida');}
  let ex=t.match(/\b(?:EXP(?:IRY)?|SCADENZA)[ \t:=|\]]+(20\d{2})[-/.](\d{2})[-/.](\d{2})(?=\s|$)/i);
  let expDate=ex?iso(ex[1],ex[2],ex[3]):'';
  if(gsDate&&expDate&&gsDate!==expDate)notes.push('Scadenze discordanti: verifica sulla confezione');
  else result.expiry=gsDate||expDate||dateStr(native.expiry);
  let gsLot=t.match(/\(\s*1\s*0\s*\)[ \t]*([A-Z0-9][A-Z0-9./-]{1,19})(?=\s|\(|$)/i);
  let printed=t.match(/\bLOT[ \t:=|\]]+([A-Z0-9][A-Z0-9./-]{1,39})(?=\s|$|\()/i);
  if(gsLot&&printed&&gsLot[1].toUpperCase()!==printed[1].toUpperCase())notes.push('Lotti discordanti: verifica sulla confezione');
  else result.lot=gsLot?.[1]||printed?.[1]||(validRef(native.lot)?native.lot:'');
  let nr=t.match(/(?:^|\n)[ \t]*(REF|AEF|R[E?]F)[ \t:=|\]]+([A-Z0-9][A-Z0-9./-]{1,39})(?=\s|$)/i);
  if(nr){result.ref=refKey(nr[2]);if(nr[1].toUpperCase()!=='REF')notes.push('REF letto da simbolo OCR: verifica sulla confezione');}
  else if(validRef(native.ref))result.ref=refKey(native.ref);
  if(!result.ref&&result.gtin){let candidates=[...new Set(entries.filter(x=>x.gtin===result.gtin).map(x=>refKey(x.ref)).filter(validRef))];if(candidates.length===1)result.ref=candidates[0];}
  if(!result.ref){
   let tokens=new Set(t.toUpperCase().match(/[A-Z0-9][A-Z0-9./-]{3,39}/g)||[]);
   let candidates=[...new Set(entries.map(x=>refKey(x.ref)).filter(r=>r.length>=4&&/[A-Z]/.test(r)&&/\d/.test(r)&&tokens.has(r)&&r!==refKey(result.lot)))];
   if(candidates.length===1){result.ref=candidates[0];notes.push('REF riconosciuto dal catalogo: verifica sulla confezione');}
   else if(candidates.length>1)notes.push('Più REF possibili: verifica manualmente');
  }
  let explicit=String(native.name||'').trim();
  let names=namesFor(result.ref,result.gtin,area,entries);
  if(names.length===1){result.name=names[0];if(explicit&&explicit.toUpperCase()!==result.name.toUpperCase())notes.push('Nome da catalogo: confronta con etichetta');}
  else if(names.length>1){result.name=explicit;notes.push('REF con più descrizioni: verifica il prodotto');}
  else result.name=explicit;
  if(result.name&&!explicit&&names.length===1)notes.push('Prodotto da catalogo locale');
  return result;
 }
 return {parse,refKey,areaKey};
});