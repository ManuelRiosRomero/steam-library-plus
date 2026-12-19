// Offline run of the plugin's self-check: bun tools/selfcheck.ts
import { selfCheck } from '../frontend/picker';
selfCheck();
console.log('selfCheck passed');
