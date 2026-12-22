"use strict";

const {connection, list} = require("./lib/connection-service");

module.exports = function(RED) {
    RED.plugins.registerPlugin("database-view", {type: "database-view"});
    const root = "/database-view";
    const read = RED.auth.needsPermission("flows.read");
    const write = RED.auth.needsPermission("flows.write");
    const handler = fn => (req, res) => Promise.resolve().then(() => fn(req)).then(result => res.json(result)).catch(error => res.status(400).json({error: error.message}));
    const database = req => connection(RED, req.params.id);
    function validateSql(body) {
        const sql = body && body.sql;
        if (typeof sql !== "string" || !sql.trim() || sql.length > 100000) throw new Error("Enter one SQL statement (maximum 100000 characters).");
        const params = body.params === undefined ? [] : body.params;
        if (!Array.isArray(params) && (!params || typeof params !== "object")) throw new Error("Parameters must be an array or object.");
        return {sql, params};
    }
    RED.httpAdmin.get(root + "/connections", read, handler(() => list(RED)));
    RED.httpAdmin.get(root + "/:id/schema", read, handler(req => database(req).schema()));
    RED.httpAdmin.get(root + "/:id/rows", read, handler(async req => {
        const db = database(req);
        const name = String(req.query.table || "");
        if (!await db.tableExists(name)) throw new Error("Table or view not found.");
        const offset = Math.min(Math.max(parseInt(req.query.offset, 10) || 0, 0), 10000000);
        return {rows: await db.query("SELECT * FROM " + db.quote(name) + " LIMIT 100 OFFSET " + offset), offset};
    }));
    RED.httpAdmin.post(root + "/:id/query", write, handler(async req => {
        const input = validateSql(req.body);
        return {rows: await database(req).query(input.sql, input.params)};
    }));
};
