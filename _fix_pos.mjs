import fs from 'fs';
const p = 'src/app/page.tsx';
let s = fs.readFileSync(p, 'utf8');

// Replace the POS block: we know from earlier the Inventory comment starts at line near "/* Inventory */" text in our search? Or use markers.
// Easier: find "          {/* Inventory */}" and go back to "          {active === \"pos\" && (" 
const invMarker = '          {/* Inventory */}';
const invIdx = s.indexOf(invMarker);
if (invIdx < 0) { console.log('no inv'); process.exit(1); }
const posStart = s.lastIndexOf('          {active === "pos" && (', invIdx);
if (posStart < 0) { console.log('no pos'); process.exit(1); }
console.log('posStart', posStart, 'invIdx', invIdx);
