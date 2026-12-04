// node q.mjs '<js expr>'  -> evaluate in Devin Desktop workbench
import { connect } from './drv.mjs';
const c = await connect(); console.log(await c.ev(process.argv[2])); c.ws.close();
