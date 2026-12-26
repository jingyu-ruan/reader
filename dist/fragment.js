// 断章
;(() => {
 const dice=$('nav [data-act=random]')
 const sheet=document.createElement('dialog')
 sheet.id='fragment'
 sheet.setAttribute('aria-label','随机一句')
 sheet.innerHTML='<div aria-live="polite" aria-atomic="true"><button type="button"><span class="sentence"></span><span class="credit"><time></time><span></span></span></button></div>'
 document.body.append(sheet)
 const line=sheet.querySelector('.sentence'), source=sheet.querySelector('button'), credit=sheet.querySelector('.credit')
 // The enlarged line has its own width. Never overwrite the article's leading.
 function fitFragment(){
  if(!sheet.open||!line.clientWidth)return
  if(prefs.autoLeading)line.style.lineHeight=columnLeading(line)
  else line.style.removeProperty('line-height')
 }
 if(window.ResizeObserver)new ResizeObserver(fitFragment).observe(line)
 else window.addEventListener('resize',fitFragment)
 function present(){
  sheet.showModal()
  fitFragment()
 }
 const segmenter=new Intl.Segmenter('zh',{granularity:'sentence'})
 const cache=new WeakMap()
 function sentences(d){
  if(cache.has(d))return cache.get(d)
  const root=document.createElement('div'),items=[]
  root.innerHTML=renderBody(d.body)
  root.querySelectorAll('.notes,sup').forEach(n=>n.remove())
  root.querySelectorAll('p').forEach((p,index)=>{
   if(p.querySelector('a,code,img')||p.closest('blockquote,table'))return
   for(const {segment,index:offset} of segmenter.segment(p.textContent)){
    const text=segment.trim()
    if(text.length<5||text.length>96||/https?:|www\.|[\n#`]|\[\^/i.test(text))continue
    if(!/[。！？!?…][”’）】」』]*$/u.test(text)||!/[\p{L}]/u.test(text))continue
    if(['“”','（）','‘’'].some(([a,b])=>text.includes(a)!==text.includes(b)))continue
    items.push({d,index,text,offset:offset+segment.indexOf(text)})
   }
  })
  cache.set(d,items)
  return items
 }
 let trail=[],pos=-1,closing=false
 const recentLines=[]
 function draw(){
  const available=docs.filter(d=>!d.tab).flatMap(sentences)
  const unique=[...new Map(available.map(s=>[s.text,s])).values()]
  if(!unique.length)return
  while(recentLines.length>=unique.length)recentLines.shift()
  const options=unique.filter(s=>!recentLines.includes(s.text))
  const item=options[Math.floor(Math.random()*options.length)]
  recentLines.push(item.text)
  if(recentLines.length>40)recentLines.shift()
  return item
 }
 function show(delta){
  if(closing||pos+delta<0)return
  if(pos+delta===trail.length){
   const item=draw()
   if(!item)return
   trail.push(item)
  }
  pos+=delta
  const {d,text}=trail[pos]
  line.textContent=text
  keepPhrases(line)
  credit.firstChild.dateTime=d.date
  credit.firstChild.textContent=d.date.replaceAll('-','/')
  credit.lastChild.textContent=d.title
  source.setAttribute('aria-label',text+' 阅读原文 '+d.date+' '+d.title)
  if(!reduced.matches)sheet.firstChild.animate([{opacity:0,filter:'blur(4px)'},{opacity:1,filter:'blur(0)'}],{duration:250,delay:pos===0?110:0,fill:'backwards',easing:'ease-out'})
  return true
 }
 function open(fromHold=false){
  if(sheet.open||closing||!cur)return
  trail=[];pos=-1
  if(!show(1))return
  dismissPanel();dismissHint();releaseKeys()
  if(document.activeElement===q)q.blur()
  // Long press gives the dice pointer focus. Avoid restoring it as keyboard focus on Esc.
  if(fromHold) dice.blur()
  history.pushState({fragment:true},'',location.href)
  present()
  sheet.focus({preventScroll:true})
 }
 let selected
 function exit(go=false){
  if(closing||!sheet.open)return
  closing=true
  selected=go?trail[pos]:null
  history.back()
 }
 window.addEventListener('popstate',()=>{
  if(sheet.open){
   sheet.close()
   closing=false
   if(selected){const item=selected;selected=null;locate(item)}
  }else if(history.state?.fragment&&trail.length)present()
 })
 if(history.state?.fragment)history.replaceState(null,'')
 function locate({d,index,text,offset}){
  q.value='';clearMatches()
  read(docs.find(x=>x.path===d.path)||d)
  cancelAnimationFrame(anchorFrame);reflowTicket++
  const paragraphs=[...document.querySelectorAll('.prose p')].filter(p=>!p.closest('.notes'))
  const p=paragraphs[index]
  if(!p)return
  const walker=document.createTreeWalker(p,NodeFilter.SHOW_TEXT),nodes=[]
  let plain=''
  while(walker.nextNode()){
   const node=walker.currentNode
   if(node.parentElement.closest('sup'))continue
   nodes.push({node,start:plain.length});plain+=node.data
  }
  const start=plain.startsWith(text,offset)?offset:plain.indexOf(text),end=start+text.length
  if(start<0){p.scrollIntoView({block:'center'});return}
  const a=nodes.findLast(n=>n.start<=start),b=nodes.findLast(n=>n.start<end)
  const range=new Range()
  range.setStart(a.node,start-a.start);range.setEnd(b.node,end-b.start)
  const rect=range.getBoundingClientRect()
  main.scrollTop+=rect.top+rect.height/2-main.getBoundingClientRect().top-main.clientHeight/2
  if(CSS.highlights){
   const highlight=new Highlight(range)
   CSS.highlights.set('excerpt',highlight)
   setTimeout(()=>{if(CSS.highlights.get('excerpt')===highlight)CSS.highlights.delete('excerpt')},2000)
  }else if(!reduced.matches)p.animate([{background:'var(--tint)'},{background:'transparent'}],1800)
 }
 sheet.oncancel=e=>{e.preventDefault();exit()}
 window.addEventListener('keydown',e=>{
  if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return
  const shortcut=e.shiftKey&&e.key.toLowerCase()==='r'
  if(!sheet.open){
   if(!cur||e.repeat)return
   if(e.target===q&&e.key==='Enter'&&q.value.trim()==='。'){
    q.value='';q.oninput()
   }else if(!shortcut||e.target.closest('input,textarea,select,[contenteditable]'))return
   e.preventDefault();e.stopImmediatePropagation();open();return
  }
  e.stopImmediatePropagation()
  if(e.key==='Tab')return
  e.preventDefault()
  if(e.repeat)return
  if(e.key==='Escape'||shortcut)exit()
  else if(e.key==='Enter')exit(true)
  else if(e.key==='ArrowLeft'||e.key==='ArrowUp')show(-1)
  else if([' ','ArrowRight','ArrowDown'].includes(e.key))show(1)
 },true)
 let wheelAt=0,touch,ignoreUntil=0
 sheet.onwheel=e=>{
  if(sheet.scrollHeight>sheet.clientHeight||e.ctrlKey)return
  e.preventDefault()
  if(Math.abs(e.deltaY)<4)return
  const now=performance.now()
  if(now-wheelAt>280)show(Math.sign(e.deltaY))
  wheelAt=now
 }
 sheet.ontouchstart=e=>{touch=e.touches.length===1?e.touches[0]:null}
 sheet.ontouchend=e=>{
  if(!touch||sheet.scrollHeight>sheet.clientHeight)return
  const dy=touch.clientY-e.changedTouches[0].clientY
  if(Math.abs(dy)>45){ignoreUntil=performance.now()+400;show(Math.sign(dy))}
  touch=null
 }
 sheet.onclick=e=>{
  if(performance.now()<ignoreUntil)return
  if(getSelection().toString())return
  if(source.contains(e.target))exit(true)
  else show(1)
 }
 // Collision study I, 160%. Keep the same 51 samples and 38% contact point.
 const holdMs=500
 const symbol=dice.querySelector('svg')
 const pieces=[...symbol.children]
 const group=(...parts)=>{
  const g=document.createElementNS(symbol.namespaceURI,'g')
  g.append(...parts);symbol.append(g)
  return g
 }
 const edge=document.createElementNS(symbol.namespaceURI,'path')
 edge.setAttribute('d','M10 6l-1.5 1.5q-1.2 1.2 0 2.4l4.85 5q1.45 1.45 2.8 0l1.77-.9')
 edge.setAttribute('opacity','0')
 const back=group(pieces[1],pieces[4],pieces[5],edge)
 const front=group(pieces[0],pieces[2],pieces[3])
 pieces[0].style.fill='var(--paper)'
 const collision=[back,front].map((target,j)=>{
  const frames=Array.from({length:51},(_,n)=>{
   const t=n/50
   const pull=t<.38?Math.sin(Math.PI*t/.38):.38*Math.sin(Math.PI*(t-.38)/.62)
   const shift=(j?-1:1)*1.6*pull
   return {transform:'translate('+2.4*shift+'px,'+(-1.6*shift)+'px) rotate('+15*shift+'deg)'}
  })
  return {target,frames}
 })
 collision.push({target:edge,frames:[{opacity:0},{opacity:1,offset:.17},{opacity:1,offset:.8},{opacity:0}]})
 let running=[]
 let timer,down,held=false
 function cancel(){
  clearTimeout(timer);down=null;dice.classList.remove('holding')
  for(const animation of running)animation.cancel()
  running=[]
 }
 dice.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary||!cur)return
  cancel();held=false;down=e
  dice.setPointerCapture(e.pointerId)
  dice.classList.add('holding')
  if(!reduced.matches)running=collision.map(({target,frames})=>target.animate(frames,holdMs))
  dismissHint()
  timer=setTimeout(()=>{held=true;cancel();open(true)},holdMs)
 }
 dice.onpointermove=e=>{
  if(down&&Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)>12)cancel()
 }
 dice.onpointerup=dice.onpointercancel=dice.onlostpointercapture=cancel
 window.addEventListener('blur',cancel)
 dice.oncontextmenu=e=>{if(down||held)e.preventDefault()}
 dice.addEventListener('click',e=>{
  if(held&&e.detail){e.preventDefault();e.stopImmediatePropagation()}
  held=false
 },true)
})()
