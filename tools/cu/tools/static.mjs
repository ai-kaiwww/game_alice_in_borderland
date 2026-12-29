import http from 'http';import fs from 'fs';import path from 'path';
const S=process.argv[2],P=process.argv[3];const mt={'.js':'text/javascript','.html':'text/html','.glb':'model/gltf-binary'};
http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);let f=u.startsWith('/nm/')?path.join(P,'node_modules',u.slice(4)):path.join(S,u);
 fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});r.end(d)})}).listen(5199,'127.0.0.1');
