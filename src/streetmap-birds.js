import * as THREE from 'three';

// Small golden-eagle flocks circle selected coastal peaks.
export function createStreetMapFlock(world, elevation) {
  const flock = new THREE.Group();
  const sphere = new THREE.SphereGeometry(1, 12, 8);
  const material = color => new THREE.MeshLambertMaterial({color});
  const plumage = material(0x70513a);
  const crown = material(0xb28a53);
  const underside = material(0x987249);
  const feather = material(0x493728);
  const beak = material(0xd1a04a);
  const eye = material(0x201b16);
  const wingMaterial = new THREE.MeshLambertMaterial({vertexColors:true, side:THREE.DoubleSide});
  const beakShape = new THREE.ConeGeometry(.19,.58,8);
  const dark = new THREE.Color(0x4b3626);
  const light = new THREE.Color(0x987348);
  function oval(parent, mat, x, y, z, sx, sy, sz) {
    const mesh = new THREE.Mesh(sphere, mat);
    mesh.position.set(x,y,z);
    mesh.scale.set(sx,sy,sz);
    parent.add(mesh);
    return mesh;
  }
  function wingGeometry(side) {
    // Cross-sections taper and sweep back toward the primaries.
    const sections = [
      [0,0,0,.72,.20], [.85,.12,.06,.82,.20],
      [1.8,.21,-.08,.72,.16], [2.65,.13,-.38,.57,.12],
      [3.4,.03,-.77,.38,.085], [4.05,-.07,-1.12,.06,.035]
    ];
    const positions=[], colors=[], indices=[];
    const sides=8;
    sections.forEach(([span, y, z, chord, thickness], i) => {
      for(let j=0;j<sides;j++) {
        const a=j/sides*Math.PI*2;
        positions.push(side*span, y+Math.sin(a)*thickness, z+Math.cos(a)*chord);
        const c=dark.clone().lerp(light, Math.max(0,-Math.sin(a))*.8)
          .multiplyScalar(1-i/(sections.length-1)*.22);
        colors.push(c.r,c.g,c.b);
        if(i) {
          const p=(i-1)*sides+j, q=(i-1)*sides+(j+1)%sides;
          const r=i*sides+j, s=i*sides+(j+1)%sides;
          if(side>0) indices.push(p,r,q,q,r,s);
          else indices.push(p,q,r,q,s,r);
        }
      }
    });
    const geometry=new THREE.BufferGeometry();
    geometry.setIndex(indices);
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geometry.computeVertexNormals();
    return geometry;
  }
  const wingShapes=[wingGeometry(-1),wingGeometry(1)];
  function bird() {
    const body=new THREE.Group();
    oval(body,plumage,0,0,0,.62,.55,1.35);
    oval(body,underside,0,-.22,.18,.49,.37,.98);
    oval(body,crown,0,.13,1.08,.45,.43,.52);
    const bill=new THREE.Mesh(beakShape,beak);
    bill.rotation.x=Math.PI/2;
    bill.position.set(0,.08,1.65);
    body.add(bill);
    for(const side of [-1,1]) {
      oval(body,eye,side*.37,.22,1.37,.095,.095,.095);
    }
    for(let j=-2;j<=2;j++) {
      const tail=oval(body,feather,j*.18,-.1,-1.46,.19,.095,.77);
      tail.rotation.y=-j*.13;
    }
    const wings=[];
    [-1,1].forEach((side,index) => {
      const pivot=new THREE.Group();
      pivot.position.set(side*.37,.1,.12);
      pivot.add(new THREE.Mesh(wingShapes[index],wingMaterial));
      for(let j=0;j<4;j++) {
        const tip=oval(pivot,feather,side*(3.05+j*.26),.015-j*.018,-.88-j*.13,
          .115,.065,.65-j*.045);
        tip.rotation.y=side*(.52+j*.13);
      }
      body.add(pivot);
      wings.push(pivot);
    });
    body.scale.setScalar(1.6);
    flock.add(body);
    return {body,wings};
  }
  const formations=[
    {u:300, v:-180, orbitV:-210, count:4, radius:38},
    {u:290, v:80, orbitV:60, count:3, radius:34},
    {u:135, v:325, orbitV:305, count:3, radius:32}
  ].map((peak,index)=>({
    ...peak, index, altitude:elevation(peak.u,peak.v)+6,
    birds:Array.from({length:peak.count},bird)
  }));
  const up=new THREE.Vector3(0,1,0);
  const right=new THREE.Vector3(), correctedUp=new THREE.Vector3();
  const basis=new THREE.Matrix4();
  function update(time) {
    formations.forEach(({u:centerU,orbitV:centerV,altitude,radius:baseRadius,birds,index}) => {
      birds.forEach(({body,wings},i) => {
        const phase=time*(.105+i*.006+index*.008)+i*1.55+index*2.1;
        const radius=baseRadius+i*5;
        const u=centerU+Math.cos(phase)*radius;
        const v=centerV+Math.sin(phase)*radius*.82;
        const y=altitude+i*3+Math.sin(phase*2+i)*2;
        body.position.copy(world(u,v,y));
        const forward=world(-Math.sin(phase)*radius,Math.cos(phase)*radius*.82,
          Math.cos(phase*2+i)*4).normalize();
        right.crossVectors(up,forward).normalize();
        correctedUp.crossVectors(forward,right).normalize();
        basis.makeBasis(right,correctedUp,forward);
        body.quaternion.setFromRotationMatrix(basis);
        body.rotateZ(-.27-Math.sin(phase+i)*.06);
        // Mostly gliding, with occasional shallow wingbeats.
        const beat=Math.sin(time*5.1+i*1.7+index)*(.035+.19*Math.pow(Math.max(0,Math.sin(time*.8+i+index)),8));
        wings[0].rotation.z=-beat;
        wings[1].rotation.z=beat;
      });
    });
  }
  update(0);
  return {group:flock,update};
}

