const panels=['stars','recent','calendar','style']
const nav=$('nav')
$('#search kbd').textContent=/Mac|iPhone|iPad/.test(navigator.platform)?'⌘ K':'Ctrl K'
const specs={
 size:['字号',...sizeLimits,1,[14,18,22,26]],
 weight:['字重',300,600,1,[300,400,500,600]],
 leading:['行高',1.5,2.3,.01,[1.5,1.75,1.95,2.3]],
 measure:['行宽',28,46,1,[28,34,39,46]]
}
function field(k){
 const [label,min,max,step,points]=specs[k]
 const val=prefs[k]
 const input='<input type="number" inputmode="'+(step<1?'decimal':'numeric')+'" aria-label="'+label+'" data-number="'+k+'" step="'+step+'" min="'+min+'" max="'+max+'" value="'+val+'">'
 const track='<div class="track"><input aria-label="'+label+'滑块" type="range" data-range="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'"><div class="ticks">'+points.map(n=>btn('preset:'+k+':'+n,'','',label+' '+n).replace('<button','<button style="left:'+100*(n-min)/(max-min)+'%"')).join('')+'</div></div>'
 const name=k==='leading'?btn('autoLeading',label,'automatic','自动行高'):'<span>'+label+'</span>'
 return '<div data-field="'+k+'" class="field">'+name+track+input+'</div>'
}
function showLeadingMode(){
 const button=box.querySelector('.automatic')
 button.setAttribute('aria-pressed',prefs.autoLeading)
 button.title=prefs.autoLeading?'自动行高 · 点击切换为手动':'手动行高 · 点击恢复自动'
}
function settings(){
 const colors=themes.map((t,i)=>btn('theme:'+i,'<i style="background:linear-gradient(135deg,'+t[1]+' 50%,'+t[5]+' 50%)"></i>','palette '+(prefs.theme===i?'chosen':''),t[0])).join('')
 const type=['清爽','书卷'].map((x,i)=>btn('font:'+i,x,prefs.font===i?'chosen':'')).join('')
 const keys=['size','weight','leading','measure']
 dialog('阅读设置','<section class="controls"><div class="colors">'+colors+'</div><div class="opts">'+type+'</div>'+keys.map(field).join('')+'</section>')
 refreshSettings()
}
function refreshSettings(){
 const group=box.querySelector('.opts')
 box.querySelector('.colors').style.setProperty('--palette',prefs.theme)
 group.style.setProperty('--index',prefs.font)
 for(const [selector,index] of [['.opts button',prefs.font],['.colors button',prefs.theme]]){
  box.querySelectorAll(selector).forEach((b,i)=>b.classList.toggle('chosen',i===index))
 }
 showLeadingMode()
 for(const k of Object.keys(specs))paint(k)
 box.querySelectorAll('.opts button,.palette').forEach(b=>b.setAttribute('aria-pressed',b.classList.contains('chosen')))
}
function paint(k){
 const row=box.querySelector('[data-field="'+k+'"]'), val=prefs[k]
 const range=row.querySelector('[type=range]')
 const number=row.querySelector('[type=number]')
 if(number!==document.activeElement)number.value=val
 cancelAnimationFrame(range.frame)
 range.value=val
 range.style.setProperty('--fill',100*(val-range.min)/(range.max-range.min)+'%')
 row.querySelectorAll('.ticks button').forEach(b=>{
  const match=+b.dataset.act.split(':')[2]===val
  b.classList.toggle('current',match);b.setAttribute('aria-pressed',match)
 })
}
// Animate the thumb only for discrete jumps. Dragging always follows the pointer.
function tweenThumb(range,from,to){
 const started=performance.now()
 function frame(now){
  if(!range.isConnected)return
  const t=Math.min(1,(now-started)/180)
  range.value=from+(to-from)*(1-(1-t)**3)
  range.style.setProperty('--fill',100*(range.value-range.min)/(range.max-range.min)+'%')
  if(t<1)range.frame=requestAnimationFrame(frame)
 }
 range.frame=requestAnimationFrame(frame)
}
function adjust(k,n,animate=false){
 const range=$('[data-range="'+k+'"]')
 if(range)cancelAnimationFrame(range.frame)
 const before=prefs[k]
 const [,min,max,step]=specs[k],p=position()
 prefs[k]=Number(Math.min(max,Math.max(min,Math.round(n/step)*step)).toFixed(2))
 if(k==='leading'){
  prefs.autoLeading=false
  showLeadingMode()
 }
 apply();settleReading(p);paint(k)
 if(animate&&range&&!reduced.matches&&before!==prefs[k])tweenThumb(range,before,prefs[k])
}
box.oninput=e=>{
 const t=e.target,k=t.dataset.range
 if(k){
  let v=+t.value
  const [,min,max,,points]=specs[k]
  if(t.matches(':active'))v=points.find(n=>Math.abs(n-v)<(max-min)*.018)??v
  adjust(k,v)
 }else if(t.dataset.number&&t.validity.valid&&t.value)adjust(t.dataset.number,+t.value)
}
box.onfocusin=e=>{
 const t=e.target,k=t.dataset.number
 if(k){t.dataset.before=prefs[k];t.dataset.wasAuto=prefs.autoLeading;t.select()}
}
box.onfocusout=e=>{
 const t=e.target,k=t.dataset.number
 if(!k||!t.isConnected)return
 if(t.value&&Number.isFinite(t.valueAsNumber)&&t.valueAsNumber!==prefs[k])adjust(k,t.valueAsNumber)
 t.value=prefs[k]
}
box.onkeydown=e=>{
 const t=e.target,k=t.dataset.number
 if(!k)return
 e.stopPropagation()
 if(e.key==='Escape'){
  e.preventDefault()
  t.value=t.dataset.before
  t.blur()
  if(k==='leading'&&t.dataset.wasAuto==='true'&&!prefs.autoLeading){
   const anchor=position()
   prefs.autoLeading=true;apply();settleReading(anchor);refreshSettings()
  }
 }
 if(e.key==='Enter'){e.preventDefault();t.blur()}
}
box.addEventListener('pointerdown',e=>{
 previewOnly=false
 clearPanelTimers()
 if(e.target.dataset.range)cancelAnimationFrame(e.target.frame)
})
document.addEventListener('pointerdown',e=>{
 if(!box.open||box.contains(e.target))return
 const trigger=e.target.closest('[data-act]')
 if(!panels.includes(trigger?.dataset.act))dismissPanel()
},true)
nav.onpointerover=e=>{
 const b=e.target.closest('button')
 if(!b)return
 nav.style.setProperty('--x',b.offsetLeft+'px')
 nav.style.setProperty('--w',b.offsetWidth+'px')
}
const note=document.createElement('div')
note.id='previewNote';note.hidden=true;note.setAttribute('aria-label','脚注');note.setAttribute('role','region')
body.append(note)
let hideTimer,showTimer,noteLink
function hideNote(){
 clearTimeout(hideTimer);clearTimeout(showTimer)
 note.hidden=true;noteLink=null
}
function delayHide(){clearTimeout(showTimer);hideTimer=setTimeout(hideNote,250)}
function preview(link){
 const target=document.getElementById(link.hash.slice(1))
 if(!target)return
 clearTimeout(hideTimer);noteLink=link
 note.innerHTML=target.innerHTML
 note.querySelectorAll('[href^="#ref-"]').forEach(a=>a.remove())
 note.append(btn('gotoNote','查看脚注'))
 note.hidden=false
 const r=link.getBoundingClientRect()
 note.style.left=Math.max(10,Math.min(innerWidth-note.offsetWidth-10,r.left-20))+'px'
 note.style.top=(r.bottom+note.offsetHeight+12<innerHeight?r.bottom+6:Math.max(10,r.top-note.offsetHeight-6))+'px'
}
note.onpointerenter=()=>clearTimeout(hideTimer)
note.onpointerleave=delayHide
note.onfocusin=()=>clearTimeout(hideTimer)
note.onclick=e=>{
 if(e.target.closest('button')){
  const target=document.getElementById(noteLink.hash.slice(1))
  hideNote();jump(target)
 }
}
main.addEventListener('pointerover',e=>{
 const link=e.target.closest('sup a[href^="#note-"]')
 if(!link||e.pointerType==='touch')return
 clearTimeout(hideTimer);clearTimeout(showTimer)
 showTimer=setTimeout(()=>preview(link),180)
})
main.addEventListener('pointerout',e=>{if(e.target.closest('sup a[href^="#note-"]'))delayHide()})
document.addEventListener('pointerdown',e=>{if(!note.contains(e.target)&&!e.target.closest('sup a'))hideNote()})
main.addEventListener('click',e=>{
 const link=e.target.closest('sup a[href^="#note-"]')
 if(!link)return
 if(e.pointerType==='touch'||(mobile.matches&&e.detail)){
  e.preventDefault();e.stopPropagation()
  if(link===noteLink)hideNote();else preview(link)
 }else hideNote()
},true)
window.addEventListener('resize',hideNote)

