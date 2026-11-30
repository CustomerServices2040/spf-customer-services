/* Progressive visual enhancement. The original SVG/image is always the fallback. */
(() => {
 'use strict';
 const base=document.currentScript.src;
 function mount(root,forum){
  const media=matchMedia('(prefers-reduced-motion: reduce)'),small=matchMedia('(max-width: 767px)');
  const target=root.querySelector(forum?'.bw-cartography':'.bw-dial');
  if(!target)return {destroy(){}};
  let disposed=false,unavailable=false,paused=false,renderer=null,material=null,geometry=null,raf=0,visible=true,three=null,observer=null;
  let last=0,start=0,until=0,slow=0,measured=0,previous=0,loaded=false;
  const point={x:9,y:9},smooth={x:9,y:9};
  const canvas=document.createElement('canvas');canvas.className='bw-particles';canvas.setAttribute('aria-hidden','true');
  const control=document.createElement('button');control.className='bw-motion-toggle';control.type='button';control.textContent='تثبيت المشهد';control.setAttribute('aria-pressed','false');
  const hint=document.createElement('p');hint.className='bw-interaction-hint';hint.textContent=forum?'حرك المؤشر لاستكشاف امتداد الأثر':'حرك المؤشر حول البوصلة';
  root.querySelector('figure').append(hint);root.querySelector('.bw-brand').after(control);
  const weak=()=>small.matches||navigator.connection?.saveData||(navigator.deviceMemory&&navigator.deviceMemory<=4)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=2);
  const allowed=()=>!disposed&&!unavailable&&!paused&&!weak()&&!media.matches&&root.dataset.motion!=='off'&&!document.hidden&&visible;
  function stop(){cancelAnimationFrame(raf);raf=0;if(renderer)canvas.hidden=true;root.classList.remove('bw-blueprint-active');}
  function sync(){const can=allowed();control.hidden=unavailable||weak()||media.matches||root.dataset.motion==='off';hint.hidden=!can;control.textContent=paused?'تفعيل التفاعل':'تثبيت المشهد';control.setAttribute('aria-pressed',String(paused));if(!can)stop();else if(forum)root.classList.add('bw-blueprint-active');else if(loaded)wake();}
  control.onclick=()=>{paused=!paused;sync();};
  let reveal=null;
  if(forum){
   reveal=document.createElement('div');reveal.className='bw-blueprint';reveal.setAttribute('aria-hidden','true');
   const artwork=target.querySelector('svg').cloneNode(true);artwork.querySelectorAll('defs,g').forEach(e=>e.remove());artwork.querySelector('image')?.removeAttribute('filter');reveal.append(artwork);target.append(reveal);
  }
  function move(e){if(!allowed())return;const b=target.getBoundingClientRect();const x=(e.clientX-b.left)/b.width,y=(e.clientY-b.top)/b.height;if(forum){target.style.setProperty('--reveal-x',x*100+'%');target.style.setProperty('--reveal-y',y*100+'%');root.classList.add('bw-revealing');}else{point.x=(x-.5)*2.4;point.y=(.5-y)*2.4;wake();}}
  function leave(){point.x=point.y=9;root.classList.remove('bw-revealing');if(!forum&&allowed())wake();}
  target.addEventListener('pointermove',move,{passive:true});target.addEventListener('pointerleave',leave);
  function wake(){if(!allowed()||!renderer)return;canvas.hidden=false;until=performance.now()+1800;if(!raf){previous=0;raf=requestAnimationFrame(frame);}}
  function frame(now){raf=0;if(!allowed()||!renderer)return;if(now-last<30){raf=requestAnimationFrame(frame);return;}const delta=previous?now-previous:33;previous=now;last=now;
   if(measured<70){measured++;if(delta>70)slow++;if(measured===70&&slow>24){paused=true;sync();return;}}
   const damping=1-Math.exp(-Math.min(delta,100)/115);smooth.x+=(point.x-smooth.x)*damping;smooth.y+=(point.y-smooth.y)*damping;material.uniforms.uPointer.value.set(smooth.x,smooth.y);material.uniforms.uTime.value=(now-start)*.001;renderer.render(three.scene,three.camera);if(now<until)raf=requestAnimationFrame(frame);
  }
  async function init(){if(forum||weak()||media.matches||root.dataset.motion==='off')return;
   try{
    const T=await import(new URL('vendor/three.module.min.js',base).href);if(disposed||!allowed())return;
    renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:false,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0x000000,0);
    const scene=new T.Scene(),camera=new T.OrthographicCamera(-1.2,1.2,1.2,-1.2,.1,10);camera.position.z=3;
    // Golden bearings: rings, compass spokes and a slender north/south needle.
    const points=[];
    for(let i=0;i<6400;i++){const a=i*2.3999632297;let r;if(i<3900)r=.72+((i%7)/7)*.24;else if(i<5300)r=.12+((i%167)/167)*.53;else r=((i%233)/233)*.8;let x=Math.cos(a)*r,y=Math.sin(a)*r;if(i>=5300){x*=.13;y=(i%2?1:-1)*r;}points.push(x,y,(i%13)*.002);}
    geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
    material=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uPointer:{value:new T.Vector2(9,9)},uTime:{value:0},uPixel:{value:Math.min(devicePixelRatio,1.5)}},vertexShader:`uniform vec2 uPointer;uniform float uTime;uniform float uPixel;varying float glow;void main(){vec3 p=position;vec2 d=p.xy-uPointer;float distanceToPointer=length(d);float influence=exp(-distanceToPointer*distanceToPointer*19.0);p.xy+=normalize(d+vec2(.001))*influence*.17;glow=.28+influence*.72;gl_PointSize=(1.0+influence*1.8)*uPixel;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}`,fragmentShader:`varying float glow;void main(){float d=length(gl_PointCoord-vec2(.5));if(d>.5)discard;gl_FragColor=vec4(1.0,.81,.44,glow*(1.0-smoothstep(.2,.5,d)));}`});
    scene.add(new T.Points(geometry,material));three={scene,camera};target.append(canvas);loaded=true;start=performance.now();
    const resize=()=>{if(disposed||!renderer)return;const b=target.getBoundingClientRect();renderer.setSize(Math.max(1,b.width),Math.max(1,b.height),false);wake();};observer=new ResizeObserver(resize);observer.observe(target);resize();
    canvas.addEventListener('webglcontextlost',lost);
   }catch{unavailable=true;paused=true;stop();control.hidden=true;hint.hidden=true;renderer?.dispose();renderer=null;}
  }
  function lost(e){e.preventDefault();unavailable=true;paused=true;sync();control.hidden=true;}
  const intersection=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();});intersection.observe(target);
  const mutation=new MutationObserver(sync);mutation.observe(root,{attributes:true,attributeFilter:['data-motion']});
  media.addEventListener('change',sync);small.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);
  sync();init();
  return {destroy(){disposed=true;stop();observer?.disconnect();intersection.disconnect();mutation.disconnect();media.removeEventListener('change',sync);small.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync);target.removeEventListener('pointermove',move);target.removeEventListener('pointerleave',leave);canvas.removeEventListener('webglcontextlost',lost);geometry?.dispose();material?.dispose();renderer?.dispose();canvas.remove();control.remove();hint.remove();reveal?.remove();}};
 }
 window.BusolaSignatureFX={mount};
})();
