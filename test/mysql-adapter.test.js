"use strict";

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {create} = require("../lib/mysql-adapter");

test("uses the node-red-node-mysql pool and converts named parameters", async () => {
    let received;
    let released = false;
    const pool = {getConnection(callback) {
        callback(null, {
            format(sql, params) {
                return sql.replace("?", String(params[0]));
            },
            query(sql, done) {
                received = {sql};
                done(null, [{id: 1}]);
            },
            release() { released = true; }
        });
    }};
    const database = create({id: "mysql1", type: "MySQLdatabase", db: "store"}, {pool, dbname: "store"});
    assert.deepEqual(await database.query("SELECT * FROM users WHERE id = :userId", {userId: 7}), [{id: 1}]);
    assert.deepEqual(received, {sql: "SELECT * FROM users WHERE id = 7"});
    assert.equal(released, true);
    assert.equal(database.quote("user`name"), "`user``name`");
});
