"use strict";

module.exports = function(RED) {
    RED.plugins.registerPlugin("database-view", { type: "database-view" });
    const root = "/database-view";
    const read = RED.auth.needsPermission("flows.read");
    const write = RED.auth.needsPermission("flows.write");
    const quote = value => '"' + String(value).replace(/"/g, '""') + '"';
    function connection(id) {
        let config;
        RED.nodes.eachNode(n => { if (n.id === id && n.type === "sqlitedb") config = n; });
        if (!config) throw new Error("SQLite configuration not found. Deploy the flow first.");
        const node = RED.nodes.getNode(id);
        if (!node || typeof node.doConnect !== "function") throw new Error("SQLite configuration is not available.");
        node.doConnect();
        if (!node.db) throw new Error("SQLite connection is not available.");
        return node;
    }
    function all(db, sql, params = []) {
        return new Promise((resolve, reject) => db.all(sql, params, (err, rows) => err ? reject(err) : resolve(rows)));
    }
    function handler(fn) {
        return (req, res) => Promise.resolve().then(() => fn(req)).then(result => res.json(result)).catch(err => res.status(400).json({error: err.message}));
    }
    RED.httpAdmin.get(root + "/connections", read, handler(() => {
        const result = [];
        RED.nodes.eachNode(n => { if (n.type === "sqlitedb") result.push({id:n.id, name:n.db || n.id, mode:n.mode || "RWC"}); });
        return result;
    }));
    RED.httpAdmin.get(root + "/:id/schema", read, handler(async req => {
        const db = connection(req.params.id).db;
        const objects = await all(db, "SELECT type, name, tbl_name, sql FROM sqlite_schema WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name");
        for (const object of objects) {
            if (object.type === "table" || object.type === "view") {
                object.columns = await all(db, "PRAGMA table_info(" + quote(object.name) + ")");
                object.foreignKeys = await all(db, "PRAGMA foreign_key_list(" + quote(object.name) + ")");
                object.indexes = await all(db, "PRAGMA index_list(" + quote(object.name) + ")");
            }
        }
        return {objects};
    }));
    RED.httpAdmin.get(root + "/:id/rows", read, handler(async req => {
        const db = connection(req.params.id).db;
        const name = String(req.query.table || "");
        const found = await all(db, "SELECT name FROM sqlite_schema WHERE name = ? AND type IN ('table','view')", [name]);
        if (!found.length) throw new Error("Table or view not found.");
        const offset = Math.min(Math.max(parseInt(req.query.offset, 10) || 0, 0), 10000000);
        return {rows:await all(db, "SELECT * FROM " + quote(name) + " LIMIT 100 OFFSET " + offset), offset};
    }));
    RED.httpAdmin.post(root + "/:id/query", write, handler(async req => {
        const sql = req.body && req.body.sql;
        if (typeof sql !== "string" || !sql.trim() || sql.length > 100000) throw new Error("Enter one SQL statement (maximum 100000 characters).");
        const params = req.body.params === undefined ? [] : req.body.params;
        if (!Array.isArray(params) && (typeof params !== "object" || params === null)) throw new Error("Parameters must be an array or object.");
        const rows = await all(connection(req.params.id).db, sql, params);
        return {rows};
    }));
};
