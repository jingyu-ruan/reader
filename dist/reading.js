const body=document.body, header=$('header'), rail=$('aside'), grip=$('#resize')
const shortcuts={random:'R',stars:'S',calendar:'C',recent:'H',star:'B',style:'A',side:'Ctrl/⌘ + \\'}
function tip(b){
 const key=shortcuts[b.dataset.act]
 if(!key)return
 if(['style','recent','stars','calendar'].includes(b.dataset.act)){b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-controls','box')}
 b.dataset.tip=key
 b.removeAttribute('title')
 b.setAttribute('aria-keyshortcuts',key.length===1?key:'Control+Backslash Meta+Backslash')
}
document.querySelectorAll('nav button').forEach(tip)
let origin
function place(){
 if(!box.open)return
 const rect=origin?.getBoundingClientRect()
 const right=origin?.closest('header')
 const x=rect&&rect.right>0&&!origin.closest('[inert]')?(right?rect.right-box.offsetWidth:rect.left):12
 const y=rect&&rect.right>0&&!origin.closest('[inert]')?Math.max(8,rect.bottom+6):60
 box.style.left=Math.max(8,Math.min(innerWidth-box.offsetWidth-8,x))+'px'
 const limit=box.dataset.panel==='style'?innerHeight:innerHeight*.75
 box.style.maxHeight=Math.max(100,Math.min(limit,innerHeight-y-10))+'px'
 box.style.top=y+'px'
}
new ResizeObserver(place).observe(box)
window.addEventListener('resize',place)
box.addEventListener('close',()=>{if(!box.open){origin?.setAttribute('aria-expanded','false');origin=null}})
function renderBody(text){
 const notes=new Map()
 const clean=text.replace(/^\[\^([\w-]+)\]:[ \t]*(.*(?:\n(?:    |\t).*)*)/gm,(_,key,value)=>{
  notes.set(key,value.replace(/\n(?:    |\t)/g,'\n'));return ''
 })
 const hits=new Map()
 let html=md.render(clean,{notes,hits})
 if(!hits.size)return html
 html+='<ol class="notes">'
 for(const [key,n] of hits){
  html+='<li tabindex="-1" id="note-'+key+'">'+md.renderInline(notes.get(key))
  for(let j=1;j<=n;j++)html+=' <a href="#ref-'+key+'-'+j+'" aria-label="返回正文 '+key+'">↩</a>'
  html+='</li>'
 }
 return html+'</ol>'
}
md.inline.ruler.before('link','note',(state,silent)=>{
 if(!state.env.notes||state.src[state.pos]!=='[')return false
 const m=state.src.slice(state.pos).match(/^\[\^([\w-]+)\]/)
 if(!m||!state.env.notes.has(m[1]))return false
 if(!silent){
  const key=m[1], hits=state.env.hits, n=(hits.get(key)||0)+1
  hits.set(key,n)
  state.push('note','sup',0).meta={key,n}
 }
 state.pos+=m[0].length;return true
})
md.renderer.rules.note=(tokens,i)=>{
 const {key,n}=tokens[i].meta
 return '<sup><a id="ref-'+key+'-'+n+'" href="#note-'+key+'" aria-label="脚注 '+key+'">['+key+']</a></sup>'
}
function jump(node){
 if(!node)return
 node.focus?.({preventScroll:true})
 node.scrollIntoView({block:'center'})
 motion(node,[{backgroundColor:'var(--tint)'},{backgroundColor:'transparent'}],750)
}
let resultIndex=0
function highlight(root,term){
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
 const nodes=[]
 while(walker.nextNode())nodes.push(walker.currentNode)
 for(const node of nodes){
  const value=node.data,lower=value.toLowerCase()
  let start=0,i
  const parts=[]
  while((i=lower.indexOf(term,start))>=0){
   const mark=document.createElement('mark')
   mark.textContent=value.slice(i,i+term.length);parts.push(value.slice(start,i),mark);start=i+term.length
  }
  if(start)node.replaceWith(...parts,value.slice(start))
 }
}
function displayDate(d){
 return d.date?d.date.replace(/-(\d+)-(\d+)/,(_,m,day)=>' 年 '+Number(m)+' 月 '+Number(day)+' 日'):''
}
// Index the same visible text units used by the highlighter. Never search Markdown syntax.
const searchCache=new WeakMap()
function searchFields(d){
 if(searchCache.has(d))return searchCache.get(d)
 const fields=[]
 function add(kind,text){if(text.trim())fields.push({kind,text,normalized:text.toLowerCase()})}
 add('标题',d.title);add('日期',displayDate(d));add('日期',d.date)
 const fragment=document.createElement('div')
 fragment.innerHTML=renderBody(d.body)
 const walker=document.createTreeWalker(fragment,NodeFilter.SHOW_TEXT)
 while(walker.nextNode())add('正文',walker.currentNode.data)
 for(const a of fragment.querySelectorAll('a[href]')){
  const href=a.getAttribute('href')
  if(/^https?:/i.test(href))add('链接',href)
 }
 searchCache.set(d,fields)
 return fields
}
function searchHit(d,term){return searchFields(d).find(f=>f.normalized.includes(term))}
function results(a,term,view){
 const fragment=document.createElement("div")
 if(!a.length){
  const other=docs.filter(d=>d.tab!==tab&&searchHit(d,term)).length
  const name=tab?'日记':'札记'
  const label=other?'查看'+name+'中的 '+other+' 条结果':'清除搜索'
  fragment.innerHTML='<div class="empty no-hits" role="status">'+(other?(tab?'札记':'日记')+'中':'')+
   '未找到 <mark>'+esc(q.value.trim())+'</mark>'+btn(other?'tab:'+(1-tab):'clearSearch',label)+'</div>'
 }else{
  fragment.innerHTML=a.map(d=>{
   const hit=searchHit(d,term),i=hit.normalized.indexOf(term)
   const excerpt=(i>15?'…':'')+hit.text.slice(Math.max(0,i-15),i+term.length+32)+(i+term.length+32<hit.text.length?'…':'')
   const description=hit.kind==='标题'?'':'<small>'+(hit.kind==='正文'?'':hit.kind+' · ')+esc(excerpt)+'</small>'
   return btn('read:'+d.i,'<span>'+esc(d.title)+'</span>'+description,'row result')
  }).join('')
  highlight(fragment,term)
 }
 const selected=Array.from(fragment.children).find(b=>b.dataset.act&&b.dataset.act===view?.key)||fragment.querySelector('.result')
 selected?.classList.add('picked')
 reconcile(list,fragment.innerHTML)
 resultIndex=Math.max(0,[...fragment.children].indexOf(selected))
 list.scrollTop=view?.top||0
}
function pickResult(row){
 list.querySelector('.picked')?.classList.remove('picked')
 resultIndex=[...list.children].indexOf(row)
 row.classList.add('picked')
}
function selectResult(delta){
 const all=list.querySelectorAll('.result')
 if(!all.length)return
 all[resultIndex]?.classList.remove('picked')
 resultIndex=(resultIndex+delta+all.length)%all.length
 all[resultIndex].classList.add('picked');all[resultIndex].scrollIntoView({block:'nearest'})
}
const saved=JSON.parse(localStorage.readerPositions||'{}')
function position(){
 const nodes=$('.prose')?.children
 if(!nodes||main.scrollTop<5)return null
 const i=Array.prototype.findIndex.call(nodes,n=>n.getBoundingClientRect().bottom>header.offsetHeight)
 if(i<0)return null
 const r=nodes[i].getBoundingClientRect()
 return [i,(header.offsetHeight-r.top)/Math.max(1,r.height),nodes[i].textContent.slice(0,96)]
}
function restore(p){
 if(!p)return
 const nodes=Array.from($('.prose')?.children||[])
 let n=nodes[Math.min(p[0],nodes.length-1)]
 if(p[2]&&n?.textContent.slice(0,96)!==p[2]){
  const same=nodes.filter(el=>el.textContent.slice(0,96)===p[2])
  n=same.sort((a,b)=>Math.abs(nodes.indexOf(a)-p[0])-Math.abs(nodes.indexOf(b)-p[0]))[0]||n
 }
 if(n){const r=n.getBoundingClientRect();main.scrollTop+=r.top+p[1]*r.height-header.offsetHeight}
}
let saveTimer,lastTop=0
function savePos(){
 clearTimeout(saveTimer)
 if(!cur)return
 const p=position()
 if(p&&main.scrollHeight-main.scrollTop-main.clientHeight>12)saved[cur.path]=p
 else delete saved[cur.path]
 localStorage.readerPositions=JSON.stringify(saved)
}
window.addEventListener('pagehide',savePos)
document.addEventListener('visibilitychange',()=>{if(document.hidden)savePos()})
main.addEventListener('scroll',()=>{
 const y=main.scrollTop
 if(y<40||y<lastTop-4)header.classList.remove('quiet')
 else if(y>lastTop+6&&!box.open)header.classList.add('quiet')
 if(Math.abs(y-lastTop)>4)lastTop=y
 hideNote();clearTimeout(saveTimer);saveTimer=setTimeout(savePos,240)
})
document.addEventListener('pointermove',e=>{if(e.clientY<48)header.classList.remove('quiet')})
let wasHidden
function immersive(on){
 if(on===body.classList.contains('immersive'))return
 if(on)wasHidden=body.classList.contains('hide')
 body.classList.toggle('immersive',on)
 toggle(on?false:!mobile.matches&&!wasHidden)
 header.classList.toggle('quiet',on)
}
main.ondblclick=e=>{
 if(e.target.matches('main,article,.prose')&&!getSelection().toString())immersive(!body.classList.contains('immersive'))
}
function width(w){
 w=Math.max(220,Math.min(420,Math.round(w)))
 body.style.setProperty('--rail',w+'px')
 grip.setAttribute('aria-valuenow',w)
 localStorage.readerWidth=w
}
width(+localStorage.readerWidth||292)
grip.setAttribute('aria-valuemin',220);grip.setAttribute('aria-valuemax',420)
let resizing
grip.onpointerdown=e=>{
 grip.setPointerCapture(e.pointerId);resizing=position();body.classList.add('resizing')
}
grip.onpointermove=e=>{if(grip.hasPointerCapture(e.pointerId)){width(e.clientX);restore(resizing)}}
grip.onlostpointercapture=()=>body.classList.remove('resizing')
grip.ondblclick=()=>{holdParagraph();width(292)}
grip.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();holdParagraph();width(rail.offsetWidth+(e.key==='ArrowRight'?10:-10))}}
document.onkeydown=e=>{
 if(!cur||e.isComposing||e.altKey)return
 const key=e.key.toLowerCase()
 if(e.ctrlKey||e.metaKey){
  if(key==='k'||e.code==='Backslash'){
   e.preventDefault();dismissPanel();immersive(false)
   if(key==='k'){toggle(true);q.focus();q.select()}else toggle()
  }
  return
 }
 if(key==='escape'&&note.matches(':not([hidden])')){hideNote();return}
 if(e.target.matches('[data-number]'))return
 if(box.open&&key==='escape'){e.preventDefault();dismissPanel();origin?.focus({preventScroll:true});return}
 if(box.open&&e.target.matches('input')&&key!=='escape')return
 if(box.open&&['f','[',']'].includes(key))dismissPanel()
 if(key==='escape'){
  if(e.target===q&&q.value){e.preventDefault();clearMatches();q.value='';sidebar();return}
  if(matches.length)clearMatches()
  else if(q.value){q.value='';sidebar();q.blur()}
  else if(e.target===q)q.blur()
  else if(body.classList.contains('immersive'))immersive(false)
  else if(mobile.matches)toggle(false)
  return
 }
 if(e.target===q){
  if(key==='enter'){e.preventDefault();(list.querySelector('.picked')||list.querySelector('button'))?.click()}
  if(['arrowup','arrowdown'].includes(key)&&q.value.trim()){e.preventDefault();selectResult(key==='arrowup'?-1:1)}
  return
 }
 if(e.target.matches('input,textarea,select,[contenteditable]')||e.repeat)return
 if(key==='enter'&&matches.length&&!box.open&&(!e.target.closest('button,a')||e.target.closest('#matches'))){
  e.preventDefault();stepMatch(e.shiftKey?-1:1);return
 }
 if(key==='f'){immersive(!body.classList.contains('immersive'));return}
 if(key==='['||key===']'){
  const foot=$('footer')
  const link=key==='['?foot.firstElementChild:foot.lastElementChild
  if(link.matches('button'))link.click()
  return
 }
 const act=Object.keys(shortcuts).find(a=>shortcuts[a].toLowerCase()===key)
 if(act){e.preventDefault();header.classList.remove('quiet');action(act,$('[data-act="'+act+'"]'))}
}
