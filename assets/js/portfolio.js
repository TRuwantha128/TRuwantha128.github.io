/* Visitors who ask their OS for less motion get a still page: the canvas is
   painted once instead of every frame, the headline stops retyping itself and
   the reveal sections are handed over straight away. The matching media query
   at the end of assets/css/portfolio.css stops the decorative loops. */
const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ─── NEURAL NETWORK CANVAS ─── */
const canvas = document.getElementById('neural-canvas');
const ctx = canvas.getContext('2d');
let W, H, nodes = [], mouse = {x: -999, y: -999};

function resize(){W=canvas.width=window.innerWidth;H=canvas.height=window.innerHeight}
resize();
window.addEventListener('resize', function(){
  resize();
  /* Resizing the canvas clears it, and with no loop running nothing would
     put the network back. */
  if(RM) draw();
});

function mkNode(){
  return {
    x: Math.random()*W, y: Math.random()*H,
    vx: (Math.random()-0.5)*0.4, vy: (Math.random()-0.5)*0.4,
    r: Math.random()*2+1
  };
}
for(let i=0;i<70;i++) nodes.push(mkNode());

if(!RM) window.addEventListener('mousemove', e=>{mouse.x=e.clientX;mouse.y=e.clientY});

function draw(){
  ctx.clearRect(0,0,W,H);
  const MAX=120;

  nodes.forEach(n=>{
    n.x+=n.vx; n.y+=n.vy;
    if(n.x<0||n.x>W) n.vx*=-1;
    if(n.y<0||n.y>H) n.vy*=-1;

    // mouse pull
    const dx=mouse.x-n.x, dy=mouse.y-n.y, dm=Math.sqrt(dx*dx+dy*dy);
    if(dm<200){n.x+=dx*0.002;n.y+=dy*0.002}

    ctx.beginPath();
    ctx.arc(n.x,n.y,n.r,0,Math.PI*2);
    ctx.fillStyle='rgba(0,212,255,0.6)';
    ctx.fill();
  });

  for(let i=0;i<nodes.length;i++){
    for(let j=i+1;j<nodes.length;j++){
      const dx=nodes[i].x-nodes[j].x, dy=nodes[i].y-nodes[j].y;
      const d=Math.sqrt(dx*dx+dy*dy);
      if(d<MAX){
        ctx.beginPath();
        ctx.moveTo(nodes[i].x,nodes[i].y);
        ctx.lineTo(nodes[j].x,nodes[j].y);
        const a=(1-d/MAX)*0.4;
        ctx.strokeStyle=`rgba(0,212,255,${a})`;
        ctx.lineWidth=0.5;
        ctx.stroke();
      }
    }
  }
  if(!RM) requestAnimationFrame(draw);
}
draw();

/* ─── TYPEWRITER ─── */
const phrases = [
  'Mobile Developer',
  'Flutter Engineer',
  'Web Developer',
  'JS Craftsman',
  'Aspiring BA',
  'B.Sc. (Hons) Computer Science',
];
let pi=0, ci=0, deleting=false, typedEl=document.querySelector('.typed-text');
/* The markup carries the first role so the line is not blank without
   scripting; clear it before typing it back out. */
if(!RM) typedEl.textContent='';
function type(){
  const phrase=phrases[pi];
  if(!deleting){
    typedEl.textContent=phrase.slice(0,++ci);
    if(ci===phrase.length){deleting=true;setTimeout(type,1800);return}
    setTimeout(type,85);
  } else {
    typedEl.textContent=phrase.slice(0,--ci);
    if(ci===0){deleting=false;pi=(pi+1)%phrases.length;setTimeout(type,400);return}
    setTimeout(type,45);
  }
}
/* The loop never ends, so under reduced motion show the first role outright
   rather than cycling the six for as long as the tab is open. */
if(RM) typedEl.textContent = phrases[0];
else type();

/* ─── SCROLL REVEAL ─── */
const reveals=document.querySelectorAll('.reveal');
if('IntersectionObserver' in window && !RM){
  const obs=new IntersectionObserver(es=>{
    es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');obs.unobserve(e.target)}});
  },{threshold:0.12});
  reveals.forEach(r=>obs.observe(r));
} else {
  /* No observer, or no appetite for the transition: show them all now. */
  reveals.forEach(r=>r.classList.add('visible'));
}