// A body-level tooltip keeps both toolbars independent of local stacking contexts.
const hint=document.createElement('div')
hint.id='shortcutHint';hint.setAttribute('role','tooltip');hint.hidden=true
body.append(hint)
let trigger,openTimer,closeTimer,quickUntil=0
function dismissHint(){
 clearTimeout(openTimer);clearTimeout(closeTimer)
 if(!hint.hidden)quickUntil=performance.now()+450
 trigger?.removeAttribute('aria-describedby')
 trigger=null;hint.hidden=true
}
function positionHint(){
 if(!trigger||hint.hidden)return
 const r=trigger.getBoundingClientRect()
 const x=r.left+(r.width-hint.offsetWidth)/2
 const snap=v=>windowsUI?Math.round(v*devicePixelRatio)/devicePixelRatio:v
 hint.style.left=snap(Math.max(8,Math.min(x,innerWidth-hint.offsetWidth-8)))+'px'
 hint.style.top=snap(r.bottom+6)+'px'
}
function requestHint(button,instant=false){
 if(body.classList.contains('showKeys'))return
 if(button===trigger){clearTimeout(closeTimer);return}
 dismissHint()
 if(button.getAttribute('aria-expanded')==='true')return
 trigger=button
 openTimer=setTimeout(()=>{
  if(!button.isConnected||button.closest('[inert]'))return dismissHint()
  const cap=document.createElement('kbd')
  cap.textContent=button.dataset.tip
  hint.replaceChildren(button.getAttribute('aria-label'),cap)
  button.setAttribute('aria-describedby',hint.id)
  hint.hidden=false;positionHint()
 },instant||performance.now()<quickUntil?0:260)
}
function leaveHint(){
 clearTimeout(openTimer);clearTimeout(closeTimer);closeTimer=setTimeout(dismissHint,120)
}
document.addEventListener('pointerover',e=>{
 const b=e.target.closest('[data-tip]')
 if(b&&e.pointerType!=='touch'&&!panels.includes(b.dataset.act))requestHint(b)
})
document.addEventListener('pointerout',e=>{
 if(trigger&&trigger.contains(e.target)&&!trigger.contains(e.relatedTarget))leaveHint()
})
hint.onpointerenter=()=>clearTimeout(closeTimer)
hint.onpointerleave=leaveHint
document.addEventListener('focusin',e=>{
 if(e.target.matches('[data-tip]:focus-visible'))requestHint(e.target,true)
})
document.addEventListener('focusout',e=>{if(e.target===trigger)dismissHint()})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!hint.hidden){e.preventDefault();e.stopImmediatePropagation();dismissHint()}
},true)
document.addEventListener('pointerdown',dismissHint,true)
window.addEventListener('blur',dismissHint)
window.addEventListener('resize',positionHint)
main.addEventListener('scroll',dismissHint)

