const tar = require('tar');
const fs = require('fs');

if (!fs.existsSync('extracted')) {
  fs.mkdirSync('extracted');
}

tar.x({
  file: 'workspace-0d64defa-9d8f-4e42-9cc2-ebb8b4d650a6.tar',
  cwd: 'extracted'
}).then(() => {
  console.log('Extraction complete');
}).catch(err => {
  console.error('Extraction failed', err);
});
