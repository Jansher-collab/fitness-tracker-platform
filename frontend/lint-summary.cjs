const r = require('./eslint-report.json');
const out = [];
r.filter((f) => f.messages.length).forEach((f) => {
  out.push('\n### ' + f.filePath.replace(process.cwd() + '\\src\\', ''));
  f.messages.forEach((m) => {
    out.push(m.line + ':' + m.column + ' [' + m.ruleId + '] ' + m.message.replace(/\s+/g, ' '));
  });
});
require('fs').writeFileSync('eslint-summary.txt', out.join('\n'));
console.log('done ' + out.length);
