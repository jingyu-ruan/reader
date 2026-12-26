// Optional DOM smoke checks. Always use public fixtures, even in a working copy with private data.
const { JSDOM } = require('jsdom')
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const file = name => fs.readFileSync(path.join(__dirname, '../dist', name), 'utf8')
const dom = new JSDOM(file('index.html'), {
  url: 'https://example.org/', runScripts: 'outside-only', pretendToBeVisual: true
})
const w = dom.window
Object.defineProperty(w.navigator, 'platform', {value:'Win32'})
w.CSS = {supports:()=>true}
w.ResizeObserver = class {observe(){}}
w.matchMedia = q => ({matches:q.includes('reduced'),addEventListener(){}})
w.Element.prototype.getAnimations = () => []
w.Element.prototype.scrollIntoView = w.Element.prototype.scrollTo = () => {}
w.HTMLDialogElement.prototype.show = function(){this.open=true}
w.HTMLDialogElement.prototype.close = function(){this.open=false}
w.assert = assert
w.contract = require('../docs/reader.json').contract
w.fixtures = JSON.parse(file('example.json'))
w.fixtures.push({path:'notes/demo/test.md',md:'# Demo\n\n[Demo link](https://example.org/sample)\n\n[Directory](../README.md)',featured:true})
w.fetch = async () => ({ok:true,text:async()=>JSON.stringify(w.fixtures)})
try {
  w.eval([...w.document.scripts].map(x=>file(x.getAttribute('src'))).join('\n;\n') + `
    assert.equal(JSON.stringify(hoverMs),JSON.stringify(contract.hoverMs))
    docs=fixtures.map(parse)
    const button=act=>document.querySelector('[data-act="'+act+'"]')
    assert.ok(body.classList.contains('windows-ui'))
    read(docs[0])
    q.value='水珠';q.oninput()
    list.querySelector('.result').click()
    assert.ok(matches.length)
    q.value='https://example.org/sample';q.oninput()
    list.querySelector('.no-hits button').click()
    list.querySelector('.result').click()
    assert.ok($('.matched-url mark'))
    $('.prose a[href="../README.md"]').click()
    assert.equal(tab,1)
    assert.equal(q.value,'')
    button('star').click();button('stars').click()
    assert.equal(box.querySelectorAll('[data-act="read:'+cur.i+'"]').length,1)
    dismissPanel()
    for(const mode of Object.keys(orders)){
      action('order:'+mode,button('calendar'))
      const ids=Array.from(list.querySelectorAll('.row'),b=>b.dataset.act)
      const i=ids.indexOf('read:'+cur.i)
      assert.ok(i>=0)
      assert.deepEqual(Array.from($('footer').querySelectorAll('button'),b=>b.dataset.act),[ids[i-1],ids[i+1]].filter(Boolean))
    }
    button('style').click()
    assert.equal(box.querySelectorAll('button,input').length,contract.controlStops)
    for (const [key,field] of Object.entries(contract.fields))
      assert.equal(JSON.stringify(specs[key].slice(1)),JSON.stringify(field),key)
    for (const [count,base] of contract.leadingSamples){
      assert.equal(suggestedLeading(count,0),base)
      assert.equal(suggestedLeading(count,1),+(base+contract.bookOffset).toFixed(2))
    }
    assert.equal([...box.querySelectorAll('.opts button')].map(x=>x.textContent).join(','),contract.styles.join(','))
    const slider=$('[data-range=weight]')
    for(let i=0;i<50;i++)button('font:'+i%2).click()
    assert.equal(slider,$('[data-range=weight]'))
    assert.equal(box.querySelectorAll('.ticks button').length,16)
    for(const b of box.querySelectorAll('.ticks button')){
      b.click()
      const [,key,value]=b.dataset.act.split(':')
      assert.equal(prefs[key],+value)
    }
    assert.equal(prefs.autoLeading,false)
    $('.automatic').click()
    assert.equal(prefs.autoLeading,true)
    assert.equal(suggestedLeading(20,0),1.72)
    assert.equal(suggestedLeading(39,1),1.87)
    dismissPanel()
    const extra=parse({path:'entries/2025/04/2025-04-06-短文.md',md:'# 短文'},docs.length)
    docs=[...docs,extra]
    read(extra)
    assert.equal(routedDoc(),extra)
    assert.equal(route(docs[0]),'#/diary/2025-04-06')
    assert.equal(extra.date,docs[0].date)
    button('calendar').click()
    const dates=box.querySelectorAll('.same-day button')
    assert.equal(dates.length,2)
    assert.equal(dates[0].textContent,dates[1].textContent)
    dates[0].click()
    assert.equal(routedDoc(),docs[0])
  `)
  console.log('Reader DOM checks passed')
} finally { dom.window.close() }
