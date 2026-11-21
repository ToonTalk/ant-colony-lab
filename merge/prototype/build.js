// Builds one self-contained page. `node build.js` writes dist/index.html (three.js from cdnjs)
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const page = read('page.html'), model = read('model.js'), view = read('view.js');
const fill = three => page.replace('<!--THREE-->', () => three).replace('/*MODEL*/', () => model).replace('/*VIEW*/', () => view);
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist/index.html'), fill('<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'));

console.log('built', fs.statSync(path.join(__dirname, 'dist/index.html')).size, 'bytes');
