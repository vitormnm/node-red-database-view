"use strict";
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {DatabaseSync} = require('node:sqlite');
const register = require('../database-view');

test('explores and modifies the existing SQLite connection with permission-protected routes', async () => {
    const db = new DatabaseSync(':memory:');
    db.exec('PRAGMA foreign_keys=ON; CREATE TABLE parent(id INTEGER PRIMARY KEY); CREATE TABLE child(id INTEGER PRIMARY KEY, parent_id INTEGER REFERENCES parent(id)); INSERT INTO parent VALUES(1);');
    const sqlite = {all(sql, params, cb) { try { const statement = db.prepare(sql); const rows = statement.columns().length ? statement.all(...params) : (statement.run(...params), []); cb(null, rows); } catch(e) { cb(e); } }};
    const routes = {};
    const config = {id:'db1',type:'sqlitedb',db:':memory:',mode:'RW'};
    const node = {db:sqlite,doConnect(){}};
    const RED = {plugins:{registerPlugin(){}},auth:{needsPermission: p => p},nodes:{eachNode:cb => cb(config),getNode:id => id === 'db1' ? node : null},httpAdmin:{get:(p,auth,fn) => routes['GET '+p]={auth,fn},post:(p,auth,fn) => routes['POST '+p]={auth,fn}}};
    register(RED);
    async function call(route, req={}) { let status=200; let result; await routes[route].fn({params:{id:'db1'},query:{},...req},{status(n){status=n;return this;},json(x){result=x;}}); return {status,result}; }
    assert.equal(routes['GET /database-view/:id/schema'].auth, 'flows.read');
    assert.equal(routes['POST /database-view/:id/query'].auth, 'flows.write');
    let out = await call('GET /database-view/connections');
    assert.equal(out.result[0].name, ':memory:');
    out = await call('GET /database-view/:id/schema');
    assert.equal(out.result.objects.find(x=>x.name==='child').foreignKeys[0].table, 'parent');
    out = await call('POST /database-view/:id/query',{body:{sql:'INSERT INTO child VALUES (?, ?)',params:[2,1]}});
    assert.equal(out.status,200);
    out = await call('GET /database-view/:id/rows',{query:{table:'child'}});
    assert.equal(out.result.rows[0].parent_id, 1);
    out = await call('GET /database-view/:id/rows',{query:{table:'child"; DROP TABLE parent;--'}});
    assert.equal(out.status,400);
    out = await call('POST /database-view/:id/query',{body:{sql:'INSERT INTO child VALUES (3, 999)'}});
    assert.equal(out.status,400);
    out = await call('GET /database-view/:id/schema',{params:{id:'missing'}});
    assert.equal(out.status,400);
    db.close();
});
