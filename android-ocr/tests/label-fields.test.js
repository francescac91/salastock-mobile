const assert=require('node:assert/strict');
const L=require('../app/src/main/assets/label-fields.js');
const cat=[{ref:'ABC-R35',name:'Materiale di esempio',area:'Chirurgia'}];
let raw='PRODUTTORE TEST\n2025-09-11\n(01)20700000000001\n(17)280831(10)X77D08\nLOT X77D08\n2028-08-31\nAEF ABC-R35 24';
let p=L.parse(raw,{},cat,'Chirurgia');assert.equal(p.name,'Materiale di esempio');assert.equal(p.ref,'ABC-R35');assert.equal(p.lot,'X77D08');assert.equal(p.expiry,'2028-08-31');assert.equal(p.gtin,'20700000000001');
let q=L.parse('2025-09-11\n2028-08-31\nLOT\nEXP: 2028-08-31\nREF ABC-R35',{},cat,'Chirurgia');assert.equal(q.lot,'');assert.equal(q.expiry,'2028-08-31');
assert.equal(L.parse('2025-09-11\n2028-08-31').expiry,'');assert.equal(L.parse('(17)280831\nEXP: 2028-09-01').expiry,'');
assert.equal(L.parse('(10)LOT-A\nLOT LOT-B').lot,'');
assert.equal(L.parse('REF ABC-R35',{},[{ref:'ABC-R35',name:'One',area:'Chirurgia'},{ref:'ABC-R35',name:'Two',area:'Chirurgia'}],'Chirurgia').name,'');
assert.equal(L.parse('(17)280230').expiry,'');
console.log('Offline interpretation and catalog lookup regression tests passed');

let fresh=L.parse(raw,{},[],'Chirurgia');assert.equal(fresh.name,'');assert.equal(fresh.ref,'ABC-R35');assert.equal(fresh.lot,'X77D08');assert.equal(fresh.expiry,'2028-08-31');
assert.equal(L.parse('REF: XYZ-42\nLOT L333\nEXP 31/08/2028').expiry,'2028-08-31');
assert.equal(L.parse('[REF] XYZ-42\nLOT L333\nEXPIRY DATE\n2028-08-31').ref,'XYZ-42');
assert.equal(L.parse('Product\nREF\nXYZ-42\nLOT 12345\nSCADENZA: 2028-08-31').ref,'XYZ-42');
assert.equal(L.parse('REF\nLOT\nEXP 2028-08-31').ref,'');
assert.equal(L.parse('REF A123\nREF B456').ref,'');
console.log('Empty archive OCR and date formats passed');
