const fs = require('node:fs')
const assert = require('node:assert/strict')
const cp = require('node:child_process')
const manifest = require('../docs/reader.json')
const {contract} = manifest
process.chdir(require('node:path').resolve(__dirname,'..'))
const read = path => fs.readFileSync(path,'utf8')
const css = read('dist/style.css')
for(const [name,radius] of Object.entries(contract.radii))
  assert.ok(css.includes('--radius-'+name+':'+radius+'px'), 'Radius drift: '+name)
for(const ms of contract.motionMs) assert.ok(css.includes('--t'+ms+':'+ms+'ms'))
for(const px of contract.hitPx) assert.ok(css.includes('--hit:'+px+'px'))
for(const {files,symbols} of Object.values(manifest.areas)){
  const source=files.map(read).join('\n')
  for(const symbol of symbols) assert.ok(source.includes(symbol),'Stale context entry: '+symbol)
}
for(const match of css.matchAll(/url\(([^)]+)\)/g)){
  const file=match[1].trim().replace(/^(['"])(.*)\1$/,'$2')
  assert.match(file,/^[\w.-]+\.(woff2|svg)$/i)
  const asset=fs.readFileSync('dist/'+file)
  if(/\.svg$/i.test(file)) assert.match(asset.toString(),/^\s*<svg\b[^>]*>[\s\S]*<\/svg>\s*$/,file)
  else assert.equal(asset.toString('ascii',0,4),'wOF2',file)
}
for(const filename of fs.readdirSync('dist').filter(n=>n.endsWith('.js')))
  cp.execFileSync(process.execPath,['--check','dist/'+filename])
const files=cp.execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0')
for(const path of files){
  assert.ok(!/(^|\/)(articles\.json(?:\.tmp)?|\.env[^/]*|(?:entries|notes|memos|private|\.openai)\/.*)$/.test(path),'Private path tracked: '+path)
}
console.log('Source, context, tokens, font headers and tracked paths passed')
