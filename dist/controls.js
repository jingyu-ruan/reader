const panels=['stars','recent','calendar','style']
const nav=$('nav')
$('#search kbd').textContent=/Mac|iPhone|iPad/.test(navigator.platform)?'⌘ K':'Ctrl K'
const specs={
 size:['字号',12,40,1],
 weight:['字重',300,600,1,[300,400,500,600]],
 kaiWeight:['字重',300,500,100,[300,400,500]],
 leading:['行高',1.5,2.3,.01,[1.5,1.75,1.95,2.3]],
 measure:['行宽',28,46,1,[28,34,39,46]]
}
function field(k){
 const [label,min,max,step,points]=specs[k]
 const val=prefs[k]
 const input='<input type="number" inputmode="'+(step<1?'decimal':'numeric')+'" aria-label="'+label+'" data-number="'+k+'" step="'+step+'" min="'+min+'" max="'+max+'" value="'+val+'">'
 const reset=btn('default:'+k,svg('RotateCcw',13),'undo','恢复默认'+label)
 const track=points?'<div class="track"><div class="meter"><span class="limit" aria-hidden="true">'+max+'</span><input aria-label="'+label+'滑块" type="range" data-range="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'"><div class="fill">'+input+'<i></i></div></div><div class="ticks">'+points.map(n=>btn('preset:'+k+':'+n,'',n===defaults[k]?'standard':'',label+' '+n).replace('<button','<button style="left:'+100*(n-min)/(max-min)+'%"')).join('')+'</div></div>':''
 return '<div data-field="'+k+'" class="field"><span>'+label+'</span>'+reset+(points?track:'<div class="stepper">'+icon('minus','Minus','缩小')+input+icon('plus','Plus','放大')+'</div>')+'</div>'
}
function settings(){
 const colors=themes.map((t,i)=>btn('theme:'+i,'<i style="background:linear-gradient(135deg,'+t[1]+' 50%,'+t[5]+' 50%)"></i>','palette '+(prefs.theme===i?'chosen':''),t[0])).join('')
 const type=['黑体','宋体','楷体'].map((x,i)=>btn('font:'+i,x,prefs.font===i?'chosen':'')).join('')
 const keys=['size',prefs.font===2?'kaiWeight':'weight','leading','measure']
 dialog('阅读设置','<section class="controls"><div class="colors">'+colors+'</div><div class="opts">'+type+'</div>'+keys.map(field).join('')+'<div class="end">'+btn('reset',svg('RotateCcw',14)+'恢复默认')+'</div></section>')
 refreshSettings()
}
function refreshSettings(){
 const group=$('.opts')
 group.style.setProperty('--index',prefs.font)
 for(const [selector,index] of [['.opts button',prefs.font],['.colors button',prefs.theme]]){
  box.querySelectorAll(selector).forEach((b,i)=>b.classList.toggle('chosen',i===index))
 }
 const weight=prefs.font===2?'kaiWeight':'weight'
 const previous=box.querySelector('[data-field="weight"],[data-field="kaiWeight"]')
 if(previous.dataset.field!==weight){
  previous.outerHTML=field(weight)
  reveal(box.querySelector('[data-field="'+weight+'"] .track'),0,-6,false,240)
 }
 for(const k of ['size',weight,'leading','measure'])paint(k)
 box.querySelectorAll('.opts button,.palette').forEach(b=>b.setAttribute('aria-pressed',b.classList.contains('chosen')))
}
function paint(k){
 const row=$('[data-field="'+k+'"]'), val=prefs[k]
 const range=row.querySelector('[type=range]')
 const number=row.querySelector('[type=number]')
 if(number!==document.activeElement)number.value=val
 row.querySelector('.undo').disabled=val===defaults[k]
 if(!range)return
 range.value=val
 const track=range.closest('.track')
 track.style.setProperty('--ratio',(val-range.min)/(range.max-range.min))
 updateLimit(track)
 row.querySelectorAll('.ticks button').forEach(b=>{
  const match=+b.dataset.act.split(':')[2]===val
  b.classList.toggle('current',match);b.setAttribute('aria-pressed',match)
 })
}
function adjust(k,n){
 const [,min,max,step]=specs[k],p=position()
 prefs[k]=Number(Math.min(max,Math.max(min,Math.round(n/step)*step)).toFixed(2))
 apply();restore(p);paint(k)

}
box.oninput=e=>{
 const t=e.target,k=t.dataset.range
 if(k)adjust(k,+t.value)
 else if(t.dataset.number&&t.validity.valid&&t.value)adjust(t.dataset.number,+t.value)
}
box.onfocusin=e=>{
 const t=e.target,k=t.dataset.number
 if(k){t.dataset.before=prefs[k];t.select()}
}
box.onfocusout=e=>{
 const t=e.target,k=t.dataset.number
 if(!k||!t.isConnected)return
 if(t.value&&Number.isFinite(t.valueAsNumber))adjust(k,t.valueAsNumber)
 t.value=prefs[k]
}
box.onkeydown=e=>{
 const t=e.target,k=t.dataset.number
 if(!k)return
 e.stopPropagation()
 if(e.key==='Escape'){e.preventDefault();t.value=t.dataset.before;t.blur()}
 if(e.key==='Enter'){e.preventDefault();t.blur()}
}
box.ondblclick=e=>{
 const k=e.target.closest('.meter')?.querySelector('[data-range]').dataset.range
 if(k&&!e.target.dataset.number)adjust(k,defaults[k])
}
let held=false,waitPress,repeatPress
box.onpointerdown=e=>{
 const meter=e.target.closest('.meter')
 if(meter&&!e.target.dataset.number&&e.button===0){
  e.preventDefault()
  const r=meter.querySelector('[data-range]'),k=r.dataset.range
  const fill=meter.querySelector('.fill').getBoundingClientRect()
  const rect=meter.getBoundingClientRect()
  const minFill=parseFloat(getComputedStyle(meter).getPropertyValue('--minimum'))
  const offset=Math.abs(e.clientX-fill.right)<24?fill.right-e.clientX:8
  r.focus({preventScroll:true});meter.setPointerCapture(e.pointerId)
  const update=event=>{
   const ratio=(event.clientX+offset-rect.left-minFill)/Math.max(1,rect.width-minFill)
   adjust(k,+r.min+ratio*(r.max-r.min))
  }
  meter.onpointermove=event=>{meter.classList.add('dragging');update(event)}
  meter.onlostpointercapture=()=>{
   meter.classList.remove('dragging');meter.onpointermove=null
   const [,min,max,,points]=specs[k]
   const snap=points.find(n=>Math.abs(n-prefs[k])<(max-min)*.018)
   if(snap!=null)adjust(k,snap)
  }
  update(e);return
 }
 held=false
 const b=e.target.closest('.stepper button')
 if(!b)return
 b.setPointerCapture(e.pointerId)
 waitPress=setTimeout(()=>{
  held=true
  const delta=b.dataset.act==='plus'?1:-1
  adjust('size',prefs.size+delta)
  repeatPress=setInterval(()=>adjust('size',prefs.size+delta),100)
 },380)
}
function stopPress(){clearInterval(repeatPress);clearTimeout(waitPress);setTimeout(()=>held=false,0)}
for(const name of ['pointerup','pointercancel','lostpointercapture'])box.addEventListener(name,stopPress)
window.addEventListener('blur',stopPress)
document.addEventListener('pointerdown',e=>{
 if(!box.open||box.contains(e.target))return
 const trigger=e.target.closest('[data-act]')
 if(!panels.includes(trigger?.dataset.act))box.close()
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
 hint.style.left=Math.max(8,Math.min(x,innerWidth-hint.offsetWidth-8))+'px'
 hint.style.top=(r.bottom+6)+'px'
}
function requestHint(button,instant=false){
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
 },instant||performance.now()<quickUntil?0:350)
}
function leaveHint(){
 clearTimeout(openTimer);clearTimeout(closeTimer);closeTimer=setTimeout(dismissHint,140)
}
document.addEventListener('pointerover',e=>{
 const b=e.target.closest('[data-tip]')
 if(b&&e.pointerType!=='touch')requestHint(b)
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
function updateLimit(track){
 const free=(track.clientWidth-parseFloat(getComputedStyle(track).getPropertyValue('--minimum')))*(1-Number(track.style.getPropertyValue('--ratio')))
 track.style.setProperty('--remaining',Math.max(0,Math.min(1,(free-44)/48)))
}
new ResizeObserver(()=>box.querySelectorAll('.track').forEach(updateLimit)).observe(box)
