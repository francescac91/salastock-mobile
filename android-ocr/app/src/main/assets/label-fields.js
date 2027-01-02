/* Offline label interpretation: OCR supplies literal text; no network or remote catalog. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SalaLabel=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const normalize=s=>String(s||'').normalize('NFKC').replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g,'').replace(/[\u2010-\u2015\u2212]/g,'-');
 const refKey=s=>normalize(s).trim().toUpperCase();
 const areaKey=s=>normalize(s).toLowerCase().replace(/fili di sutura\s*\/\s*/,'fili ').replace(/materiale\s*3[°º]\s*piano/,'materiale terzo piano').trim();
 const validRef=s=>/^[A-Z0-9][A-Z0-9./-]{1,39}$/i.test(s||'');
 const codeCandidate=s=>validRef(s)&&!/^(?:REF|LOT|EXP|EXPIRY|SCADENZA|MFG|DATE|UDI|GTIN|SN|SERIAL|STERILE|BATCH|MFD|MANUFACTURED|PROD|PRODOTTO|DESCRIPTION|TEST)$/i.test(s)&&!/^20\d{2}[-/.]\d{2}[-/.]\d{2}$/.test(s);
 function iso(y,m,d){y=+y;m=+m;d=+d;if(y<2000||y>2099||m<1||m>12||d<1||d>31)return '';let t=new Date(Date.UTC(y,m-1,d));return t.getUTCFullYear()===y&&t.getUTCMonth()===m-1&&t.getUTCDate()===d?[y,String(m).padStart(2,'0'),String(d).padStart(2,'0')].join('-'):'';}
 function dateStr(s){s=String(s||'').trim();let m=s.match(/^(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})$/);if(m)return iso(m[1],m[2],m[3]);m=s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](20\d{2})$/);return m?iso(m[3],m[2],m[1]):'';}
 function namesFor(ref,gtin,area,entries){let matched=entries.filter(x=>(ref&&refKey(x.ref)===refKey(ref))||(!ref&&gtin&&x.gtin===gtin));let same=matched.filter(x=>areaKey(x.area)===areaKey(area));if(same.length)matched=same;let prior=matched.filter(x=>x.existing);if(prior.length)matched=prior;return [...new Set(matched.map(x=>String(x.name||'').trim()).filter(Boolean))];}
 function parse(raw,native={},entries=[],area=''){
  let t=normalize(raw),notes=[],result={name:'',ref:'',lot:'',expiry:'',gtin:'',notes};
  let gt=t.match(/\(\s*0\s*1\s*\)[ \t]*([0-9]{14})(?=\s|\(|$)/);if(gt)result.gtin=gt[1];
  let d=t.match(/\(\s*1\s*7\s*\)\s*([0-9][ \t]*[0-9][ \t]*[0-9][ \t]*[0-9][ \t]*[0-9][ \t]*[0-9])(?=\s|\(|$)/);
  let gsDate='';if(d){let v=d[1].replace(/[ \t]/g,'');gsDate=iso('20'+v.slice(0,2),v.slice(2,4),v.slice(4));if(!gsDate)notes.push('Scadenza GS1 non valida');}
  let expMatches=[...t.matchAll(/\b(?:EXP(?:IRY|IRATION)?(?:[ \t]+DATE)?|SCADENZA|USE[ \t]+BY|VALID[ \t]+UNTIL|DA[ \t]+USARE[ \t]+ENTRO)[ \t:=|\]]*(?:\r?\n[ \t]*)?((?:20\d{2}[-/.]\d{1,2}[-/.]\d{1,2})|(?:\d{1,2}[-/.]\d{1,2}[-/.]20\d{2}))(?=\s|$|\()/gi)].map(x=>dateStr(x[1])).filter(Boolean);
  let expDates=[...new Set(expMatches)];
  let gsLotMatches=[...t.matchAll(/\(\s*1\s*0\s*\)\s*([A-Z0-9][A-Z0-9./-]{0,19})(?=\s|\(|$)/gi)].map(x=>x[1]).filter(codeCandidate);
  let printedLots=[...t.matchAll(/\b(?:LOT(?:TO)?|BATCH)(?:[ \t]+(?:NO\.?|NUMBER|N[°º]))?[ \t:=|\]#]*(?:\r?\n[ \t]*|[ \t:=|\]#]+)([A-Z0-9][A-Z0-9./-]{1,39})(?=\s|$|\()/gi)].map(x=>x[1]).filter(x=>codeCandidate(x)&&!dateStr(x));
  let values=[...gsLotMatches,...printedLots];
  let lots=[...new Set(values.map(refKey))];
  if(lots.length>1)notes.push('Lotti discordanti: verifica sulla confezione');
  else result.lot=values[0]||'';
  if(expDates.length>1||gsDate&&expDates.length===1&&gsDate!==expDates[0])notes.push('Scadenze discordanti: verifica sulla confezione');
  else result.expiry=gsDate||expDates[0]||'';
  if(!result.expiry&&!notes.some(n=>n.includes('Scadenze discordanti'))){
   // ML Kit often omits the expiry hourglass icon. Only a single unambiguous date
   // on a label with a recognized lot may be suggested: never pick one of two
   // unlabeled dates, or use a date explicitly identified as manufacture.
   let hits=[...t.matchAll(/\b(20\d{2}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]20\d{2})\b/g)].map(x=>({date:dateStr(x[1]),index:x.index})).filter(x=>x.date);
   const productionLabel=/(?:\b(?:MFG|MFD|MFR|DOM|MANUFACT(?:URE|URED|URING)(?:[ \t]+DATE)?|PRODUCTION(?:[ \t]+DATE)?|PACK(?:ED|AGING)(?:[ \t]+DATE)?|FABRICATION|DATE[ \t]+OF[ \t]+MANUFACTURE|DATA[ \t]+(?:DI[ \t]+)?(?:PRODUZIONE|FABBRICAZIONE|CONFEZIONAMENTO)|PROD\.?)\b|\(\s*1\s*[13]\s*\))[ \t:=|\]]*$/i;
   let candidates=hits.filter(x=>!productionLabel.test(t.slice(0,x.index).replace(/[ \t]*\r?\n[ \t]*$/,' ').trimEnd()));
   let dates=[...new Set(candidates.map(x=>x.date))];
   let allDates=[...new Set(hits.map(x=>x.date))];
   let gsManufacture=[...t.matchAll(/\(\s*1\s*[13]\s*\)\s*(\d{6})(?=\s|\(|$)/g)].map(x=>iso('20'+x[1].slice(0,2),x[1].slice(2,4),x[1].slice(4))).filter(Boolean);
   dates=dates.filter(x=>!gsManufacture.includes(x));
   if(dates.length===1&&result.lot){result.expiry=dates[0];notes.push('Scadenza proposta dalla data stampata senza simbolo: controlla l’etichetta');}
   else if(allDates.length)notes.push('Date stampate da verificare: '+allDates.map(x=>x.split('-').reverse().join('/')).join(', '));
  }
  let refMatches=[...t.matchAll(/(?:^|[\s\[])((?:R[ \t]*[E?][ \t]*F)|AEF|RÉF)[ \t:=|\]]+([A-Z0-9][A-Z0-9./-]{1,39})(?=\s|$|\()/gi)].filter(x=>codeCandidate(x[2]));
  if(!refMatches.length){let next=t.match(/(?:^|\n)[ \t]*\[?[ \t]*(REF|AEF)[ \t]*\]?[ \t]*[:=|]?[ \t]*\r?\n[ \t]*([A-Z0-9][A-Z0-9./-]{1,39})[ \t]*(?=\r?\n|$)/i);if(next&&codeCandidate(next[2]))refMatches.push(next);}
  let refs=[...new Set(refMatches.map(x=>refKey(x[2])))];
  if(refs.length===1){result.ref=refs[0];if(refMatches.some(x=>x[1].toUpperCase()!=='REF'))notes.push('REF letto da simbolo OCR: verifica sulla confezione');}
  else if(refs.length>1)notes.push('REF discordanti: verifica sulla confezione');
  else if(codeCandidate(native.ref))result.ref=refKey(native.ref);
  if(!result.ref&&result.gtin&&!notes.some(n=>n.includes('REF discordanti'))){let candidates=[...new Set(entries.filter(x=>x.gtin===result.gtin).map(x=>refKey(x.ref)).filter(validRef))];if(candidates.length===1)result.ref=candidates[0];}
  if(!result.ref&&!notes.some(n=>n.includes('REF discordanti'))){
   let tokens=new Set(t.toUpperCase().match(/[A-Z0-9][A-Z0-9./-]{3,39}/g)||[]);
   let candidates=[...new Set(entries.map(x=>refKey(x.ref)).filter(r=>r.length>=4&&/[A-Z]/.test(r)&&/\d/.test(r)&&tokens.has(r)&&r!==refKey(result.lot)))];
   if(candidates.length===1){result.ref=candidates[0];notes.push('REF riconosciuto dallo storico: verifica sulla confezione');}
   else if(candidates.length>1)notes.push('Più REF possibili: verifica manualmente');
  }
  let explicit=String(native.name||'').trim();
  let names=namesFor(result.ref,result.gtin,area,entries);
  if(names.length===1){result.name=names[0];if(explicit&&explicit.toUpperCase()!==result.name.toUpperCase())notes.push('Nome dallo storico: confronta con etichetta');}
  else if(names.length>1){result.name=explicit;notes.push('REF con più descrizioni: verifica il prodotto');}
  else result.name=explicit;
  if(result.name&&!explicit&&names.length===1)notes.push('Prodotto già registrato');
  return result;
 }
 return {parse,refKey,areaKey};
});
