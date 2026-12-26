const windowsUI=/^Win/i.test(navigator.userAgentData?.platform||navigator.platform||'')
document.body.classList.toggle('windows-ui',windowsUI)
const $=s=>document.querySelector(s), main=$('main'), box=$('dialog'), list=$('#list'), q=$('#q')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const svg=(n,w=18)=>'<svg aria-hidden="true" width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+icons[n]+'</svg>'
const btn=(a,t,c='',label='')=>'<button data-act="'+esc(a)+'" class="'+c+'" '+(label?'aria-label="'+esc(label)+'" title="'+esc(label)+'"':'')+'>'+t+'</button>'
const icon=(a,n,t,c='')=>btn(a,n==='Aa'?'<b>Aa</b>':svg(n,20),'icon '+c,t)
const topics={ai:'AI 与个人工具',career:'职业发展',frontend:'前端与设计',life:'生活与写作',thinking:'个人思考',investing:'投资与经济','data-science':'实验与因果推断','machine-learning':'机器学习'}
const themes=[
 ['米白与棕色','#fcfbf7','#f3f1eb','#302e29','#736f65','#956921','#fff'],
 ['白色与蓝灰','var(--sand-1)','var(--sand-3)','var(--sand-12)','var(--sand-11)','#516783','#fff'],
 ['浅绿与深绿','#f3f7f0','#e6ede3','#253b31','#596d60','#36654e','#fcfffa'],
 ['黑色与金色','#202223','#191b1c','#e1dfd8','#adaea9','#e2bb76','#303334']]
