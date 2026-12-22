"use strict";

const sqlite = require("./sqlite-adapter");
const mysql = require("./mysql-adapter");
const adapters = new Map([["sqlitedb", sqlite], ["MySQLdatabase", mysql]]);

function configs(RED) {
    const result = [];
    RED.nodes.eachNode(config => { if (adapters.has(config.type)) result.push(config); });
    return result;
}

function connection(RED, id) {
    const config = configs(RED).find(item => item.id === id);
    if (!config) throw new Error("Database configuration not found. Deploy the flow first.");
    return adapters.get(config.type).create(config, RED.nodes.getNode(id));
}

function list(RED) {
    return configs(RED).map(config => {
        const node = RED.nodes.getNode(config.id);
        const name = config.type === "MySQLdatabase" ? (node && node.dbname) || config.db || config.id : config.db || config.id;
        return {id: config.id, name, type: config.type, kind: config.type === "sqlitedb" ? "sqlite" : "mysql", mode: config.mode || "RWC"};
    });
}

module.exports = {connection, list};
