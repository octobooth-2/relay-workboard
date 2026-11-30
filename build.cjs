'use strict';
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const page = read('page.html')
  .replace('/* RELAY_STYLES */', () => read('styles.css'))
  .replace('/* RELAY_MODEL */', () => read('model.js'))
  .replace('/* RELAY_APP */', () => read('app.js'));
fs.writeFileSync(path.join(__dirname, 'index.html'), page);