const fonts=['InterReader,ReaderSans,ExtraSans,var(--ui)','LoraReader,ReaderSerif,ExtraSerif,var(--song)']
const sizeLimits=[12,26]
const initialPrefs={theme:0,size:18,font:0,bg:0,autoLeading:true,leading:1.85,measure:39,weight:400}
const previousPrefs=JSON.parse(localStorage.paperPrefs||'{}')
let prefs={...initialPrefs,...previousPrefs}, recent=JSON.parse(localStorage.paperRecent||'[]'), stars=JSON.parse(localStorage.paperStars||'[]')
prefs.size=Math.min(sizeLimits[1],Math.max(sizeLimits[0],prefs.size))
if(previousPrefs.autoLeading===undefined && previousPrefs.leading!=null && previousPrefs.leading!==1.95)prefs.autoLeading=false
// Migrate the former calligraphic option to the book face once.
if(prefs.font===2){prefs.font=1;prefs.weight=prefs.kaiWeight||400}
let docs=[],cur,tab=0,month,raw='',pool=[]
const mobile=matchMedia('(max-width:760px)')
const md=markdownit({html:false,typographer:false})
md.renderer.rules.image=(ts,i)=>esc(ts[i].content)
md.renderer.rules.table_open=()=>'<div class="table"><table>'
md.renderer.rules.table_close=()=>'</table></div>'
function backgrounds(){return prefs.theme===3?['#202223','#141414','#212938','#302720']: [themes[prefs.theme][1],'#fff','#faf0d9','#e8f1e7','#e8eff6']}
function apply(){
 delete prefs.progress
 let s=document.body.style
 ;['paper','side','ink','mute','gold','white'].forEach((k,i)=>s.setProperty('--'+k,themes[prefs.theme][i+1]))
 s.setProperty('--paper',backgrounds()[prefs.bg]);s.setProperty('--size',prefs.size/16+'rem');s.setProperty('--font',fonts[prefs.font])
 s.setProperty('--weight',prefs.weight)
 setType()
 document.body.classList.toggle('serif',prefs.font===1)
 localStorage.paperPrefs=JSON.stringify(prefs)
}
function parse(x,i){
 let diary=x.path.startsWith('entries/'),date=diary?x.path.split('/').pop().slice(0,10):x.md.match(/\b20\d\d-\d\d-\d\d\b/)?.[0]||''
 let topic=x.path.split('/')[1],group=diary?date.slice(0,7):topics[topic]||topic
 let title=x.md.match(/^# +(.+)/)?.[1].trim(),body=x.md.replace(/^# +.*\n/,'').trim()
 let auto=!title||/^\d{4}\s*[-年]/.test(title)
 if(auto)title=x.displayTitle||body.replace(/^[#> *]+/,'').split(/[，。！？\n]/).find(s=>s.length>4)?.slice(0,16)||date||topic
 return {...x,i,date,title,body,group,tab:diary?0:1,featured:diary?!auto:x.featured}
}
function row(d){return btn('read:'+d.i,(d.tab?'':'<time>'+esc(d.date.slice(5).replace('-','/'))+'</time>')+'<span>'+esc(d.title)+'</span>','row '+(cur===d?'active':''),d.title)}
function rows(a){return a.map(row).join('')||'<div class="empty">暂无记录</div>'}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const ease='cubic-bezier(.32,.72,0,1)'
function motion(el,frames,duration=220){
 if(!reduced.matches)return el.animate(frames,{duration,easing:ease})
}
function reveal(el,x=0,y=0,blur=false,ms=220){
 motion(el,[{opacity:0,transform:'translate('+x+'px,'+y+'px)',filter:blur&&!windowsUI?'blur(3px)':'none'},
 {opacity:1,transform:'none',filter:'none'}],ms)
}
const states=[{top:0},{top:0}]
let visibleTab=-1,searching=false,renderedDocs
list.onclick=e=>{
 const summary=e.target.closest('summary')
 if(!summary)return
 e.preventDefault()
 const d=summary.parentNode
 setFold(d,!d.open||d.classList.contains('closing'))
}
function setFold(d,expand){
 const fold=d.querySelector('.fold'), content=fold.firstElementChild
 const from=fold.getBoundingClientRect().height
 const wasOpen=d.open, style=getComputedStyle(content)
 const start=wasOpen?{opacity:style.opacity,transform:style.transform,filter:style.filter}:null
 fold.getAnimations({subtree:true}).forEach(a=>a.cancel())
 d.open=true
 d.classList.toggle('closing',!expand)
 fold.inert=!expand
 const opened=states[tab].opened
 if(expand)opened.add(d.dataset.key);else opened.delete(d.dataset.key)
 const height=fold.scrollHeight
 const hidden={opacity:0,transform:'translateY(-6px)',filter:height<360&&!windowsUI?'blur(3px)':'none'}
 const visible={opacity:1,transform:'none',filter:'none'}
 const anim=motion(fold,[{height:from+'px'},{height:(expand?height:0)+'px'}],280)
 const finish=()=>{d.open=expand;d.classList.remove('closing')}
 if(!anim){finish();return}
 anim.onfinish=finish
 const fade=motion(content,[start||hidden,expand?visible:hidden],expand?220:180)
 if(!expand)fade.effect.updateTiming({fill:'forwards'})
 return anim
}
// Keep existing controls, focus and open folds when the index changes.
function reconcile(root,html){
 const fresh=document.createElement('div')
 fresh.innerHTML=html
 const key=n=>n.dataset.key??n.dataset.act
 const old=new Map(Array.from(root.children,n=>[key(n),n]))
 let slot=root.firstElementChild
 for(const node of [...fresh.children]){
  let live=old.get(key(node))
  if(live?.matches('details')&&node.matches('details')){
   if(live.firstElementChild.innerHTML!==node.firstElementChild.innerHTML)
    live.firstElementChild.innerHTML=node.firstElementChild.innerHTML
   reconcile(live.querySelector('.fold > div'),node.querySelector('.fold > div').innerHTML)
  }else if(!live||!live.isEqualNode(node))live=node
  if(live!==slot)root.insertBefore(live,slot)
  slot=live.nextElementSibling
 }
 while(slot){const next=slot.nextElementSibling;slot.remove();slot=next}
}
let lastQuery='',searchViews=[]
function sidebar(locate=false,smooth=false){
 contextButton()
 const query=q.value.trim().toLowerCase(), prev=visibleTab,state=states[tab]
 if(prev>=0&&!searching)states[prev].top=list.scrollTop
 if(searching&&lastQuery===query)searchViews[prev]={top:list.scrollTop,key:list.querySelector('.picked')?.dataset.act}
 if(lastQuery!==query)searchViews=[]
 const changed=query!==lastQuery
 lastQuery=query
 const flat=tab&&order!=='group'
 const rebuild=(flat&&!query)||prev!==tab||changed||docs!==renderedDocs
 visibleTab=tab;searching=!!query;renderedDocs=docs
 if(rebuild){
  if(prev!==tab&&tab===1)recentSnapshot=null
  if(cur&&$('footer')&&(changed||prev!==tab))refreshFooter()
  const tabs=$('#tabs')
  tabs.style.setProperty('--index',tab)
  if(!tabs.children.length)tabs.innerHTML=['日记','札记'].map((x,i)=>btn('tab:'+i,x)).join('')
  Array.from(tabs.children).forEach((b,i)=>{
   b.classList.toggle('chosen',i===tab);b.setAttribute('aria-pressed',i===tab)
  })
  if(query){
   const hits=sequence(tab).filter(d=>searchHit(d,query))
   results(hits,query,searchViews[tab])
   return
  }
  if(flat){
   reconcile(list,rows(sortedMemos()));list.scrollTop=state.top
  }else{
  const groups=new Map()
  for(const d of sequence(tab)){if(!groups.has(d.group))groups.set(d.group,[]);groups.get(d.group).push(d)}
  state.opened??=new Set([tab===cur.tab?cur.group:groups.keys().next().value])
  reconcile(list,[...groups].map(([k,v])=>'<details data-key="'+esc(k)+'" '+(state.opened.has(k)?'open':'')+'><summary>'+svg('ChevronDown',15)+esc(tab?k:k.replace('-',' 年 ')+' 月')+'<small>'+v.length+'</small></summary><div class="fold"><div>'+rows(v)+'</div></div></details>').join(''))
  list.scrollTop=state.top
  }
  if(prev>=0&&prev!==tab)reveal(list,20*(tab-prev))
 }
 if(query)return
 const active=list.querySelector('[data-act="read:'+cur.i+'"]')
 list.querySelector('.active')?.classList.remove('active')
 active?.classList.add('active')
 if(locate&&active)centerRow(active,smooth)
}
function head(){
 $('header').innerHTML=icon('side','PanelLeft','目录')+btn('locate',(cur.tab?'札记':'日记')+'　/　'+esc(cur.tab?cur.group:cur.group.replace('-',' 年 ')+' 月'),'crumb','定位当前文章')+'<div class="spacer"></div>'+icon('star','Bookmark',stars.includes(cur.path)?'取消收藏':'收藏',stars.includes(cur.path)?'marked':'')+icon('style','Aa','阅读设置')
}
function refreshFooter(){
 const foot=$('footer')
 if(!foot)return
 const fresh=footerHTML(cur)
 if(foot.outerHTML!==fresh)foot.outerHTML=fresh
}
function footerHTML(d){
 const term=q.value.trim().toLowerCase()
 const ordered=sequence(d.tab)
 const group=term&&searchHit(d,term)?ordered.filter(x=>searchHit(x,term)):ordered
 const i=group.findIndex(x=>x.path===d.path)
 if(i<0)return '<footer></footer>'
 return '<footer>'+(i?btn('read:'+group[i-1].i,svg('ChevronLeft')+'<span>'+esc(group[i-1].title)+'</span>'):'<span></span>')+(group[i+1]?btn('read:'+group[i+1].i,'<span>'+esc(group[i+1].title)+'</span>'+svg('ChevronRight')):'')+'</footer>'
}
function read(d,keep=false,source){
 const term=q.value.trim().toLowerCase()
 if(source?.matches('.result'))pickResult(source)
 if(!d)return
 if(cur&&!keep)savePos()
 const smooth=!!cur&&!keep
 clearMatches();recordRoute(d)
 if(!keep&&document.activeElement===q)q.blur()
 if(!term&&!keep&&cur===d){dismissPanel();toggleMobileOff();q.value='';tab=d.tab;sidebar(true,true);return}
 const turn=source?.closest('footer'), direct=source?.closest('#list')&&!q.value
 const dir=turn?(source===turn.firstElementChild?-1:1):0
 cur=d;if(!keep)tab=d.tab;recent=[d.path,...recent.filter(p=>p!==d.path)].slice(0,100);localStorage.paperRecent=JSON.stringify(recent)
 if(!keep){dismissPanel();toggleMobileOff();main.scrollTop=0}
 document.title=d.title;if(!keep)head();sidebar(!keep,smooth)
 header.classList.remove('quiet')
 header.querySelectorAll('button').forEach(tip)
 let date=displayDate(d)
 let weekday=d.date&&!d.tab?'星期'+'日一二三四五六'[new Date(d.date+'T12:00').getDay()]:''
 let count=d.body.match(/[\p{Script=Han}]|[a-z0-9]+/giu)?.length||0
 $('article').innerHTML='<h1>'+esc(d.title)+'</h1><div class="meta">'+[date,weekday,count+' 字'].filter(Boolean).map(t=>'<span>'+esc(t)+'</span>').join('')+'</div>'+'<div class="prose">'+renderBody(d.body)+'</div>'+footerHTML(d)
 composeArticle(d.tab,!!term)
 if(term){
  findInArticle(term)
 }else settleReading(saved[d.path])
 lastTop=main.scrollTop;hideNote()
 if(!keep&&!term&&!main.scrollTop){
  reveal($('h1'),0,0,false,180);reveal($('.meta'),0,0,false,180)
  reveal($('.prose'),dir*20,direct?-6:0,false,220)
 }
 document.querySelectorAll('article a').forEach(a=>{
 let href=a.getAttribute('href')
 if(/^#(note|ref)-/.test(href)){
  a.onclick=e=>{e.preventDefault();jump(document.getElementById(href.slice(1)))};return
 }
 if(/^https?:/i.test(href)){a.target='_blank';a.rel='noreferrer';return}
 resolveLink(a,d,href)
 })
}
function random(){
 if(!pool.length)pool=docs.filter(d=>d.tab===tab&&d!==cur&&!recent.slice(0,3).includes(d.path))
 if(!pool.length)pool=docs.filter(d=>d.tab===tab&&d!==cur)
 read(pool.splice(Math.floor(Math.random()*pool.length),1)[0]||docs[0])
}
// A fading snapshot never receives focus, pointer events or live updates.
let outgoing
function fadePanel(rect,local){
 const copy=box.cloneNode(true)
 copy.removeAttribute('id')
 copy.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'))
 copy.inert=true
 copy.setAttribute('aria-hidden','true')
 Object.assign(copy.style,{pointerEvents:'none',left:rect.left+'px',top:rect.top+'px',
  width:rect.width+'px',height:rect.height+'px',overflow:'hidden'})
 if(local)Object.assign(copy.style,{background:'transparent',borderColor:'transparent',boxShadow:'none'})
 box.after(copy)
 copy.scrollTop=box.scrollTop
 outgoing=copy
 motion(copy,[{opacity:getComputedStyle(box).opacity},{opacity:0}],120).onfinish=()=>{copy.remove();if(outgoing===copy)outgoing=null}
}
function dismissPanel(){
 clearPanelTimers()
 previewOnly=false
 if(!box.open)return
 origin?.setAttribute('aria-expanded','false')
 outgoing?.remove()
 if(!reduced.matches)fadePanel(box.getBoundingClientRect(),false)
 box.close()
}
function dialog(title,html,dir=0){
 const prev=box.open?box.getBoundingClientRect():null
 const changing=prev&&box.getAttribute('aria-label')!==title
 const panel=origin?.dataset.act||''
 const offset=16*Math.sign(panels.indexOf(panel)-panels.indexOf(box.dataset.panel))
 const cross=changing&&(box.dataset.panel==='style'||panel==='style')
 const grid=dir&&box.querySelector('.grid:not([inert])')
 outgoing?.remove()
 if(changing&&!previewOnly&&!reduced.matches)fadePanel(prev,!cross)
 box.getAnimations().forEach(a=>a.cancel())
 const focus=box.contains(document.activeElement)?document.activeElement.dataset.act:null
 box.innerHTML='<div class="panel-body">'+html+'</div>'
 box.dataset.panel=panel;box.scrollTop=0
 box.setAttribute('aria-label',title)
 // Hover must leave focus (including an active search field) untouched.
 if(!box.open){
  if(previewOnly)box.open=true
  else box.show()
 }
 place()
 const rect=box.getBoundingClientRect()
 const compact=panel!=='stars'&&panel!=='recent'&&box.scrollHeight<360
 if(!prev||cross)reveal(box,0,-6,compact,previewOnly?120:220)
 else {
  if(!previewOnly&&(changing||rect.height!==prev.height)){
   motion(box,[{height:prev.height+'px',transform:'translate('+(prev.left-rect.left)+'px,'+(prev.top-rect.top)+'px)',overflow:'hidden'},
    {height:rect.height+'px',transform:'none',overflow:'hidden'}],280)
  }
  if(changing&&!previewOnly&&!reduced.matches){
   const content=box.firstElementChild
   motion(content,[{opacity:0,transform:'translateX('+offset+'px)',filter:compact&&!windowsUI?'blur(3px)':'none'},
    {opacity:1,transform:'none',filter:'none'}],220).effect.updateTiming({delay:60,fill:'backwards'})
  }
 }
 if(grid&&!reduced.matches){
  const next=box.querySelector('.grid')
  grid.inert=true;grid.style.cssText='position:absolute;inset:0 0 auto;pointer-events:none'
  const holder=document.createElement('div')
  holder.style.position='relative';next.replaceWith(holder);holder.append(grid,next)
  motion(grid,[{opacity:1},{opacity:0,transform:'translateX('+(-20*dir)+'px)'}],180).onfinish=()=>grid.remove()
  reveal(next,20*dir,0,true,220)
 }
 if(focus&&!changing){
  const target=box.querySelector('[data-act="'+focus+'"]')||box.querySelector('.month button')||box.querySelector('button')
  target?.focus({preventScroll:true})
 }
}
function calendar(dir=0){
 let [y,m]=month.split('-').map(Number),months=[...new Set(docs.filter(d=>!d.tab).map(d=>d.group))].sort(),i=months.indexOf(month)
 let h='<div class="bar month">'+(i>0?icon('month:'+months[i-1],'ChevronLeft','上月'):'<span></span>')+y+' 年 '+m+' 月'+(months[i+1]?icon('month:'+months[i+1],'ChevronRight','下月'):'<span></span>')+'</div><div class="grid">'+[...'一二三四五六日'].map(d=>'<small>'+d+'</small>').join('')+'<span></span>'.repeat((new Date(y,m-1,1).getDay()+6)%7)
 const now=new Date(),thisMonth=y===now.getFullYear()&&m===now.getMonth()+1
 for(let k=1;k<=new Date(y,m,0).getDate();k++){
 const entries=docs.filter(x=>!x.tab&&x.date===month+'-'+String(k).padStart(2,'0'))
 const today=thisMonth&&k===now.getDate()?'today':''
 const dates=entries.map(d=>btn('read:'+d.i,k,today+(d===cur?' chosen':''),d.title))
 if(dates.length>1)h+='<div class="same-day">'+dates.join('')+'</div>'
 else h+=dates[0]||'<small class="'+today+'">'+k+'</small>'
 }
 dialog('日历',h+'</div>',dir)
}
function toggleMobileOff(){if(mobile.matches)toggle(false)}
function syncSide(){
 const shown=mobile.matches?document.body.classList.contains('show'):!document.body.classList.contains('hide')
 $('aside').inert=!shown
 $('main').inert=mobile.matches&&shown
}
mobile.addEventListener('change',syncSide);syncSide()
// Keep the first visible paragraph at the same reading position as the column reflows.
let anchorFrame
function holdParagraph(){
 cancelAnimationFrame(anchorFrame)
 if(mobile.matches||main.scrollTop<10)return
 const top=$('header').getBoundingClientRect().bottom
 const node=Array.from(document.querySelectorAll('.prose > *')).find(el=>el.getBoundingClientRect().bottom>top)
 if(!node)return
 const start=node.getBoundingClientRect()
 const fraction=(top-start.top)/Math.max(1,start.height)
 const end=performance.now()+(reduced.matches?0:300)
 const adjust=()=>{
  if(!node.isConnected)return
  const rect=node.getBoundingClientRect()
  main.scrollTop+=rect.top+fraction*rect.height-top
  if(performance.now()<end)anchorFrame=requestAnimationFrame(adjust)
 }
 anchorFrame=requestAnimationFrame(adjust)
}
for(const name of ['wheel','touchstart','keydown'])main.addEventListener(name,()=>cancelAnimationFrame(anchorFrame),{passive:true})
function toggle(force){holdParagraph();document.body.classList.toggle(mobile.matches?'show':'hide',force===undefined?undefined:mobile.matches?force:!force);syncSide()}
function calendarStep(v){const dir=v>month?1:-1;month=v;calendar(dir)}
function lookup(paths){return paths.map(p=>docs.find(d=>d.path===p)).filter(Boolean)}
function showCollection(){
 const savedDocs=lookup(stars)
 const featured=docs.filter(d=>d.featured&&!stars.includes(d.path))
 const section=(name,items,empty)=>'<section class="collection"><h2>'+name+'<small>'+items.length+'</small></h2>'+
  (items.length?rows(items):'<p>'+empty+'</p>')+'</section>'
 dialog('收藏与精选',section('我的收藏',savedDocs,'点击文章顶部的书签即可收藏')+
  section('精选文章',featured,'精选文章都已收进我的收藏'))
}
function action(act,source,hover=false){
 let [a,v]=act.split(':')
 if(panels.includes(a)){
  dismissHint()
  clearPanelTimers()
  if(box.open&&origin===source){
   if(previewOnly&&!hover){previewOnly=false;return}
   if(!hover)dismissPanel()
   return
  }
  previewOnly=hover
  origin?.setAttribute('aria-expanded','false');origin=source
  source.setAttribute('aria-expanded','true');hideNote()
 }else if(box.open&&!box.contains(source))dismissPanel()
 if(['side','locate'].includes(a)&&body.classList.contains('immersive')){immersive(false);if(a==='side'){toggle(true);return}}
 const anchor=['theme','font','autoLeading'].includes(a)?position():null
 switch(a){
 case 'read':pool=[];read(docs.find(d=>d.i===+v),false,source);break
 case 'close':dismissPanel();break
 case 'side':toggle(mobile.matches?!document.body.classList.contains('show'):document.body.classList.contains('hide'));break
 case 'locate':q.value='';clearMatches();tab=cur.tab;toggle(true);sidebar(true,true);break
 case 'tab':if(tab===+v)return;tab=+v;pool=[];sidebar();break
 case 'random':random();break
 case 'stars':showCollection();break
 case 'recent':dialog('历史',rows(lookup(recent)));break
 case 'star':stars=stars.includes(cur.path)?stars.filter(p=>p!==cur.path):[cur.path,...stars];localStorage.paperStars=JSON.stringify(stars)
 const marked=source.classList.toggle('marked')
 source.setAttribute('aria-label',marked?'取消收藏':'收藏');tip(source)
 motion(source.firstElementChild,[{scale:1},{scale:1.13},{scale:1}],180);break
 case 'calendar':if(tab)sortPanel();else{month=cur.tab?docs.find(x=>!x.tab)?.group:cur.group;if(month)calendar();else dialog('日历',rows([]))}break
 case 'order':
  order=v;recentSnapshot=null;localStorage.memoOrder=v
  dismissPanel();renderedDocs=null;sidebar();list.scrollTop=0
  if(cur.tab)refreshFooter()
  break
 case 'clearSearch':q.value='';q.oninput();q.focus();break
 case 'nextMatch':stepMatch(1);break
 case 'previousMatch':stepMatch(-1);break
 case 'clearMatches':clearMatches();break
 case 'month':calendarStep(v);break
 case 'autoLeading':prefs.autoLeading=!prefs.autoLeading;apply();settleReading(anchor);refreshSettings();break
 case 'theme':prefs.bg=0
 case 'font':prefs[a]=+v;apply();settleReading(anchor);refreshSettings();break
 case 'preset':{const [,k,n]=act.split(':');adjust(k,+n,true);break}
 case 'style':settings();break
 case 'retry':sync()
 }
}
$('nav').innerHTML=[['random','Dices','随机'],['stars','Star','精选'],['calendar','CalendarDays','日历'],['recent','History','历史']].map(([a,n,t])=>btn(a,svg(n,18)+'<span>'+t+'</span>','',a==='stars'?'收藏与精选':t).replace(/ title="[^"]*"/,'')).join('')
$('#search').insertAdjacentHTML('afterbegin',svg('Search',16))
q.oninput=()=>{clearMatches();sidebar()}
box.onclick=e=>{if(e.target===box){let r=box.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismissPanel()}}
document.onclick=e=>{let b=e.target.closest('[data-act]');if(b&&(cur||b.dataset.act==='retry'))action(b.dataset.act,b);if(e.target===$('#shade'))toggle(false)}
let syncing=false,nextId=0
function updateIndex(next){
 const byPath=new Map(docs.map(d=>[d.path,d]))
 for(const d of next)d.i=byPath.get(d.path)?.i??nextId++
 docs=next;pool=[]
 if(!cur){const target=routedDoc();if(target)read(target);else random();return}
 const current=docs.find(x=>x.path===cur.path)
 if(!current){read(docs[0]);return}
 if(cur.body!==current.body||cur.title!==current.title||cur.date!==current.date){
  const anchor=position(),hit=cursor,wasFinding=matches.length>0
  read(current,true)
  if(!wasFinding)clearMatches()
  else if(matches.length)stepMatch(Math.min(hit,matches.length-1))
  if(anchor)restore(anchor);else main.scrollTop=0
  lastTop=main.scrollTop
 }else{
  cur=current;sidebar()
  refreshFooter()
 }
 if(box.open){
  const y=box.scrollTop
  switch(box.dataset.panel){
   case 'stars':showCollection();break
   case 'recent':dialog('历史',rows(lookup(recent)));break
   case 'calendar':if(!tab&&month)calendar();break
  }
  box.scrollTop=y
 }
}
async function sync(){
 if(syncing)return
 syncing=true
 try{
 let r=await fetch('articles.json',{cache:'no-store'});if(r.status===404)r=await fetch('example.json');if(!r.ok)throw Error()
 let s=await r.text();if(s===raw)return
 let next=JSON.parse(s).sort((a,b)=>a.path.startsWith('entries/')&&b.path.startsWith('entries/')?b.path.localeCompare(a.path):a.path.localeCompare(b.path)).map(parse)
 if(!next.length)throw Error()
 updateIndex(next);raw=s
 }catch(e){console.error(e);if(!cur)$('article').innerHTML=btn('retry','重新加载')}finally{syncing=false}
}
preloadReader()
apply()
if(window.ResizeObserver)new ResizeObserver(fitLines).observe($('article'))
else window.addEventListener('resize',fitLines)
document.addEventListener('DOMContentLoaded',sync);setInterval(()=>{if(!document.hidden)sync()},60000);document.onvisibilitychange=()=>{if(!document.hidden)sync()}
