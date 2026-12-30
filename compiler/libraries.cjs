// Fixed package assets. No import specifier supplied by a program reaches fs here.
const fs = require('node:fs')
const path = require('node:path')
module.exports = Object.freeze(Object.fromEntries(fs.readdirSync(path.join(__dirname,'lib')).sort()
  .filter(name=>/^[a-z]+\.tohi$/.test(name))
  .map(name=>[name.slice(0,-5),fs.readFileSync(path.join(__dirname,'lib',name),'utf8')])))
