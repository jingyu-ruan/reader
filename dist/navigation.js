// Reader URLs use document identifiers, independent of current list order.
function route(d){
 const path=d.tab?'memo/'+d.path.split('/').slice(1).join('/').replace(/\.md$/i,''):'diary/'+d.path.split('/').pop().slice(0,-3)
 return '#/'+path.split('/').map(encodeURIComponent).join('/')
}
function routedDoc(){
 try{return docs.find(d=>decodeURIComponent(route(d))===decodeURIComponent(location.hash))}
 catch{return null}
}
function recordRoute(d){
 const hash=route(d)
 if(location.hash===hash)return
 if(!cur||!routedDoc())history.replaceState(null,'',hash)
 else history.pushState(null,'',hash)
}
history.scrollRestoration='manual'
window.addEventListener('hashchange',()=>{
 if(!docs.length)return
 const target=routedDoc()
 if(target){pool=[];read(target)}
 else if(cur)history.replaceState(null,'',route(cur))
})

const orders={group:'主题',created:'创建时间',title:'标题',recent:'最近阅读'}
let order=localStorage.memoOrder||'group'
if(!Object.hasOwn(orders,order))order='group'
// Freeze MRU order for this visit so reading the next note never reorders the queue.
let recentSnapshot=null
function sequence(kind){
 if(!kind)return docs.filter(d=>!d.tab)
 if(order!=='group')return sortedMemos()
 const groups=new Map()
 for(const d of docs)if(d.tab){
  if(!groups.has(d.group))groups.set(d.group,[])
  groups.get(d.group).push(d)
 }
 return [...groups.values()].flat()
}
function sortedMemos(){
 if(order==='recent'&&!recentSnapshot)recentSnapshot=recent.slice()
 const rank=new Map((recentSnapshot||recent).map((path,i)=>[path,i]))
 const title=(a,b)=>a.title.localeCompare(b.title,'zh-CN',{numeric:true})
 return docs.filter(x=>x.tab).sort((a,b)=>{
  if(order==='recent')return ((rank.get(a.path)??Infinity)-(rank.get(b.path)??Infinity))||title(a,b)
  if(order==='created')return (Date.parse(b.createdAt)||0)-(Date.parse(a.createdAt)||0)||title(a,b)
  return title(a,b)
 })
}
function sortPanel(){
 dialog('排序',Object.entries(orders).map(([k,t])=>btn('order:'+k,t,'order'+(order===k?' selected':''))).join(''))
 box.querySelectorAll('.order').forEach(b=>b.setAttribute('aria-pressed',b.classList.contains('selected')))
}
function contextButton(){
 const b=nav.querySelector('[data-act=calendar]')
 const label=tab?'排序':'日历'
 if(b.getAttribute('aria-label')===label)return
 b.setAttribute('aria-label',label)
 b.innerHTML=(tab?'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M3 6h12M3 12h8M3 18h4M18 6v14m-4-4 4 4 4-4"/></svg>':svg('CalendarDays',18))+'<span>'+label+'</span>'
}
let locateRequest=0
function centerRow(active,smooth){
 const request=++locateRequest
 const d=active.closest('details')
 function locate(){
  if(request!==locateRequest||!active.isConnected||!active.classList.contains('active'))return
  const row=active.getBoundingClientRect(), bounds=list.getBoundingClientRect()
  if(row.top>=bounds.top&&row.bottom<=bounds.bottom)return
  const top=row.top-bounds.top+list.scrollTop-(list.clientHeight-row.height)/2
  list.scrollTo({top,behavior:smooth&&!reduced.matches?'smooth':'instant'})
 }
 // Measure after the fold settles so scrolling isn't clamped by its old height.
 if(d){
  const opening=!d.open||d.classList.contains('closing')?setFold(d,true):d.querySelector('.fold').getAnimations()[0]
  if(opening){opening.finished.then(locate,()=>{});return}
 }
 locate()
}

