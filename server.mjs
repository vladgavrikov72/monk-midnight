import {app} from './api.mjs';
const server=app();
server.listen(Number(process.env.PORT)||10000,'0.0.0.0');
process.once('SIGTERM',()=>{server.close();setTimeout(()=>server.closeAllConnections(),12000).unref()});
