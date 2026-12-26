// The add-ons. Each is fetched on its own once the game itself is in, so one that is missing, does not parse or throws is left out and named in PLUG.dead.
// ?plain in the address leaves them all out.
import {dead} from './plug.js';
const LIST=['screen','turf','derby','score','swag','birds','about','photo','tally','season','ground','atlas','designs','side','today'];
if(!new URLSearchParams(location.search).has('plain'))for(const m of LIST)import(`./${m}.js`).catch(e=>{dead.push(m+': '+(e&&e.message||e))});
