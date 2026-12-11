const http=require('http');
const fs=require('fs');
const path=require('path');
const root=process.cwd();
http.createServer((req,res)=>{
  let pathname=(req.url||'/').split('?')[0];
  if(pathname==='/')pathname='/index.html';
  fs.readFile(path.join(root,pathname),(err,data)=>{
    if(err){res.statusCode=404;res.end('not found');return}
    res.setHeader('Cache-Control','no-store');
    res.end(data);
  });
}).listen(4173,'127.0.0.1');
