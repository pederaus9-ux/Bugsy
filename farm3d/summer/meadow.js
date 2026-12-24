import * as T from '../lib/three.module.min.js';
// The farm's six fixed fence segments never move with a player-owned pen.
// Low flowering borders stay tight to the rails and keep their entire hit area free.
function spike(head,kind,rand){
  const p=[],c=[],idx=[],color=new T.Color();
  function point(x,y,z,col,level){
    color.set(col).multiplyScalar(level);c.push(color.r,color.g,color.b);
    p.push(x,y,z);
  }
  const ribbon=(rows,col)=>{
    const offset=p.length/3;
    for(let j=0;j<rows.length;j++){
      const [x,y,z,w,a,lift=0]=rows[j],r=offset+j*3;
      for(const k of [-1,0,1])point(x+k*w*Math.cos(a),y+(k?lift:0),z+k*w*Math.sin(a),col,(.54+j*.17)*(k?.91:1.08));
      if(j)idx.push(r-3,r-2,r+1,r+1,r,r-3,r-2,r-1,r+2,r+2,r+1,r-2);
    }
  };
  const h=[1.16,.63,.54,.78][kind];
  const shaft=Array.from({length:4},(_,j)=>[.011*j*j,h*j/3,.012*j,.012-.001*j,0,.008]);
  ribbon(shaft,0x607b25);
  ribbon(shaft.map(row=>row.slice(0,4).concat(1.6)),0x66882c);
  for(let i=0;i<8;i++){
    const a=2.39*i,cs=Math.cos(a),sn=Math.sin(a),y=h*(.068+i*.094),r=.31-rand()*.098;
    const w=(kind===0?.088:.054)*(.8+rand()*.35);
    ribbon([0,.42,.78,1].map((s,j)=>[.088*(y/h)**2+r*s*cs,y+.172*Math.sin(2.9*s)+s*(.116-y*.15),.034*y+r*s*sn,w*[.09,1,.67,0][j],a+1.57,.036*s]),i%2?0x75a441:0x527d25);
  }
  const face=(x,y,z,size,n,core)=>{
    for(let i=0;i<n;i++){
      const a=6.28*i/n,cs=Math.cos(a),sn=Math.sin(a);
      const profile=kind===0?[.15,.46,.75,1]:[.09,.63,.96,1.05];
      ribbon(profile.map((s,j)=>[x+cs*s*size,y+sn*s*size*.71+(j===3?.014:0),z-sn*s*size*.69+.018*Math.sin(a*4)+.026*s*s,
        [0,.86,1,.18][j]*size*2.75/n,a+1.57,.009]),head);
    }
    const r=size*(kind===0?.41:.29);
    for(let k=0;k<9;k++){
      const a=k*6.28/9,b=(k+1)*6.28/9,d=p.length/3;
      point(x,y+r*.52,z+r*.54,core,1.28);
      for(const t of [a,b])point(x+r*Math.cos(t),y+r*Math.sin(t)*.71,z-r*Math.sin(t)*.69,core,.82);
      idx.push(d,d+1,d+2);
    }
  };
  face(.099,h,.036,[.163,.128,.109,.11][kind],[15,7,9,6][kind],kind===0?0x59301b:0xfcb726);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(idx);g.computeVertexNormals();
  return g;
}
export function verge(scene,rand){
  const wind={value:0},strength={value:1};
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,{clockRose:wind,windRose:strength});
    sh.vertexShader='uniform float clockRose,windRose;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float k=sin(clockRose*1.73+instanceMatrix[3].x*.9+instanceMatrix[3].z*.71);
      transformed.x+=windRose*position.y*position.y*(.032*k+.008*cos(clockRose*4.+position.y));`);
  };
  const rows=[[],[],[],[]],dummy=new T.Object3D();
  function border(x1,z1,x2,z2,dx,dz,spacing,offset){
    const len=Math.hypot(x2-x1,z2-z1),n=Math.ceil(len/spacing);
    for(let j=0;j<n;j++){
      const t=(j+rand()*.5)/n;
      const type=j%5===0?0:1+(Math.floor(j/4)+offset)%3;
      const f=.12+rand()*.25;
      dummy.position.set(x1+(x2-x1)*t+f*dx,-.025,z1+(z2-z1)*t+f*dz);
      dummy.rotation.y=rand()*(type===0?1.5:5)-.59;
      dummy.scale.setScalar(.75+rand()*.39);
      dummy.updateMatrix();rows[type].push(dummy.matrix.clone());
    }
  }
  border(2.15,8.32,10.6,10.49,0,1,.225,0);
  border(10.89,10.38,12.55,-1,1,0,.194,1);
  border(12.56,-1.25,12.85,-8.4,1,0,.19,1);
  border(12.5,-8.53,4.79,-8.53,0,-1,.185,2);
  border(-3.85,5.82,-2.45,5.82,0,1,.157,0);
  border(2.47,5.82,3.89,5.82,0,1,.161,1);
  const beds=rows.map((entries,i)=>{
    const g=spike([0xffb119,0xe64127,0xfff9de,0x9475f3][i],i,rand);
    const flowers=new T.InstancedMesh(g,m,entries.length);
    entries.forEach((mat,i)=>flowers.setMatrixAt(i,mat));
    flowers.receiveShadow=true;flowers.raycast=()=>{};flowers.name='Fence flowers';
    scene.add(flowers);return flowers;
  });
  const lights=new T.BufferGeometry(),seeds=[];
  for(let i=0;i<240;i++)seeds.push(rand()*52-26,rand()*2+.14,rand()*45-19);
  lights.setAttribute('position',new T.Float32BufferAttribute(seeds,3));
  const glow=new T.ShaderMaterial({uniforms:{age:wind},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`uniform float age;varying float glow;
    void main(){
      float a=position.x*12.42+position.z*11.81;
      vec3 p=position+.49*vec3(sin(age*.79+a),.69*cos(age*.61+a),cos(age*.87+a));
      vec4 mv=modelViewMatrix*vec4(p,1.);
      glow=pow(max(0.,sin(a+age*1.4)),2.);
      gl_Position=projectionMatrix*mv;gl_PointSize=clamp(112./max(1.,-mv.z),2.,19.);
    }`,
    fragmentShader:`varying float glow;
    void main(){
      float d=length(gl_PointCoord-.5)*2.;
      gl_FragColor=vec4(vec3(1.,.84,.18),glow*(1.-smoothstep(.08,.32,d)+.21*(1.-smoothstep(.1,1.,d))));
    }`});
  const sparks=new T.Points(lights,glow);sparks.raycast=()=>{};scene.add(sparks);
  return (t,sky,eco,full)=>{
    wind.value=t;strength.value=sky.rain?2.7:1;
    sparks.visible=!!sky.night&&!eco;
    for(const [i,b] of beds.entries()){
      b.visible=!sky.snow&&(!eco||i<2);
      b.castShadow=full;
    }
  };
}
