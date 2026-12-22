"use strict";

function allSqlite(db, sql, params = []) {
    return new Promise((resolve, reject) => {
        db.all(sql, params, (error, rows) => error ? reject(error) : resolve(rows));
    });
}

function namedParameters(sql, params) {
    if (Array.isArray(params)) return {sql, values: params};
    if (!params || typeof params !== "object") throw new Error("Parameters must be an array or object.");
    const values = [];
    const converted = sql.replace(/:(\w+)/g, (match, name) => {
        if (!Object.prototype.hasOwnProperty.call(params, name)) return match;
        values.push(params[name]);
        return "?";
    });
    return {sql: converted, values};
}

module.exports = {allSqlite, namedParameters};
