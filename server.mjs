import {app} from './api.mjs';
import {privateStore} from './watches.mjs';
const server=app({db:privateStore(process.env.MONK_KV_HOST),secret:process.env.MONK_REFRESH_SECRET});
server.listen(Number(process.env.PORT)||10000,'0.0.0.0');
process.once('SIGTERM',()=>{server.close();setTimeout(()=>server.closeAllConnections(),12000).unref()});
