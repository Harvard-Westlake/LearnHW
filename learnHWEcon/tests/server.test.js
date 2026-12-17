import test from 'node:test';
import assert from 'node:assert/strict';
import {server} from '../server.js';
test('server serves app modules and rejects private files',async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=`http://127.0.0.1:${server.address().port}`;
  try{
    for(const path of ['/','/src/app.js','/src/intro.js','/src/economics.js','/src/style.css']) assert.equal((await fetch(base+path)).status,200);
    for(const path of ['/PLAN.md','/package.json','/server.js','/.git/config','/missing']) assert.equal((await fetch(base+path)).status,404);
  }finally{await new Promise(resolve=>server.close(resolve));}
});
