// A fluted tube, swept around a different closed curve on each page.
// All geometry is generated here. The canvas also supplies the poster artwork.
(() => {
  const {sin, cos, PI, hypot, max, min} = Math;
  const tau = 2*PI;
  const unit = ([a,b,c]) => {const d=hypot(a,b,c)||1;return [a/d,b/d,c/d]};
  const cross = ([a,b,c],[x,y,z]) => [b*z-c*y,c*x-a*z,a*y-b*x];
  const palette=[
    [[.27,.045,.96],[.82,.46,1]],
    [[.88,.012,.22],[1,.51,.27]],
    [[.37,.76,.01],[.94,1,.17]],
    [[.01,.24,.92],[.09,1,.94]],
    [[.98,.12,.02],[1,.85,.06]],
    [[.87,.01,.56],[1,.39,.91]],
    [[.01,.69,.57],[.12,1,.81]],
    [[.61,.05,.91],[1,.48,.68]]
  ];
  function curve(mode,t){
    switch(mode){
      case 1: return [2.6*sin(t)**3, .2+1.1*(1.19*cos(t)-.65*cos(2*t)-.33*cos(3*t)-.10*cos(4*t)),.75*sin(2*t)];
      case 2: {const r=2.1+.57*cos(5*t);return [r*sin(t),r*cos(t),.83*sin(5*t)]}
      case 3: return [2.5*sin(2*t),2.4*cos(2*t)*cos(t)-.6*sin(t),2.1*sin(t)*cos(2*t)+.6*cos(t)];
      case 4: return [2.65*cos(t),1.43*sin(2*t),1.27*sin(t)];
      case 5: return [2.16*cos(t)+.45*cos(2*t),2.16*sin(t)-.45*sin(2*t),1.24*sin(3*t)];
      case 6: {const r=2.23+.51*sin(3*t);return [r*cos(2*t),r*sin(2*t),1.19*cos(3*t)]}
      case 7: {const r=2.15+.47*cos(4*t);return [r*sin(t),r*cos(t),1.04*sin(4*t)]}
      default:return [sin(t)+2*sin(2*t),cos(t)-2*cos(2*t),-1.15*sin(3*t)];
    }
  }
  function path(mode){
    const count=[192,134,166,184,154,162,208,160][mode], angles=[-.34,.17,-.16,.43,.57,.38,-.29,.27];
    const angle=angles[mode],points=[],lengths=[0];
    for(let i=0;i<=1600;i++){
      const [x,y,z]=curve(mode,tau*i/1600);
      const p=[cos(angle)*x-sin(angle)*y,sin(angle)*x+cos(angle)*y,z];
      points.push(p);
      if(i){const a=points[i-1];lengths.push(lengths[i-1]+hypot(p[0]-a[0],p[1]-a[1],p[2]-a[2]))}
    }
    // Sample by distance to preserve the pitch of the ribs at every bend.
    const rows=count*5, line=[];
    let k=1;
    for(let i=0;i<rows;i++){
      const dist=lengths[1600]*i/rows;
      while(lengths[k]<dist) k++;
      const f=(dist-lengths[k-1])/(lengths[k]-lengths[k-1]);
      line.push(points[k].map((v,j)=>v*f+points[k-1][j]*(1-f)));
    }
    const center=[0,1,2].map(j=>{const vals=line.map(p=>p[j]);return (min(...vals)+max(...vals))/2});
    const radii=[.79,.64,.62,.53,.8,.68,.49,.71],radius=radii[mode];
    const scale=.943/(max(...line.flatMap(([x,y])=>[Math.abs(x-center[0]),Math.abs(y-center[1])]))+radius);
    return {count,radius,line:line.map(p=>p.map((v,j)=>(v-center[j])*scale)),scale};
  }
  function mesh({line,count,radius,scale}){
    const side=56, n=line.length, data=new Float32Array((n+1)*(side+1)*11);
    const indices=new Uint16Array(n*side*6);
    let w=0,h=0;
    for(let i=0;i<=n;i++){
      const p=line[i%n],prev=line[(i+n-1)%n],next=line[(i+1)%n];
      const T=unit(next.map((x,j)=>x-prev[j]));
      const A=unit(cross(T,[.0001,.0001,1])),B=cross(T,A);
      for(let j=0;j<=side;j++){
        const angle=tau*j/side, c=cos(angle),s=sin(angle);
        const N=A.map((x,k)=>x*c+B[k]*s);
        const r=scale*(radius-.017+.017*cos(tau*i/5));
        const X=p[0]+r*N[0],Y=p[1]+r*N[1],Z=p[2]+r*N[2];
        // Nearby sections darken the inner creases and the crossings.
        let occlusion=0;
        for(let k=0;k<n;k+=16){
          const q=line[k],a=q[0]-X,b=q[1]-Y,d=q[2]-Z;
          const dot=a*N[0]+b*N[1]+d*N[2];
          if(dot>0){const d2=a*a+b*b+d*d+.018;occlusion+=dot/(d2*d2)}
        }
        data.set([X,Y,Z,...N,...T,i/5,1/(1+occlusion*.019)],w);w+=11;
        if(i<n && j<side){
          const a=i*(side+1)+j,b=a+side+1;
          indices.set([a,b,a+1,b,b+1,a+1],h);h+=6;
        }
      }
    }
    return {data,indices};
  }
  const vertex=`
    attribute vec3 pos, normal, tangent;
    attribute float rib, ao;
    uniform vec3 angle;
    varying vec3 N, T, P;
    varying float R, A;
    void main(){
      vec3 c=cos(angle),s=sin(angle);
      mat3 rot=mat3(c.z,s.z,0.,-s.z,c.z,0.,0.,0.,1.)*
        mat3(c.y,0.,-s.y,0.,1.,0.,s.y,0.,c.y)*
        mat3(1.,0.,0.,0.,c.x,s.x,0.,-s.x,c.x);
      P=rot*pos;
      N=rot*normal; T=rot*tangent; R=rib; A=ao;
      gl_Position=vec4(P.xy,-P.z*.68,1.);
    }`;
  const fragment=`
    precision highp float;
    varying vec3 N, T, P;
    varying float R,A;
    uniform vec3 base, edge;
    float shine(vec3 n, vec3 light, float power) {
      return pow(max(0.,dot(n,normalize(light+vec3(0.,0.,1.)))),power);
    }
    void main(){
      float phase=6.283185*R;
      vec3 smoothN=normalize(N);
      vec3 n=normalize(smoothN+normalize(T)*sin(phase)*.86);
      vec3 key=normalize(vec3(-.6,.84,.68));
      vec3 fill=normalize(vec3(.86,.25,.22));
      float light=max(0.,dot(n,key));
      float rim=pow(1.-abs(smoothN.z),2.);
      float ribs=.66+.34*cos(phase-.52);
      float v=clamp(.47+.38*smoothN.y-.23*P.x+.34*P.z,0.,1.);
      vec3 dye=mix(base*.66,mix(base,edge,.63),v);
      vec3 col=dye*(.31+light*.82+.4*max(0.,dot(n,fill)));
      col+=edge*(.48*rim+.18*shine(n,fill,6.));
      col+=vec3(1.,.93,1.)*(.45*shine(n,key,23.)+.6*shine(n,fill,55.));
      col+=edge*.31*pow(max(0.,-n.y),6.);
      col*=mix(.43,1.14,ribs)*(.88+.39*P.z)*(.42+.62*A);
      col+=base*.044;
      gl_FragColor=vec4(col,1.);
    }`;
  function renderer(canvas) {
    const gl=canvas.getContext('webgl',{antialias:true,alpha:true,preserveDrawingBuffer:true});
    if(!gl) return null;
    const program=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    for(const [key,size,offset] of [['pos',3,0],['normal',3,3],['tangent',3,6],['rib',1,9],['ao',1,10]]){
      const loc=gl.getAttribLocation(program,key);
      gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,44,offset*4);
    }
    const [base,edge,angle]=['base','edge','angle'].map(k=>gl.getUniformLocation(program,k));
    let size=0;
    return {
      change(mode){
        const {data,indices}=mesh(path(mode));
        gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
        gl.uniform3fv(base,palette[mode][0]);gl.uniform3fv(edge,palette[mode][1]);size=indices.length;
      },
      draw(t){
        gl.viewport(0,0,canvas.width,canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        gl.uniform3f(angle,.105*sin(t*.67),.15*sin(t*.56+.8),.105*sin(t*.45));
        gl.drawElements(gl.TRIANGLES,size,gl.UNSIGNED_SHORT,0);
      }
    };
  }
  // Orthographic disc rendering for browsers without WebGL.
  function fallback(canvas){
    const ctx=canvas.getContext('2d');
    let mode,shape;
    return {
      change(m){mode=m;shape=path(m)},
      draw(){
        const {line,radius,scale}=shape;
        const [b,e]=palette[mode];
        ctx.setTransform(1,0,0,1,0,0);
        ctx.clearRect(0,0,canvas.width,canvas.height);
        const u=canvas.width/2;ctx.setTransform(u,0,0,-u,u,u);
        const rgb=(x,a)=>'rgb('+x.map(n=>Math.round(255*n*a)).join(',')+')';
        const r=radius*scale;
        for(const [x,y,z] of line.filter((_,i)=>!(i%5)).sort((p,q)=>p[2]-q[2])){
          const g=ctx.createRadialGradient(x-.33*r,y+.52*r,0,x,y,r);
          g.addColorStop(0,rgb(e,1.35+z));g.addColorStop(.54,rgb(b,.89+z));g.addColorStop(.94,rgb(b,.24));g.addColorStop(1,rgb(e,.85+z));
          ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
        }
      }
    };
  }
  let canvas=document.querySelector('#sculpture'),view;
  function downgrade(){
    const other=canvas.cloneNode();canvas.replaceWith(other);canvas=other;
    view=fallback(canvas);view.change(current);view.draw(0);
  }
  let current=0,active=true,clock=0,prevTime=0,frame;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  try{view=renderer(canvas)}catch(e){console.warn(e.message)}
  const gpu=view;
  if(!view) downgrade();
  else canvas.addEventListener('webglcontextlost',()=>{cancelAnimationFrame(frame);downgrade()},{once:true});
  function paint(now){
    if(now-prevTime>=40){
      clock+=min(75,now-prevTime)/1000;prevTime=now;
      view.draw(clock);
    }
    if(active && !reduced.matches && !document.hidden && view===gpu)frame=requestAnimationFrame(paint);
  }
  function motion(on){
    active=on;cancelAnimationFrame(frame);
    if(active && !reduced.matches && !document.hidden && view===gpu)frame=requestAnimationFrame(paint);
  }
  window.wrappedArt={
    show(i){current=i;view.change(current);view.draw(clock)},
    motion,
    copy(ctx,x,y,w){view.draw(clock);ctx.drawImage(canvas,x,y,w,w)}
  };
  reduced.addEventListener('change',()=>motion(active));
  document.addEventListener('visibilitychange',()=>motion(active));
})();