const finder=document.createElement('div')
finder.id='matches';finder.hidden=true
finder.innerHTML='<output aria-live="polite"></output>'+btn('previousMatch',svg('ChevronLeft',16),'','上一处')+btn('nextMatch',svg('ChevronRight',16),'','下一处')+btn('clearMatches',svg('X',15),'','清除高亮')
body.append(finder)
let matches=[],cursor=-1
function clearMatches(){
 for(const m of matches){
  const p=m.parentNode
  m.replaceWith(m.textContent);p?.normalize()
 }
 document.querySelectorAll('article .matched-url').forEach(n=>n.remove())
 matches=[];cursor=-1;finder.hidden=true
}
function findInArticle(term){
 for(const a of document.querySelectorAll('.prose a[href]')){
  const href=a.getAttribute('href')
  if(!/^https?:/i.test(href)||!href.toLowerCase().includes(term)||a.textContent.toLowerCase().includes(term))continue
  const url=document.createElement('span')
  url.className='matched-url';url.textContent='链接 · '+href
  a.after(url)
 }
 for(const node of document.querySelectorAll('article > h1, article > .meta, article > .prose'))highlight(node,term)
 const date=$('.meta > span')
 if(cur.date.includes(term)&&date&&!date.querySelector('mark')){
  const m=document.createElement('mark')
  m.textContent=date.textContent;date.replaceChildren(m)
 }
 matches=Array.from(document.querySelectorAll('article mark'))
 if(!matches.length)return
 finder.hidden=false
 stepMatch(1)
}
function stepMatch(delta){
 if(!matches.length)return
 matches[cursor]?.classList.remove('hit')
 cursor=(cursor+delta+matches.length)%matches.length
 const mark=matches[cursor]
 mark.classList.add('hit')
 finder.querySelector('output').textContent=(cursor+1)+' / '+matches.length
 mark.scrollIntoView({block:'center',inline:'nearest'})
}
let modifierTimer
function releaseKeys(){
 clearTimeout(modifierTimer)
 body.classList.remove('showKeys')
}
window.addEventListener('keydown',e=>{
 if(e.repeat)return
 releaseKeys()
 if(!['Control','Meta'].includes(e.key)||e.altKey||e.shiftKey||box.open)return
 modifierTimer=setTimeout(()=>{
  dismissHint()
  header.classList.remove('quiet')
  body.classList.add('showKeys')
 },500)
})
window.addEventListener('keyup',releaseKeys)
window.addEventListener('blur',releaseKeys)
document.addEventListener('visibilitychange',releaseKeys)
document.addEventListener('pointerdown',releaseKeys)

// Show the value under the pointer without altering the chosen preset.
const sliderPreview=document.createElement('output')
sliderPreview.className='range-preview';sliderPreview.hidden=true
box.addEventListener('pointermove',e=>{
 const tick=e.target.closest('.ticks button')
 const track=e.target.closest('.track')
 if(!track||e.pointerType==='touch'||(!tick&&!e.target.dataset.range)){
  sliderPreview.hidden=true;return
 }
 const slider=track.querySelector('[type=range]')
 const [,min,max,step]=specs[slider.dataset.range]
 const rect=slider.getBoundingClientRect()
 const ratio=Math.max(0,Math.min(1,(e.clientX-rect.left-7)/(rect.width-14)))
 const value=tick?Number(tick.dataset.act.split(':')[2]):Number((min+Math.round(ratio*(max-min)/step)*step).toFixed(2))
 track.append(sliderPreview);sliderPreview.hidden=false
 sliderPreview.textContent=value
 sliderPreview.style.left=(7+(value-min)/(max-min)*(rect.width-14))+'px'
})
box.addEventListener('pointerleave',()=>sliderPreview.hidden=true)
box.addEventListener('click',e=>{
 const b=e.target.closest('.ticks button')
 if(!b)return
 const number=b.closest('.field').querySelector('[type=number]')
 motion(number,[{backgroundColor:'var(--tint)'},{backgroundColor:'transparent'}],180)
})

function resolveLink(a,d,href){
 const url=new URL(href,'https://reader.invalid/'+d.path)
 let path,hash
 try{
  path=decodeURIComponent(url.pathname.slice(1))
  hash=decodeURIComponent(url.hash.slice(1)).toLowerCase()
 }catch{a.onclick=missingLink;return}
 if(/^\.agents\/skills\/[\w-]+\/SKILL\.md$/.test(path)){
  const repo=document.documentElement.dataset.contentRepo
  if(!/^[\w.-]+\/[\w.-]+$/.test(repo||'')){a.onclick=missingLink;return}
  a.href='https://github.com/'+repo+'/blob/main/'+path
  a.target='_blank';a.rel='noreferrer';return
 }
 a.onclick=e=>{
  e.preventDefault()
  if(/^(notes|memos)\/README\.md$/.test(path)||path==='entries/'){
   q.value='';clearMatches();tab=Number(/^(notes|memos)\/README\.md$/.test(path))
   pool=[];immersive(false);toggle(true);sidebar(true);return
  }
  const target=docs.find(x=>x.path===path)
  if(!target)return missingLink(e)
  if(target.path!==cur.path)read(target)
  if(!hash)return
  const section=[...document.querySelectorAll('article h2,article h3')].find(h=>h.textContent.replaceAll(' ','-').toLowerCase()===hash)
  if(section)section.scrollIntoView()
  else missingLink(e)
 }
}
let missingTimer
function missingLink(e){
 e.preventDefault()
 let notice=$('#missingLink')
 if(!notice){
  notice=document.createElement('div');notice.id='missingLink'
  notice.setAttribute('role','status');body.append(notice)
 }
 notice.textContent='暂时找不到链接的目标';notice.hidden=false
 clearTimeout(missingTimer);missingTimer=setTimeout(()=>notice.hidden=true,2400)
}
