# Node-RED Database View

An editor plugin for exploring and managing connections provided by `node-red-node-sqlite`.

## Requirements and installation

- Node.js 18 or later and Node-RED 3.1 or later.
- `node-red-node-sqlite` installed in the same Node-RED instance.
- A deployed SQLite configuration in a flow.

In the Node-RED user directory, install the local package (or a `.tgz` produced by `npm pack`):

```powershell
npm install --install-links D:\github\node-red-database-view
```

Restart Node-RED and reload the editor. Open the **Database** sidebar and select a **Node-RED SQLite configuration**. The list displays the database name configured in each deployed `sqlitedb` node, as in the SQLite node editor; the selection still identifies the configuration node internally. There is no need to select a file or create another connection. In Node-RED 5, the panel can be moved between sidebars. Use **Refresh** after deploying or changing configurations.

## Features

- Use an existing SQLite configuration and its connection, including `:memory:` databases.
- Inspect tables, views, columns, primary keys, declared foreign keys, indexes, triggers, and SQL definitions.
- Browse table and view rows in pages of 100.
- Create tables with a form, including types, simple or composite primary keys, constraints, and references to existing tables. Review the generated SQL before execution.
- Right-click a table to query it, inspect its definition, insert a record, rename or drop the table, and add, rename, or drop a column. Right-click a record to edit or delete it; record actions are also available in the data grid.
- Filter the schema by name and filter the currently loaded page of rows. Expanding a table shows its data, columns, relationships, and indexes in the Database sidebar.
- Execute one SQL statement at a time with optional JSON parameters (`[1, "text"]` or an object of named parameters). The SQL editor supports SQLite operations such as INSERT, UPDATE, DELETE, ALTER, CREATE, and DROP. Changes take effect immediately and do not require deployment.

### Database sidebar

Select a deployed configuration and expand a table or view in **Schema** to load up to 100 rows and inspect its metadata. The row filter applies only to that loaded page. Right-click the schema heading, a table, or a row for context actions. Editing and deleting a row requires a non-NULL scalar primary key; composite primary keys are supported. The record form supports text, numbers, NULL, and omitted values; binary values can be left unchanged but are not editable through the form. Use the SQL editor for advanced operations and the **Refresh** button after external schema changes.

## Security and limitations

Inspection requires `flows.read`; executing any SQL requires `flows.write`. Configure Node-RED `adminAuth` to control access. The configured SQLite mode remains in effect; `RO` connections reject writes. Arbitrary SQL has the privileges of the Node-RED process and the selected connection. Restrict access to trusted users and back up data before making changes.

The connection is shared with flows: commands such as `BEGIN`, `PRAGMA`, `ATTACH`, or schema changes can affect nodes using it. Foreign-key enforcement depends on `PRAGMA foreign_keys` on the connection. The plugin displays declared references but does not change this setting. Execute multiple statements individually. This version does not provide an ER diagram, import/export, or other database types. The form creates single-column references; use SQL for composite relationships and advanced options. SQLite imposes restrictions on dropping columns and changing existing relationships; database errors are displayed in the sidebar.

SQL query results are loaded in full: use `LIMIT` for large result sets. SQLite can create a file when opening an `RWC` configuration, following the SQLite node's behavior. Files and databases are accessible on the server running Node-RED.

## Development

`npm test` runs the route integration test using Node.js built-in SQLite (Node.js 22.5+). The library itself uses the connection supplied by the SQLite node and does not depend on that module. Run `node test/check-editor.js` to check the editor script syntax.

The example `examples/create-test-database.js` creates a demonstration database and flow beside the script (Node.js 22.5+). Copy the script into an empty test directory before running it: it creates `store.sqlite` and `flows.json` there.
