const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('database-view.html', 'utf8');
const start = html.indexOf('<script type="text/javascript">');
const end = html.indexOf('</script>', start);
if (start < 0 || end < 0) throw new Error('Editor script not found');
new vm.Script(html.slice(start + '<script type="text/javascript">'.length, end));
console.log('Editor script syntax OK');
