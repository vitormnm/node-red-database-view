"use strict";

const {allSqlite} = require("./query");

function quote(value) {
    return '"' + String(value).replace(/"/g, '""') + '"';
}

function create(config, node) {
    if (!config || config.type !== "sqlitedb") throw new Error("SQLite configuration not found. Deploy the flow first.");
    if (!node || typeof node.doConnect !== "function") throw new Error("SQLite configuration is not available.");
    node.doConnect();
    if (!node.db) throw new Error("SQLite connection is not available.");
    return {
        kind: "sqlite",
        name: config.db || config.id,
        quote,
        query: (sql, params) => allSqlite(node.db, sql, params),
        schema: async () => {
            const objects = await allSqlite(node.db, "SELECT type, name, tbl_name, sql FROM sqlite_schema WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name");
            for (const object of objects) {
                if (object.type === "table" || object.type === "view") {
                    object.columns = await allSqlite(node.db, "PRAGMA table_info(" + quote(object.name) + ")");
                    object.foreignKeys = await allSqlite(node.db, "PRAGMA foreign_key_list(" + quote(object.name) + ")");
                    object.indexes = await allSqlite(node.db, "PRAGMA index_list(" + quote(object.name) + ")");
                }
            }
            return {objects};
        },
        tableExists: async name => (await allSqlite(node.db, "SELECT name FROM sqlite_schema WHERE name = ? AND type IN ('table','view')", [name])).length > 0
    };
}

module.exports = {create};
