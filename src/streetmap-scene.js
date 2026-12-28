import * as THREE from 'three';
import { createStreetMapFlock } from './streetmap-birds.js';

// StreetMap's coastal diorama. Coordinates u and v run east and inland
// across the scene, independently of the camera's world-space orientation.
function createStreetmapScene() {
  const container = document.getElementById('map-art');
  const renderer = new THREE.WebGLRenderer({antialias:true, alpha:true, powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.domElement.className = 'streetmap-canvas';
  renderer.domElement.setAttribute('aria-hidden','true');
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-500,500,300,-300,1,6500);
  const right = new THREE.Vector3(900,0,-750).normalize();
  const inland = new THREE.Vector3(-750,0,-900).normalize();
  const initialYaw=Math.atan2(750,900), orbitRadius=Math.hypot(750,900);
  const angle = Math.atan2(-right.z,right.x);
  const world = (u,v,y=0) => new THREE.Vector3(
    right.x*u+inland.x*v, y, right.z*u+inland.z*v
  );
  scene.add(new THREE.HemisphereLight(0xfff7e9,0xc0c7c1,1.55));
  const sun = new THREE.DirectionalLight(0xffe6bc,2.7);
  sun.position.copy(world(-370,260,760));
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-780,right:780,top:780,bottom:-780,near:10,far:2400});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.0002;
  sun.shadow.normalBias=.65;
  scene.add(sun);
  // World-space sunlight stays attached to the landscape when the camera orbits.
  const sunPosition=world(-230,10,135);
  sun.position.copy(sunPosition).normalize().multiplyScalar(1000);
  const sunAtmosphere=new THREE.Group();
  const sunOrb=new THREE.Mesh(new THREE.SphereGeometry(13,32,20),
    new THREE.MeshBasicMaterial({color:0xffe7a2,toneMapped:false}));
  sunOrb.position.copy(sunPosition);sunAtmosphere.add(sunOrb);
  const haloMaterial=new THREE.ShaderMaterial({
    vertexShader:`
      varying vec3 n;
      void main(){
        n=normalize(normalMatrix*normal);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      }`,
    fragmentShader:`
      varying vec3 n;
      void main(){
        float glow=pow(max(normalize(n).z,0.0),3.0);
        gl_FragColor=vec4(1.0,0.76,0.32,glow*0.42);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending
  });
  const halo=new THREE.Mesh(new THREE.SphereGeometry(30,40,24),haloMaterial);
  halo.position.copy(sunPosition);sunAtmosphere.add(halo);
  // The cones fade at their edges and at ground level to suggest light in air.
  const beamMaterial=new THREE.ShaderMaterial({
    uniforms:{beamColor:{value:new THREE.Color(0xffdf91)}},
    vertexShader:`
      varying vec3 viewNormal;
      varying float along;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.0);
        viewNormal=normalize(normalMatrix*normal);
        along=uv.y;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform vec3 beamColor;
      varying vec3 viewNormal;
      varying float along;
      void main(){
        float facing=abs(normalize(viewNormal).z);
        float edge=smoothstep(0.0,0.95,facing);
        float fade=smoothstep(0.0,0.32,along)*(0.45+0.55*along);
        gl_FragColor=vec4(beamColor,0.025*edge*fade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending
  });
  const beamGeometry=new THREE.ConeGeometry(1,1,24,12,true);
  const up=new THREE.Vector3(0,1,0);
  // Sample the whole sphere evenly so the rays radiate in every direction.
  const rayCount=48,rayLength=95,goldenAngle=Math.PI*(3-Math.sqrt(5));
  for(let i=0;i<rayCount;i++){
    const y=1-2*(i+.5)/rayCount;
    const radius=Math.sqrt(1-y*y),a=i*goldenAngle;
    const outward=new THREE.Vector3(Math.cos(a)*radius,y,Math.sin(a)*radius);
    const direction=outward.clone().negate();
    const beam=new THREE.Mesh(beamGeometry,beamMaterial);
    beam.position.copy(sunPosition).addScaledVector(outward,rayLength*.5);
    beam.quaternion.setFromUnitVectors(up,direction);
    beam.scale.set(4.5,rayLength,4.5);
    sunAtmosphere.add(beam);
  }
  scene.add(sunAtmosphere);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(6000,6000),
    new THREE.MeshLambertMaterial({color:0x84a7ae}));
  sea.rotation.x=-Math.PI/2;
  sea.receiveShadow=true;
  scene.add(sea);
  let landscape = new THREE.Group(), zoom=1, panX=0, panY=0, yaw=initialYaw;
  const motionPreference=window.matchMedia('(prefers-reduced-motion: reduce)');
  let rotating=!motionPreference.matches, lastFrame=0, lastTick=0, inView=true, frameId=0, disposed=false;
  let renderedWidth=0,renderedHeight=0;
  let cursorYaw=0,cursorPitch=0,targetYaw=0,targetPitch=0;
  let focusTarget=null,focusedKey=null,resumeAfterFocus=false;
  scene.add(landscape);
  const box = new THREE.BoxGeometry(1,1,1);
  const crown = new THREE.IcosahedronGeometry(1,0);
  const pine = new THREE.ConeGeometry(1,1,6);
  const trunk = new THREE.CylinderGeometry(1,1,1,5);
  const dummy = new THREE.Object3D();
  const smooth = (a,b,x) => {const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
  const mix = (a,b,t) => a+(b-a)*t;
  function hash(x,y){
    const n=Math.sin(x*127.1+y*311.7)*43758.5453;
    return n-Math.floor(n);
  }
  function noise(x,y){
    const ix=Math.floor(x),iy=Math.floor(y);
    let fx=x-ix,fy=y-iy;
    fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
    return mix(mix(hash(ix,iy),hash(ix+1,iy),fx),
      mix(hash(ix,iy+1),hash(ix+1,iy+1),fx),fy);
  }
  const coast = v => -155+Math.sin(v/145)*45+Math.sin(v/54)*12;
  const streamV = u => -130+Math.sin((u-12)/32)*3;
  const roadU = v => coast(v)+23+Math.sin(v/75)*3;
  const bridgeU=12, bridgeV=streamV(bridgeU);
  const marketU=-40, marketV=-90;
  const anchors={
    beach: [coast(-92)+3,-92],
    bridge: [bridgeU,bridgeV],
    road: [roadU(-253),-253],
    market: [marketU,marketV],
    riverside: [96,streamV(96)+8],
    forest: [170,-235],
    hilltop: [275,-265],
    path: [coast(-350)+8,-350],
    cove: [coast(-180)-2,-180]
  };
  const peaks = [
    [300,-180,180,120,125],[290,80,205,105,145],
    [420,260,225,150,170],[135,325,175,140,130],
    [-45,510,155,125,155],[200,610,210,200,190],
    [600,-30,180,160,190],[600,520,220,200,210],
    [-60,760,175,180,150],[920,180,240,200,260],
    [850,-430,210,190,200],[450,-680,180,180,200],
    [950,750,260,240,240],[350,1000,235,230,210]
  ];
  function elevation(u,v){
    const shore=u-coast(v);
    if(shore<0)return Math.max(-12,shore*.22);
    let mountain=0;
    for(const [pu,pv,h,wu,wv] of peaks){
      const d=((u-pu)/wu)**2+((v-pv)/wv)**2;
      mountain=Math.max(mountain,h*Math.exp(-d*1.35));
    }
    const broad=noise(u/83+11,v/83+7);
    const ridge=1-Math.abs(2*noise(u/32+4,v/32+19)-1);
    const detail=noise(u/13+2,v/13+8);
    const crags=1-Math.abs(2*noise(u/19+21,v/19+5)-1);
    const rugged=mountain*(.53+.34*broad+.23*ridge+.12*detail+.12*crags);
    const low=2.3+noise(u/90,v/90)*3+noise(u/28,v/28)*1.2;
    return smooth(0,30,shore)*(low+rugged);
  }
  const soaringBirds=createStreetMapFlock(world,elevation);
  scene.add(soaringBirds.group);
  let birdTime=0, birdsEnabled=!motionPreference.matches;
  function instances(geometry,entries,cast=true){
    if(!entries.length)return;
    const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshLambertMaterial(),entries.length);
    entries.forEach(([u,v,y,w,h,d,color,rotation=0],i)=>{
      dummy.position.copy(world(u,v,y));
      dummy.rotation.set(0,angle+rotation,0);
      dummy.scale.set(w,h,d);dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new THREE.Color(color));
    });
    mesh.castShadow=cast;mesh.receiveShadow=true;
    landscape.add(mesh);
  }
  function disposeLandscape(){
    landscape.traverse(o=>{
      if(o.isInstancedMesh){o.material.dispose();o.dispose();}
      else if(o.isMesh){o.geometry.dispose();o.material.dispose();}
    });
    scene.remove(landscape);landscape=new THREE.Group();scene.add(landscape);
  }
  function ribbon(points,color,opacity=1){
    const pos=[],idx=[];
    points.forEach(([u,v,y,width],i)=>{
      for(const side of [-1,1]){
        const p=world(u+side*width/2,v,y);pos.push(p.x,p.y,p.z);
      }
      if(i){const n=i*2;idx.push(n-2,n-1,n,n-1,n+1,n);}
    });
    const geo=new THREE.BufferGeometry();
    geo.setIndex(idx);geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.computeVertexNormals();
    const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({
      color,side:THREE.DoubleSide,transparent:opacity<1,opacity,roughness:1
    }));
    landscape.add(mesh);
  }
  function setCity(seed){
    disposeLandscape();
    let state=seed*173+42;
    const random=()=>((state=(state*1664525+1013904223)>>>0)/4294967296);
    const pick=a=>a[Math.floor(random()*a.length)];
    // Continuous displaced terrain with elevation-dependent surface colors.
    const coordinates=[];
    for(let n=-2000;n<-840;n+=48)coordinates.push(n);
    for(let n=-840;n<=840;n+=14)coordinates.push(n);
    for(let n=888;n<=2000;n+=48)coordinates.push(n);
    const size=coordinates.length-1;
    const positions=[],colors=[],indices=[];
    const sand=new THREE.Color(0xd4c4a4), grass=new THREE.Color(0x9ca584);
    const forest=new THREE.Color(0x78896a), rock=new THREE.Color(0xaaa18d);
    const color=new THREE.Color();
    for(let j=0;j<=size;j++)for(let i=0;i<=size;i++){
      const u=coordinates[i],v=coordinates[j],y=elevation(u,v);
      const p=world(u,v,y);positions.push(p.x,p.y,p.z);
      const shore=u-coast(v);
      const variation=noise(u/22+3,v/22+1);
      color.copy(sand).lerp(grass,smooth(7,28,shore));
      color.lerp(forest,smooth(20,65,y)*(.4+.5*variation));
      color.lerp(rock,smooth(88,145,y)*(.45+.5*variation));
      color.multiplyScalar(.91+.15*variation);
      colors.push(color.r,color.g,color.b);
      if(i<size&&j<size){
        const n=j*(size+1)+i;
        indices.push(n,n+1,n+size+1,n+1,n+size+2,n+size+1);
      }
    }
    const terrainGeometry=new THREE.BufferGeometry();
    terrainGeometry.setIndex(indices);
    terrainGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    terrainGeometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    terrainGeometry.computeVertexNormals();
    const terrain=new THREE.Mesh(terrainGeometry,new THREE.MeshLambertMaterial({
      vertexColors:true,side:THREE.DoubleSide
    }));
    terrain.receiveShadow=true;terrain.castShadow=true;landscape.add(terrain);
    const foam=[];
    for(let v=-820;v<=820;v+=5)foam.push([coast(v)-2.5,v,.18,2.1+noise(v/12,1)*2]);
    ribbon(foam,0xe0ded0,.7);
    // Water glints sit just above the sea surface.
    const glints=[];
    for(let i=0;i<1800;i++){
      const v=-760+random()*1520,u=coast(v)-8-random()*520;
      glints.push([u,v,.07,2+random()*8,.025,.12+random()*.23,0xaec3c3]);
    }
    instances(box,glints,false);
    const houses=[],roofs=[],trunks=[],crowns=[],pines=[];
    const walls=[0xc9baa1,0xd7cbb7,0xbfb4a1,0xe0d4be];
    const roofsPalette=[0xd0c2aa,0xb4a68f,0xd8cbb5,0xbeb39f];
    const leaves=[0x82936b,0x71865f,0x91a17a,0x788c65];
    // A compact coastal town occupies the low plateau.
    for(let u=-130;u<150;u+=23)for(let v=-245;v<155;v+=21){
      const townEdge=((u+5)/160)**2+((v+48)/235)**2;
      if(townEdge>1||u-coast(v)<19||elevation(u,v)>17||random()<.14)continue;
      const du=(random()-.5)*2.5,dv=(random()-.5)*2.5;
      for(let a=0;a<2;a++)for(let b=0;b<2;b++){
        if(random()<.12)continue;
        const x=u+(a-.5)*8.5+du,z=v+(b-.5)*8+dv;
        if(x<110&&Math.abs(z-streamV(x))<15)continue;
        if(Math.abs(x-marketU)<13&&Math.abs(z-marketV)<13)continue;
        const y=elevation(x,z),h=3+random()*6;
        const w=5+random()*2,d=5+random()*2;
        houses.push([x,z,y+h/2-.4,w,h+1,d,pick(walls)]);
        roofs.push([x,z,y+h+.25,w+.3,.5,d+.3,pick(roofsPalette)]);
      }
    }
    // A winding coastal road follows the land surface.
    const road=[];
    for(let v=-390;v<=260;v+=3){
      const u=roadU(v);
      road.push([u,v,elevation(u,v)+.38,3.2]);
    }
    ribbon(road,0xbeb49f);
    // A small inlet and a raised bridge give the bridge pin a physical feature.
    const streamPositions=[],streamIndices=[];
    for(let u=coast(bridgeV)-8,i=0;u<=110;u+=2,i++){
      const v=streamV(u);
      for(const side of [-1,1]){
        const z=v+side*3.1;
        const p=world(u,z,Math.max(.18,elevation(u,z)+.45));
        streamPositions.push(p.x,p.y,p.z);
      }
      if(i){const n=i*2;streamIndices.push(n-2,n-1,n,n-1,n+1,n);}
    }
    const streamGeometry=new THREE.BufferGeometry();
    streamGeometry.setIndex(streamIndices);
    streamGeometry.setAttribute('position',new THREE.Float32BufferAttribute(streamPositions,3));
    streamGeometry.computeVertexNormals();
    const stream=new THREE.Mesh(streamGeometry,new THREE.MeshStandardMaterial({
      color:0x82a5ad,roughness:.45,side:THREE.DoubleSide
    }));
    stream.receiveShadow=true;landscape.add(stream);
    const deckY=Math.max(elevation(bridgeU,bridgeV-13),elevation(bridgeU,bridgeV+13))+2.8;
    anchors.bridge[2]=deckY+.6;
    const bridgeParts=[
      [bridgeU,bridgeV,deckY,5.2,.8,29,0xb9ad96],
      [bridgeU-2.4,bridgeV,deckY+.95,.35,.7,29,0xd3c6ae],
      [bridgeU+2.4,bridgeV,deckY+.95,.35,.7,29,0xd3c6ae],
      [bridgeU-1.7,bridgeV,deckY-1.7,.7,3.2,5,0xa99c85],
      [bridgeU+1.7,bridgeV,deckY-1.7,.7,3.2,5,0xa99c85]
    ];
    instances(box,bridgeParts);
    const coastalPath=[];
    for(let v=-420;v<=-275;v+=3){
      const u=coast(v)+8;
      coastalPath.push([u,v,elevation(u,v)+.5,1.7]);
    }
    ribbon(coastalPath,0xc7b99d);
    const forestTrail=[];
    for(let v=-320;v<=-165;v+=3){
      const u=170+Math.sin((v+235)/27)*10;
      forestTrail.push([u,v,elevation(u,v)+.6,2]);
    }
    ribbon(forestTrail,0xb8a98b);
    const walkPositions=[],walkIndices=[];
    for(let u=coast(bridgeV);u<=110;u+=2){
      const v=streamV(u)+8;
      for(const side of [-1,1]){
        const z=v+side*.9,p=world(u,z,elevation(u,z)+.55);
        walkPositions.push(p.x,p.y,p.z);
      }
      const n=walkPositions.length/3-2;
      if(n>0)walkIndices.push(n-2,n-1,n,n-1,n+1,n);
    }
    const walkGeo=new THREE.BufferGeometry();
    walkGeo.setIndex(walkIndices);
    walkGeo.setAttribute('position',new THREE.Float32BufferAttribute(walkPositions,3));
    walkGeo.computeVertexNormals();
    landscape.add(new THREE.Mesh(walkGeo,new THREE.MeshLambertMaterial({color:0xc1b59c,side:THREE.DoubleSide})));
    const marketY=elevation(marketU,marketV);
    const stalls=[],awnings=[];
    for(const du of [-6,6])for(const dv of [-6,6]){
      stalls.push([marketU+du,marketV+dv,marketY+1.2,4,2.4,4,0xb2a18a]);
      awnings.push([marketU+du,marketV+dv,marketY+2.6,5,.45,5,du<0?0xc4916d:0xd2b583]);
    }
    instances(box,stalls);
    instances(box,awnings);
    anchors.market[2]=marketY+3.2;
    const [lookoutU,lookoutV]=anchors.hilltop;
    const lookoutY=elevation(lookoutU,lookoutV);
    instances(box,[[lookoutU,lookoutV,lookoutY+1.2,9,.7,9,0xc5b7a0],
      [lookoutU-4,lookoutV,lookoutY+2, .35,1,9,0xa99a80],
      [lookoutU+4,lookoutV,lookoutY+2, .35,1,9,0xa99a80]]);
    anchors.hilltop[2]=lookoutY+2.7;
    // Tree cover follows the terrain and thins on exposed rocky ridges.
    for(let i=0;i<8000;i++){
      const u=-230+random()*1340,v=-850+random()*2000;
      const shore=u-coast(v),y=elevation(u,v);
      if(shore<13||y>142)continue;
      const inTown=u>-145&&u<160&&v>-260&&v<170;
      if(inTown&&random()<.94)continue;
      const density=noise(u/55+8,v/55+12);
      if(random()>smooth(.18,.65,density)*(.95-smooth(90,145,y)*.8))continue;
      const r=1.2+random()*2.2;
      trunks.push([u,v,y+1,.22,2.5,.22,0x8b7b62]);
      if(random()<.58){
        pines.push([u,v,y+2+r*1.1,r*1.4,r*3.6,r*1.4,pick(leaves)]);
      }else{
        crowns.push([u,v,y+2+r*.7,r,r*(.9+random()*.35),r,pick(leaves)]);
      }
    }
    instances(box,houses);
    instances(box,roofs,false);
    instances(trunk,trunks);
    instances(crown,crowns);
    instances(pine,pines);
    renderer.shadowMap.needsUpdate=true;
    render();
  }
  function render(){
    const width=container.clientWidth,height=container.clientHeight;
    if(!width||!height)return;
    const aspect=width/height;
    const half=(window.innerWidth<=700?Math.max(230,330/aspect):230)/zoom;
    camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;
    const target=new THREE.Vector3()
      .addScaledVector(right,(window.innerWidth<=700?-35:0)-panX*(510/height)/zoom)
      .addScaledVector(inland,panY*(510/height)/zoom);
    if(focusTarget)target.add(focusTarget);
    const viewYaw=yaw+cursorYaw;
    camera.position.copy(target).add(new THREE.Vector3(
      Math.sin(viewYaw)*orbitRadius,850+cursorPitch,Math.cos(viewYaw)*orbitRadius
    ));camera.lookAt(target);
    camera.updateProjectionMatrix();
    if(renderedWidth!==width||renderedHeight!==height){
      renderer.setSize(width,height,false);
      renderedWidth=width;renderedHeight=height;
    }
    soaringBirds.update(birdTime);
    renderer.render(scene,camera);
    // Project the actual terrain points into the same camera view as the model.
    const hero=document.querySelector('.streetmap-hero');
    const heroBounds=hero.getBoundingClientRect();
    const bounds=container.getBoundingClientRect();
    const heroBottom=hero.classList.contains('map-expanded')?64:
      hero.querySelector('.search-bar').getBoundingClientRect().bottom-heroBounds.top;
    const markers=[...hero.querySelectorAll('[data-streetmap-anchor]')];
    if(focusedKey)markers.sort((a,b)=>Number(b.dataset.streetmapAnchor===focusedKey)-Number(a.dataset.streetmapAnchor===focusedKey));
    const labelSizes=markers.map(marker=>{
      const label=marker.querySelector('.tag-label');
      return {width:label?.offsetWidth||120,height:label?.offsetHeight||32};
    });
    const occupied=[];
    const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
    const projected=markers.map(marker=>{
      const anchor=anchors[marker.dataset.streetmapAnchor];
      if(!anchor)return null;
      const [u,v,yOverride]=anchor;
      const p=world(u,v,yOverride??elevation(u,v)+.8).project(camera);
      const x=bounds.left-heroBounds.left+(p.x+1)*width/2;
      const y=bounds.top-heroBounds.top+(1-p.y)*height/2;
      return {x,y,pin:{left:x-4,right:x+4,top:y-4,bottom:y+4}};
    });
    markers.forEach((marker,index)=>{
      const point=projected[index];
      if(!point)return;
      const {x,y}=point;
      marker.style.left=x+'px';marker.style.top=y+'px';
      const {width:labelWidth,height:labelHeight}=labelSizes[index];
      const halfLabel=labelWidth/2;
      let lift=null,rect=null,labelX=x;
      if(x>=0&&x<=heroBounds.width&&y<=heroBounds.height-12){
        placement: for(const extra of [0,20,40]){
          for(const shift of [0,-labelWidth*.35,labelWidth*.35]){
            const center=Math.max(halfLabel+8,Math.min(heroBounds.width-halfLabel-8,x+shift));
            const candidate={left:center-halfLabel-3,right:center+halfLabel+3,
              top:y-15-extra-labelHeight-3,bottom:y-15-extra+3};
            if(candidate.top<heroBottom+4)continue;
            if(occupied.some(item=>overlaps(candidate,item)))continue;
            if(projected.some((other,i)=>i!==index&&other&&overlaps(candidate,other.pin)))continue;
            lift=extra;rect=candidate;labelX=center;break placement;
          }
        }
      }
      marker.style.setProperty('--tag-offset',(labelX-x)+'px');
      marker.style.setProperty('--tag-lift',(lift??0)+'px');
      marker.style.opacity=lift===null?'0':'1';
      if(rect)occupied.push(rect);
    });
  }
  function animate(time){
    if(!lastTick)lastTick=time;
    const elapsed=Math.min((time-lastTick)/1000,2);lastTick=time;
    if(!document.hidden&&inView){
      if(rotating)yaw+=elapsed*(Math.PI*2/90);
      if(birdsEnabled)birdTime+=elapsed;
      const ease=1-Math.exp(-elapsed*5);
      cursorYaw+=(targetYaw-cursorYaw)*ease;
      cursorPitch+=(targetPitch-cursorPitch)*ease;
      const settling=Math.abs(targetYaw-cursorYaw)>.001||Math.abs(targetPitch-cursorPitch)>.1;
      if((rotating||birdsEnabled||settling)&&time-lastFrame>=42){render();lastFrame=time;}
    }
    if(!disposed)frameId=requestAnimationFrame(animate);
  }
  // Mouse movement gently changes the viewing angle without requiring a drag.
  const hero=document.querySelector('.streetmap-hero');
  const stage=container.parentElement;
  let drag=null;
  const onDragStart=event=>{
    if(event.button!==0)return;
    drag={x:event.clientX,y:event.clientY};
    stage.setPointerCapture(event.pointerId);
  };
  const onDragMove=event=>{
    if(!drag)return;
    yaw+=(event.clientX-drag.x)*.005;
    panY=Math.max(-200,Math.min(200,panY+event.clientY-drag.y));
    drag={x:event.clientX,y:event.clientY};render();
  };
  const onDragEnd=()=>{drag=null;};
  stage.addEventListener('pointerdown',onDragStart);
  stage.addEventListener('pointermove',onDragMove);
  stage.addEventListener('pointerup',onDragEnd);
  stage.addEventListener('pointercancel',onDragEnd);
  const onPointerMove=event=>{
    if(event.pointerType!=='mouse'||motionPreference.matches||event.buttons)return;
    const bounds=hero.getBoundingClientRect();
    const x=(event.clientX-bounds.left)/bounds.width*2-1;
    const y=(event.clientY-bounds.top)/bounds.height*2-1;
    targetYaw=x*.48;
    targetPitch=-y*105;
  };
  const onPointerLeave=()=>{targetYaw=0;targetPitch=0;};
  hero.addEventListener('pointermove',onPointerMove);
  hero.addEventListener('pointerleave',onPointerLeave);
  const toggle=document.getElementById('rotation-toggle');
  function updateToggle(){
    toggle.textContent=rotating?'Ⅱ':'▶';
    const label=rotating?'Pause map rotation':'Start map rotation';
    toggle.setAttribute('aria-label',label);toggle.title=label;
  }
  toggle.hidden=false;updateToggle();
  toggle.onclick=()=>{rotating=!rotating;updateToggle();};
  const onMotionChange=e=>{
    rotating=!e.matches;
    birdsEnabled=!e.matches;
    if(e.matches){targetYaw=targetPitch=cursorYaw=cursorPitch=0;render();}
    updateToggle();
  };
  motionPreference.addEventListener('change',onMotionChange);
  container.replaceChildren(renderer.domElement);
  const resizeObserver=new ResizeObserver(render);resizeObserver.observe(container);
  const intersectionObserver=new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;lastTick=0;});
  intersectionObserver.observe(container);
  const onVisibilityChange=()=>{lastTick=0;};
  document.addEventListener('visibilitychange',onVisibilityChange);
  frameId=requestAnimationFrame(animate);
  function focusAnchor(key){
    if(key!==null&&!anchors[key])return;
    if(key===null&&focusedKey===null)return;
    if(key!==null){
      if(focusedKey===null)resumeAfterFocus=rotating;
      const [u,v]=anchors[key];
      focusTarget=world(u*.55,v*.55+60);
      focusedKey=key;rotating=false;
    }else{
      focusTarget=null;
      if(focusedKey!==null)rotating=resumeAfterFocus;
      focusedKey=null;
    }
    yaw=initialYaw;zoom=1;panX=panY=0;
    cursorYaw=cursorPitch=targetYaw=targetPitch=0;
    hero.querySelectorAll('[data-streetmap-anchor]').forEach(marker=>{
      marker.classList.toggle('is-focused',marker.dataset.streetmapAnchor===focusedKey);
    });
    updateToggle();render();
  }
  return {setCity,focusAnchor,setView(z,x,y){zoom=z;panX=x;panY=y;render();},
    rotateBy(dx,dy){yaw+=dx*.005;panY=Math.max(-200,Math.min(200,panY+dy));render();},
    dispose(){
      disposed=true;cancelAnimationFrame(frameId);
      resizeObserver.disconnect();intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange',onVisibilityChange);
      hero.removeEventListener('pointermove',onPointerMove);
      hero.removeEventListener('pointerleave',onPointerLeave);
      stage.removeEventListener('pointerdown',onDragStart);
      stage.removeEventListener('pointermove',onDragMove);
      stage.removeEventListener('pointerup',onDragEnd);
      stage.removeEventListener('pointercancel',onDragEnd);
      motionPreference.removeEventListener('change',onMotionChange);
      toggle.onclick=null;
      scene.traverse(o=>{
        if(o.geometry)o.geometry.dispose();
        if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}
      });
      renderer.dispose();renderer.domElement.remove();
    }};
}
export function mountStreetmapScene(){
  const scene=createStreetmapScene();
  scene.setCity(1);
  return scene;
}
