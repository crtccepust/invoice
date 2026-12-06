/* Animated particle network behind the sign-in screen (canvas). Runs only while the sign-in page is visible. */
const Particles=(()=>{
  let cv,cx,W=0,H=0,dpr=1,P=[],running=false,bound=false;const mouse={x:-999,y:-999};
  const inApp=()=>{const c=document.body.classList;return c.contains?c.contains('in'):false};
  const reduce=()=>!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function size(){if(!cv||!cv.clientWidth)return;dpr=Math.min(window.devicePixelRatio||1,2);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*dpr;cv.height=H*dpr;cx.setTransform(dpr,0,0,dpr,0,0);
    const n=Math.round(Math.min(110,W*H/14000));P=[];for(let i=0;i<n;i++)P.push({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.5,vy:(Math.random()-.5)*.5})}
  function frame(){
    if(!running||inApp()||document.hidden||cv.isConnected===false){running=false;return}
    const rd=reduce();cx.fillStyle='#070b1c';cx.fillRect(0,0,W,H);
    const g=cx.createRadialGradient(W/2,H/2,0,W/2,H/2,Math.max(W,H)/1.2);g.addColorStop(0,'rgba(60,90,255,.22)');g.addColorStop(1,'rgba(0,0,0,0)');cx.fillStyle=g;cx.fillRect(0,0,W,H);
    for(let i=0;i<P.length;i++){const p=P[i];
      if(!rd){p.x+=p.vx;p.y+=p.vy}
      if(p.x<0||p.x>W)p.vx*=-1;if(p.y<0||p.y>H)p.vy*=-1;
      const dx=mouse.x-p.x,dy=mouse.y-p.y;if(!rd&&Math.hypot(dx,dy)<160){p.x+=dx*.006;p.y+=dy*.006}
      for(let j=i+1;j<P.length;j++){const q=P[j],l=Math.hypot(p.x-q.x,p.y-q.y);
        if(l<130){cx.strokeStyle='rgba(120,170,255,'+(1-l/130)*.5+')';cx.lineWidth=1;cx.beginPath();cx.moveTo(p.x,p.y);cx.lineTo(q.x,q.y);cx.stroke()}}
      cx.fillStyle='rgba(190,215,255,.9)';cx.beginPath();cx.arc(p.x,p.y,1.8,0,6.283);cx.fill()}
    if(rd)running=false;else requestAnimationFrame(frame)}
  function start(){const c=document.querySelector('#net');if(!c||!c.getContext||running||inApp())return;cv=c;cx=cv.getContext('2d');size();
    if(!bound){bound=true;window.addEventListener('resize',()=>size());window.addEventListener('pointermove',e=>{mouse.x=e.clientX;mouse.y=e.clientY},{passive:true});
      document.addEventListener('visibilitychange',()=>{if(!document.hidden)start()})}
    running=true;frame()}
  return{start};
})();
const startParticles=()=>Particles.start();
