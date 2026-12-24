// Слюна: тягучие нити (верле), капли, лужицы. Всё от движения костей, к клипам не привязано.
import * as T from 'three';
const N=12, SIDES=6, R=Math.random, rr=(a,b)=>a+(b-a)*R(), V=()=>new T.Vector3();
function wet(color,lo,hi,sp=.45){
  const m=new T.MeshStandardMaterial({color,roughness:.07,metalness:0,transparent:true,depthWrite:false,envMapIntensity:1.5});
  // края плотнее середины, блик не гаснет вместе с прозрачностью — так выглядит жидкость
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',
    `float fr_=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),1.6);
     diffuseColor.a=clamp(max(mix(${lo.toFixed(2)},${hi.toFixed(2)},fr_),dot(totalSpecular,vec3(${sp.toFixed(2)}))),0.,1.);
     #include <opaque_fragment>`)};
  return m;
}
export class Drool{
  constructor(scene){
    this.sc=scene; this.g=new T.Group(); scene.add(this.g); this.s=[]; this.br=[]; this.d=[]; this.sp=[];
    this.mat=wet(0xdde2d2,.26,.70); this.pm=wet(0x4d5147,.20,.34,.16); this.pm.envMapIntensity=.6;
    this.MAXS=64; const vc=this.MAXS*N*SIDES, ix=[];
    for(let k=0;k<this.MAXS;k++)for(let i=0;i<N-1;i++)for(let j=0;j<SIDES;j++){const a=(k*N+i)*SIDES+j,b=(k*N+i)*SIDES+(j+1)%SIDES;ix.push(a,b,a+SIDES,b,b+SIDES,a+SIDES)}
    this.geo=new T.BufferGeometry(); this.geo.setAttribute('position',new T.BufferAttribute(new Float32Array(vc*3),3)); this.geo.setAttribute('normal',new T.BufferAttribute(new Float32Array(vc*3),3)); this.geo.setIndex(ix);
    this.tube=new T.Mesh(this.geo,this.mat); this.MAXD=420; this.drops=new T.InstancedMesh(new T.SphereGeometry(1,12,9),this.mat,this.MAXD);
    const c=new T.CircleGeometry(1,28),p=c.attributes.position,n=c.attributes.normal;              // лужица: неровный край, выпуклая
    for(let i=1;i<p.count;i++){const a=(i-1)/28*6.28318,k=1+.13*Math.sin(a*3+1)+.08*Math.sin(a*5+2)+.05*Math.sin(a*9);p.setXYZ(i,Math.cos(a)*k,Math.sin(a)*k,0);n.setXYZ(i,Math.cos(a)*.75,Math.sin(a)*.75,.66)}
    c.rotateX(-Math.PI/2); this.MAXP=16; this.pud=new T.InstancedMesh(c,this.pm,this.MAXP);
    for(const o of [this.tube,this.drops,this.pud]){o.frustumCulled=false;o.renderOrder=3;this.g.add(o)} this.pud.renderOrder=2; this.drops.count=this.pud.count=0; this.geo.setDrawRange(0,0);
    this.M=new T.Matrix4(); this.Q=new T.Quaternion(); this.UP=new T.Vector3(0,1,0);
  }
  bind(root,spec){
    this.s=[];this.br=[];this.d=[];this.sp=[];this.D=null;this.ok=false; if(!spec)return; let sk; root.traverse(o=>{if(o.isSkinnedMesh)sk=o}); if(!sk)return;
    const S=sk.skeleton, at=(b,p)=>{const i=S.bones.findIndex(q=>q.name==b);return {bone:S.bones[i],l:new T.Vector3(...p).applyMatrix4(S.boneInverses[i]),w:V(),o:V(),v:V()}};
    this.root=root; const hang=(b,p,k)=>this.s.push({a:at(b,p),k,P:[],O:[],L:0,wait:rr(0,3.5),Lm:0,rb:0,g:0});
    spec.lower.forEach(p=>hang('Jaw',p,1)); spec.upper.forEach(p=>hang('Head',p,.7));
    for(const [u,l] of spec.bridge){const A=at('Head',u),B=at('Jaw',l),rest=new T.Vector3(...u).distanceTo(new T.Vector3(...l));this.br.push({A,B,rest,on:false,P:[],O:[],max:0,r:rr(.0028,.0050),wait:0})}
    this.th=at('Head',spec.throat); this.tip=at('Head',spec.tip); this.lt=at('Jaw',spec.lower[5]); this.all=[...this.s.map(q=>q.a),...this.br.flatMap(q=>[q.A,q.B]),this.th,this.tip,this.lt];
    this.fresh=true; this.ok=true; this.acc=0;
  }
  drop(p,v,r,ttl=4){if(this.d.length<this.MAXD-this.s.length*2)this.d.push({p:p.clone(),v:v.clone(),r,t:0,ttl})}
  splat(p,r,v){
    // капля стекает в ближайшую лужицу; своя — только от тяжёлой; выросшие до касания сливаются
    let b=null,bg=.07; for(const q of this.sp){const g=Math.hypot(q.x-p.x,q.z-p.z)-q.R;if(g<bg){bg=g;b=q}}
    const pour=(q,x,z,r2)=>{const A=q.R*q.R,k=r2/(A+r2);q.x+=(x-q.x)*k;q.z+=(z-q.z)*k;q.R=Math.min(.11,Math.sqrt(A+r2));q.t=Math.min(q.t,1)};
    if(b){pour(b,p.x,p.z,r*r*5);for(let i=this.sp.length-1;i>=0;i--){const q=this.sp[i];if(q!==b&&Math.hypot(q.x-b.x,q.z-b.z)<(q.R+b.R)*.8){pour(b,q.x,q.z,q.R*q.R);this.sp.splice(i,1)}}}
    else if(r>.0040){if(this.sp.length>=this.MAXP)this.sp.shift();this.sp.push({x:p.x,z:p.z,r:0,R:r*rr(3.2,4.4),a:R()*6.28,e:rr(.75,1),t:0})}
    if(r>.0035)for(let i=0,n=2+R()*4|0;i<n;i++){const a=R()*6.28,s=rr(.25,.8);this.drop(new T.Vector3(p.x,.006,p.z),new T.Vector3(Math.cos(a)*s,rr(.5,1.3),Math.sin(a)*s),rr(.0010,.0018),1)}   // венчик брызг
  }
  start(s){s.P=[];s.O=[];s.L=.008;s.g=rr(.40,.95);s.Lm=(R()<.35?rr(.26,.46):rr(.09,.24))*s.k;s.rb=rr(.0042,.0074);s.r=rr(.0030,.0050);for(let i=0;i<N;i++){s.P.push(s.a.w.clone());s.O.push(s.a.w.clone())}}
  chain(c,dt,end){                                                     // нить: тянется вниз, не растягивается сверх своей длины
    const P=c.P,O=c.O,seg=c.L/(N-1),dr=Math.exp(-2.2*dt),t=this.t1;
    for(let i=1;i<N;i++){const p=P[i],o=O[i],x=p.x,y=p.y,z=p.z;p.x+=(x-o.x)*dr;p.y+=(y-o.y)*dr-9.8*dt*dt;p.z+=(z-o.z)*dr;o.set(x,y,z)}
    for(let k=0;k<10;k++){P[0].copy(c.at0);if(end)P[N-1].copy(end);
      for(let i=0;i<N-1;i++){const a=P[i],b=P[i+1];t.subVectors(b,a);const l=t.length();if(l>seg){const wa=i==0?0:1,wb=(end&&i==N-2)?0:(i==N-2&&!end?.35:1),q=(l-seg)/l/((wa+wb)||1);a.addScaledVector(t,q*wa);b.addScaledVector(t,-q*wb)}}}
    P[0].copy(c.at0); if(end)P[N-1].copy(end);
  }
  t1=V();t2=V();
  snap(s,dt){const P=s.P,O=s.O,i=N-1,v=this.t2.subVectors(P[i],O[i]).divideScalar(dt);if(v.length()>9)v.setLength(9);
    this.drop(P[i],v,s.rb); for(let k=0,n=1+R()*2|0;k<n;k++){const j=i-1-k*2;v.subVectors(P[j],O[j]).divideScalar(dt);if(v.length()>9)v.setLength(9);this.drop(P[j],v,rr(.0014,.0026))}
    s.L*=.45;s.back=true}
  step(dt,k0,k1,spd){
    for(const s of this.s){
      if(s.wait>0){s.wait-=dt;if(s.wait<=0)this.start(s);continue}
      s.at0=(s.at0||V()).lerpVectors(s.a.o,s.a.w,k1); if(s.back){s.L*=Math.exp(-7*dt);if(s.L<.007){s.back=false;s.wait=rr(.25,3.2)*(s.k<1?1.6:1);s.P=[];continue}}
      else s.L+=(.010+s.L*s.g)*dt;                                       // чем длиннее, тем быстрее ползёт
      this.chain(s,dt); if(s.back)continue;
      const v=this.t2.subVectors(s.P[N-1],s.O[N-1]).divideScalar(dt),rel=this.t1.copy(v).sub(s.a.v).length();
      if(s.L>s.Lm||(s.L>.022&&(rel>2.6||s.a.v.length()>3.2)&&R()<dt*22)||s.P[N-1].y<.012)this.snap(s,dt);
    }
    for(const b of this.br){
      const A=this.t1.lerpVectors(b.A.o,b.A.w,k1).clone(),B=this.t2.lerpVectors(b.B.o,b.B.w,k1).clone(),d=A.distanceTo(B); b.d=d;
      if(!b.on){b.wait-=dt;if(b.wait<=0&&d<b.rest*.80){b.on=true;b.max=b.rest*rr(1.15,2.1);b.L=d*1.1;b.P=[];b.O=[];for(let i=0;i<N;i++){const q=A.clone().lerp(B,i/(N-1));b.P.push(q);b.O.push(q.clone())}}else continue}
      b.L=Math.max(d*1.005,b.L+(d*1.12-b.L)*dt*1.5); b.at0=A; this.chain(b,dt,B);
      if(d>b.max){b.on=false;b.wait=rr(.2,1.4);for(let i=3;i<N-2;i+=3){const v=this.t2.subVectors(b.P[i],b.O[i]).divideScalar(dt);v.x+=rr(-.4,.4);v.z+=rr(-.2,.5);if(v.length()>6)v.setLength(6);this.drop(b.P[i],v,rr(.0016,.0032))}}
    }
    for(let i=this.d.length-1;i>=0;i--){const q=this.d[i];q.t+=dt;q.v.y-=9.8*dt;q.v.multiplyScalar(Math.exp(-(.10+.0012/q.r)*dt));q.p.addScaledVector(q.v,dt);
      if(q.p.y<=.004){if(q.r>.0026)this.splat(q.p,q.r,q.v);this.d.splice(i,1)}else if(q.t>q.ttl)this.d.splice(i,1)}
    for(let i=this.sp.length-1;i>=0;i--){const q=this.sp[i];q.t+=dt;q.z-=spd*dt;const e=q.t>16?Math.max(0,1-(q.t-16)/4):1;q.r+=(q.R*e-q.r)*Math.min(1,dt*14);if(q.t>20||q.z<-9)this.sp.splice(i,1)}
  }
  spray(n,from,dir,v0,v1,cone){for(let i=0;i<n;i++){const v=dir.clone();v.x+=rr(-cone,cone);v.y+=rr(-cone,cone);v.z+=rr(-cone,cone);v.normalize().multiplyScalar(rr(v0,v1));const p=from.clone();p.x+=rr(-.07,.07);p.y+=rr(-.03,.03);p.z+=rr(-.05,.05);this.drop(p,v,R()<.22?rr(.0042,.0075):rr(.0014,.0034),3)}}
  update(dt,spd,cam,H){
    if(!this.ok||!this.g.visible)return;
    if(dt>0){
      this.root.updateMatrixWorld(true); let jump=0;
      for(const a of this.all){a.o.copy(a.w);a.w.copy(a.l).applyMatrix4(a.bone.matrixWorld);if(this.fresh)a.o.copy(a.w);a.v.subVectors(a.w,a.o).divideScalar(dt);jump=Math.max(jump,a.w.distanceTo(a.o))}
      if(jump>.35){for(const a of this.all){a.o.copy(a.w);a.v.set(0,0,0)}for(const s of this.s)if(s.P.length)this.start(s);for(const b of this.br)b.on=false;this.D=null}
      this.fresh=false; const D=this.tip.w.distanceTo(this.lt.w),dD=this.D==null?0:(D-this.D)/dt; this.D=D;
      const dir=this.t1.subVectors(this.tip.w,this.th.w).normalize().clone(),mid=this.tip.w.clone().lerp(this.lt.w,.5).lerp(this.th.w,.25); dir.lerp(this.t2.subVectors(this.lt.w,this.th.w).normalize(),.4).normalize();
      const mx=this.Dm=Math.max(this.Dm||0,D); let rate=0;                 // распахнул пасть — брызги вперёд; держит в рёве — летит мельче
      if(dD>1.0)rate+=130; if(D>.47)rate+=80*Math.min(1,(D-.47)/.08); if(dD<-1.6&&D<.30)this.spray(R()<.8?3:5,mid,dir,.8,2.6,.75);
      this.acc+=rate*dt; const n=this.acc|0; this.acc-=n; if(n)this.spray(n,mid,dir,1.6,4.6,.22);
      const K=Math.max(1,Math.ceil(dt/.0045)); for(let i=0;i<K;i++)this.step(dt/K,i/K,(i+1)/K,spd);
    }
    this.draw(cam,H);
  }
  draw(cam,H){
    const px=2*Math.tan(cam.fov*Math.PI/360)/H, P=this.geo.attributes.position.array,Nn=this.geo.attributes.normal.array,a=V(),b=V(),t=V(); let k=0,di=0;
    const put=(c,r0,r1,both)=>{for(let i=0;i<N;i++){const p=c.P[i],q=c.P[Math.min(i+1,N-1)],o=c.P[Math.max(i-1,0)];t.subVectors(q,o);if(t.lengthSq()<1e-12)t.set(0,-1,0);t.normalize();a.crossVectors(t,Math.abs(t.x)<.8?X:Z).normalize();b.crossVectors(t,a);
        const u=i/(N-1),e=both?Math.exp(-u*11)+Math.exp(-(1-u)*11):Math.exp(-u*15)+.55*Math.exp(-(1-u)*16),r=Math.max(r1+(r0-r1)*e,px*p.distanceTo(cam.position)*.55);
        for(let j=0;j<SIDES;j++){const w=j/SIDES*6.28318,x=Math.cos(w),y=Math.sin(w),m=((k*N+i)*SIDES+j)*3;for(let d=0;d<3;d++){const n=a.getComponent(d)*x+b.getComponent(d)*y;Nn[m+d]=n;P[m+d]=p.getComponent(d)+n*r}}}k++};
    const X=new T.Vector3(1,0,0),Z=new T.Vector3(0,0,1),s=V(),one=(p,dir,r,st)=>{if(di>=this.MAXD)return;r=Math.max(r,px*p.distanceTo(cam.position)*.85);this.Q.setFromUnitVectors(this.UP,dir);s.set(r/Math.sqrt(st),r*st,r/Math.sqrt(st));this.drops.setMatrixAt(di++,this.M.compose(p,this.Q,s))};
    for(const c of this.s)if(c.P.length&&k<this.MAXS){const th=.0021*Math.sqrt(Math.min(1,.06/(c.L+.02)))+.0003;put(c,c.r,th);if(!c.back){t.subVectors(c.P[N-2],c.P[N-1]);if(t.lengthSq()<1e-10)t.set(0,1,0);t.normalize();const g=Math.min(1,.35+c.L*9);one(c.P[N-1],t,c.rb*g,1.75);if(c.L>.06)one(c.P[7],t,c.rb*.46,1.5);if(c.L>.14)one(c.P[4],t,c.rb*.34,1.6)}}
    for(const c of this.br)if(c.on&&k<this.MAXS)put(c,c.r+.0012,c.r*Math.min(1,Math.sqrt(c.rest*.6/c.d))*.55,true);
    for(const q of this.d){const v=q.v.length();t.copy(q.v).divideScalar(v||1);if(!v)t.set(0,1,0);one(q.p,t,q.r,1+Math.min(3.4,v*.75))}
    this.geo.setDrawRange(0,k*(N-1)*SIDES*6); this.geo.attributes.position.needsUpdate=this.geo.attributes.normal.needsUpdate=true; this.drops.count=di; this.drops.instanceMatrix.needsUpdate=true;
    this.sp.forEach((q,i)=>{this.Q.setFromAxisAngle(this.UP,q.a);this.pud.setMatrixAt(i,this.M.compose(a.set(q.x,.0035+i*.00002,q.z),this.Q,s.set(q.r,1,q.r*q.e)))}); this.pud.count=this.sp.length; this.pud.instanceMatrix.needsUpdate=true;
  }
}