// A preview belongs to its trigger and its flyout. Explicit clicks take priority.
const hoverMs={open:260,leave:220,diagonal:95}
let previewOnly=false,showPanelTimer,hidePanelTimer
let sample=null,waitingFor=null
function clearPanelTimers(){
 waitingFor=null
 clearTimeout(showPanelTimer)
 clearTimeout(hidePanelTimer)
}
function cancelPreview(){
 clearPanelTimers()
 if(previewOnly)dismissPanel()
}
function leavePreview(){
 clearPanelTimers()
 if(previewOnly)hidePanelTimer=setTimeout(cancelPreview,hoverMs.leave)
}
// Project the pointer's recent direction onto the top of the open panel.
// Only delay a neighbouring trigger while the pointer heads into this panel.
function approachesPanel(point,now){
 if(!sample||now-sample.time>110)return false
 const dy=point.clientY-sample.y
 if(dy<2)return false
 const r=box.getBoundingClientRect()
 if(r.width<=0||point.clientY>r.top+5)return false
 const projected=point.clientX+(r.top-point.clientY)*(point.clientX-sample.x)/dy
 return projected>=r.left-10&&projected<=r.right+10
}
function openWhenReady(button,delay){
 clearTimeout(showPanelTimer)
 showPanelTimer=setTimeout(()=>{
  waitingFor=null
  if(!button.isConnected||button.closest('[inert]')||box.open&&!previewOnly)return
  action(button.dataset.act,button,true)
 },delay)
}
document.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse')return
 const now=performance.now()
 if(waitingFor&&waitingFor.contains(e.target)&&sample){
  if(approachesPanel(e,now))openWhenReady(waitingFor,hoverMs.diagonal)
  else if(e.clientY<sample.y||Math.abs(e.clientX-sample.x)>5)openWhenReady(waitingFor,0)
 }
 if(!sample||now-sample.time>=18)sample={x:e.clientX,y:e.clientY,time:now}
})
function hoverPanel(e){
 if(e.pointerType!=='mouse'||e.buttons||!cur||body.classList.contains('showKeys'))return
 const b=e.target.closest('[aria-controls="box"]')
 if(!b||b.contains(e.relatedTarget)||box.open&&!previewOnly)return
 clearPanelTimers()
 dismissHint()
 if(box.open&&origin===b)return
 const warm=previewOnly&&origin?.parentElement===b.parentElement
 if(previewOnly&&!warm)cancelPreview()
 if(warm&&approachesPanel(e,performance.now()))waitingFor=b
 openWhenReady(b,waitingFor?hoverMs.diagonal:warm?0:hoverMs.open)
}
document.addEventListener('pointerover',hoverPanel)
document.addEventListener('pointerout',e=>{
 const b=e.target.closest('[aria-controls="box"]')
 if(b&&!b.contains(e.relatedTarget))leavePreview()
})
box.addEventListener('pointerenter',clearPanelTimers)
box.addEventListener('pointerleave',leavePreview)
box.addEventListener('focusin',()=>{previewOnly=false;clearPanelTimers()})
document.addEventListener('pointerdown',clearPanelTimers,true)
document.addEventListener('keydown',e=>{
 clearPanelTimers()
 if(e.key==='Escape'&&previewOnly){
  e.preventDefault();e.stopImmediatePropagation();cancelPreview()
 }else if(previewOnly&&e.key!=='Tab')cancelPreview()
},true)
window.addEventListener('blur',cancelPreview)
window.addEventListener('resize',cancelPreview)
main.addEventListener('scroll',cancelPreview)
list.addEventListener('scroll',cancelPreview)
