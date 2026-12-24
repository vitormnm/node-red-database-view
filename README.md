# Node-RED Database Explorer

An editor plugin for exploring and managing connections provided by `node-red-node-sqlite` and `node-red-node-mysql`.

![Database sidebar showing example store products](docs/database-sidebar.jpg)



## Features

- Use an existing SQLite configuration and its connection, including `:memory:` databases.
- Use an existing `node-red-node-mysql` pool through its `MySQLdatabase` configuration node.
- Inspect tables, views, columns, primary keys, declared foreign keys, indexes, triggers, and SQL definitions.
- Browse table and view rows in pages of 100.
- Create tables with a form, including types, simple or composite primary keys, constraints, and references to existing tables. Review the generated SQL before execution.
- Right-click a table to query it, inspect its definition, insert a record, rename or drop the table, and add, rename, or drop a column. Right-click a record to edit or delete it; record actions are also available in the data grid.
- Filter the schema by name and filter the currently loaded page of rows. Expanding a table shows its data, columns, relationships, and indexes in the Database sidebar.
- Execute one SQL statement at a time with optional JSON parameters (`[1, "text"]` or an object of named parameters). The SQL editor supports the SQL dialect of the selected database. Changes take effect immediately and do not require deployment.

### Database sidebar

Select a deployed configuration and expand a table or view in **Schema** to load up to 100 rows and inspect its metadata. The row filter applies only to that loaded page. Right-click the schema heading, a table, or a row for context actions. Editing and deleting a row requires a non-NULL scalar primary key; composite primary keys are supported. The record form supports text, numbers, NULL, and omitted values; binary values can be left unchanged but are not editable through the form. Use the SQL editor for advanced operations and the **Refresh** button after external schema changes.

## Security and limitations

Inspection requires `flows.read`; executing any SQL requires `flows.write`. Configure Node-RED `adminAuth` to control access. The configured SQLite mode remains in effect; `RO` connections reject writes. MySQL uses the pool and credentials already configured by `node-red-node-mysql`; this plugin does not create or close a separate pool. Arbitrary SQL has the privileges of the selected connection. Restrict access to trusted users and back up data before making changes.

The connection is shared with flows: commands such as `BEGIN`, `PRAGMA`, `ATTACH`, or schema changes can affect nodes using it. Foreign-key enforcement depends on the selected database connection. The plugin displays declared references but does not change this setting. Execute multiple statements individually. This version does not provide an ER diagram, import/export, or other database types. The form creates single-column references; use SQL for composite relationships and advanced options. SQLite and MySQL impose different restrictions on schema changes; database errors are displayed in the sidebar.

SQL query results are loaded in full: use `LIMIT` for large result sets. SQLite can create a file when opening an `RWC` configuration, following the SQLite node's behavior. Files and databases are accessible on the server running Node-RED.


