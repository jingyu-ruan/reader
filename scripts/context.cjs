// Return bounded, machine-readable context without reading content or running the app.
const manifest = require('../docs/reader.json')
const key = process.argv[2]
if (key && !Object.hasOwn(manifest.areas,key)) {
  console.error('Unknown area. Choose '+Object.keys(manifest.areas).join(', '))
  process.exit(2)
}
console.log(JSON.stringify({...manifest,areas:key?{[key]:manifest.areas[key]}:manifest.areas},null,2))
