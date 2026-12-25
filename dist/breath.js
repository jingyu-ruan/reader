// Two pixels change tone over 20 seconds. Keep the original for reduced motion.
;(() => {
 const icon = document.querySelector('link[rel="icon"]')
 if (!icon || !window.matchMedia) return
 const still = icon.href
 const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
 const frames = [still, 'wheat-a1.svg', 'wheat-a2.svg', 'wheat-a1.svg',
                 still, 'wheat-b1.svg', 'wheat-b2.svg', 'wheat-b1.svg']
 let timer, index = 0
 function resume() {
   clearInterval(timer)
   if (reduced.matches) {
     icon.href = still
     index = 0
   } else if (!document.hidden) {
     timer = setInterval(() => {
       index = (index + 1) % frames.length
       icon.href = frames[index]
     }, 5000)
   }
 }
 document.addEventListener('visibilitychange', resume)
 reduced.addEventListener?.('change', resume)
 resume()
})()
