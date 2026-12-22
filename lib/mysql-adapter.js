"use strict";

const {namedParameters} = require("./query");

function quote(value) {
    return "`" + String(value).replace(/`/g, "``") + "`";
}

function create(config, node) {
    if (!config || config.type !== "MySQLdatabase") throw new Error("MySQL configuration not found. Deploy the flow first.");
    if (!node) throw new Error("MySQL configuration is not available.");
    if (!node.pool && typeof node.connect === "function") node.connect();
    if (!node.pool || typeof node.pool.getConnection !== "function") throw new Error("MySQL connection pool is not available. Deploy the flow first.");
    const query = (sql, params = []) => new Promise((resolve, reject) => {
        node.pool.getConnection((error, connection) => {
            if (error) return reject(error);
            const bound = namedParameters(sql, params);
            // Some MariaDB-compatible pool implementations do not bind values
            // when query(sql, values, callback) is used. Format through the
            // active connection so placeholders never reach the server.
            const formattedSql = typeof connection.format === "function"
                ? connection.format(bound.sql, bound.values)
                : typeof connection.escape === "function"
                    ? bound.values.reduce((queryText, value) => queryText.replace("?", connection.escape(value)), bound.sql)
                    : null;
            const callback = (queryError, rows) => {
                connection.release();
                if (queryError) reject(queryError); else resolve(Array.isArray(rows) ? rows : []);
            };
            if (formattedSql === null) {
                connection.query(bound.sql, bound.values, callback);
            } else {
                connection.query(formattedSql, callback);
            }
        });
    });
    return {
        kind: "mysql",
        name: node.dbname || config.db || config.id,
        quote,
        query,
        schema: async () => {
            const objects = await query("SELECT TABLE_NAME AS name, LOWER(TABLE_TYPE) AS type, TABLE_NAME AS tbl_name FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_TYPE, TABLE_NAME");
            for (const object of objects) {
                object.type = object.type === "base table" ? "table" : object.type;
                if (object.type !== "table" && object.type !== "view") continue;
                object.columns = await query("SELECT COLUMN_NAME AS name, COLUMN_TYPE AS type, (CASE WHEN IS_NULLABLE = 'NO' THEN 1 ELSE 0 END) AS notnull, COLUMN_DEFAULT AS dflt_value, (CASE WHEN COLUMN_KEY = 'PRI' THEN ORDINAL_POSITION ELSE 0 END) AS pk FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? ORDER BY ORDINAL_POSITION", [object.name]);
                object.foreignKeys = await query("SELECT COLUMN_NAME AS `from`, REFERENCED_TABLE_NAME AS `table`, REFERENCED_COLUMN_NAME AS `to`, 'NO ACTION' AS on_update, 'NO ACTION' AS on_delete FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND REFERENCED_TABLE_NAME IS NOT NULL ORDER BY ORDINAL_POSITION", [object.name]);
                object.indexes = await query("SELECT INDEX_NAME AS name, MAX(CASE WHEN NON_UNIQUE = 0 THEN 1 ELSE 0 END) AS `unique`, 'mysql' AS origin FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? GROUP BY INDEX_NAME ORDER BY INDEX_NAME", [object.name]);
                const definition = await query("SHOW CREATE " + (object.type === "view" ? "VIEW" : "TABLE") + " " + quote(object.name));
                object.sql = definition[0] && (definition[0]["Create Table"] || definition[0]["Create View"] || null);
            }
            return {objects};
        },
        tableExists: async name => (await query("SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND TABLE_TYPE IN ('BASE TABLE','VIEW')", [name])).length > 0
    };
}

module.exports = {create};
