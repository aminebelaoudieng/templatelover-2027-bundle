// CloudLinux/Passenger startup entry; Node 24 supports the ESM backend.
require('./hotmart-config.cjs').loadHotmartConfig();
import('./server.js').then(({start})=>start()).catch(error=>{console.error('TemplateLover startup failed:',error.message);process.exitCode=1;});
