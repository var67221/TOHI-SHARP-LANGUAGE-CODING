// TOHI PHYSICS. SI units, positive y points down. Each VM owns its worlds.
function createPhysics(){
  const worlds=new Map(),dt=1/240
  let serial=0
  const ensure=(ok,msg)=>{if(!ok)throw Error('TOHI PHYSICS · '+msg)}
  const finite=(...v)=>ensure(v.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e6),'Expected finite, bounded numbers')
  function get(id){
    ensure(worlds.has(id),'Unknown world')
    return worlds.get(id)
  }
  function body(w,i){
    ensure(Number.isInteger(i)&&i>=0&&i<w.bodies.length,'Invalid body index')
    return w.bodies[i]
  }
  function create(width,height,g,bounce){
    finite(width,height,g,bounce)
    ensure(worlds.size<16&&width>0&&height>0&&bounce>=0&&bounce<=1,'Invalid dimensions, restitution or world limit')
    worlds.set(++serial,{width,height,g,bounce,bodies:[],links:[],elapsed:0,time:0})
    return serial
  }
  function disc(id,x,y,r,m,vx,vy){
    const w=get(id)
    finite(x,y,r,m,vx,vy)
    ensure(w.bodies.length<128&&r>0&&x>=r&&x<=w.width-r&&y>=r&&y<=w.height-r&&(m===0||m>=1e-5),'Invalid disc or body limit')
    const im=m?1/m:0
    return w.bodies.push({x,y,r,m,im,vx:im?vx:0,vy:im?vy:0})-1
  }
  function spring(id,a,b,rest,k,damping){
    const w=get(id)
    finite(rest,k,damping)
    ensure(w.links.length<256&&a!==b&&rest>0&&k>=0&&damping>=0,'Invalid spring or link limit')
    const p=body(w,a),q=body(w,b)
    ensure(k*(p.im+q.im)*dt*dt+2*damping*(p.im+q.im)*dt<3.9,'Spring too stiff for this mass and timestep')
    return w.links.push({p,q,rest,k,damping})-1
  }
  function impulse(id,i,x,y){
    finite(x,y)
    const b=body(get(id),i)
    b.vx+=x*b.im;b.vy+=y*b.im
  }
  function tick(w,dt){
    const a=w.bodies,e=w.bounce
    for(const p of a){
      p.fx=0;p.fy=0
      if(w.drag?.body===p){
        p.fx=p.m*((w.drag.x-p.x)*110-p.vx*15)
        p.fy=p.m*((w.drag.y-p.y)*110-p.vy*15)
      }
    }
    for(const {p,q,rest,k,damping} of w.links){
      const x=q.x-p.x,y=q.y-p.y,d=Math.hypot(x,y)
      if(!d)continue
      const f=(k*(d-rest)+damping*((q.vx-p.vx)*x+(q.vy-p.vy)*y)/d)/d
      p.fx+=x*f;p.fy+=y*f;q.fx-=x*f;q.fy-=y*f
    }
    for(const p of a)if(p.im){
      p.vx+=p.fx*p.im*dt;p.vy+=(w.g+p.fy*p.im)*dt
      p.x+=p.vx*dt;p.y+=p.vy*dt
    }
    for(let pass=0;pass<3;pass++){
      for(let i=0;i<a.length;i++){
        const p=a[i]
        for(let j=i+1;j<a.length;j++){
          const q=a[j],dx=q.x-p.x,dy=q.y-p.y,r=p.r+q.r,m=p.im+q.im
          if(!m||dx*dx+dy*dy>=r*r)continue
          const d=Math.hypot(dx,dy),nx=d?dx/d:1,ny=d?dy/d:0
          const offset=(r-d)/m
          p.x-=nx*offset*p.im;p.y-=ny*offset*p.im;q.x+=nx*offset*q.im;q.y+=ny*offset*q.im
          const vn=(q.vx-p.vx)*nx+(q.vy-p.vy)*ny
          if(vn>=0)continue
          const jn=-(1+e)*vn/m
          p.vx-=jn*nx*p.im;p.vy-=jn*ny*p.im;q.vx+=jn*nx*q.im;q.vy+=jn*ny*q.im
        }
      }
      for(const p of a)if(p.im){
        if(p.x<p.r){p.x=p.r;if(p.vx<0)p.vx*=-e}
        if(p.x>w.width-p.r){p.x=w.width-p.r;if(p.vx>0)p.vx*=-e}
        if(p.y<p.r){p.y=p.r;if(p.vy<0)p.vy*=-e}
        if(p.y>w.height-p.r){p.y=w.height-p.r;if(p.vy>0)p.vy*=-e}
        ensure(Number.isFinite(p.x+p.y+p.vx+p.vy),'Unstable simulation')
      }
    }
    w.time+=dt
  }
  function advance(id,seconds){
    const w=get(id)
    ensure(Number.isFinite(seconds)&&seconds>=0&&seconds<=0.25,'Expected 0 to 0.25 seconds')
    w.elapsed+=seconds
    while(w.elapsed+1e-12>=dt){
      let steps=1
      for(const b of w.bodies)steps=Math.max(steps,Math.min(8,Math.ceil(Math.hypot(b.vx,b.vy)*dt*2/b.r)))
      for(let i=0;i<steps;i++)tick(w,dt/steps)
      w.elapsed-=dt
    }
    return w.time
  }
  function read(id,i){
    const {x,y,vx,vy,r,m}=body(get(id),i)
    return {x,y,vx,vy,r,m}
  }
  return {create,disc,spring,advance,read,get,impulse,
    gravity(id,g){finite(g);get(id).g=g},
    drop:id=>worlds.delete(id)}
}
module.exports = {createPhysics}
