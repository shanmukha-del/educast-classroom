const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src');

const dirs = [
  'components/admin',
  'components/lecturer',
  'components/classroom',
  'components/shared',
  'context',
  'hooks',
  'pages',
  'services',
  'firebase'
];

dirs.forEach(d => {
  fs.mkdirSync(path.join(srcDir, d), { recursive: true });
});

console.log("Directories created.");
