import * as T from 'three';
// Background geometry for the reverse angles in the native cut.
export function dress({SETS,REFS,CHARS,PROPS}) {
  const paint=(color,emit=0,power=0)=>new T.MeshStandardMaterial({color,emissive:emit,emissiveIntensity:power});
  const wood=paint(0x491f23), roof=paint(0x212133), stone=paint(0x514952), reed=paint(0xa66c43);
  const amber=paint(0xffbd68,0xff690d,3), paper=paint(0xf49e66,0xff5b12,1.4), night=paint(0x0e1829);
  const group=(parent,name,x,y,z)=>{
    const g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;
  };
  const block=(g,mat,x,y,z,w,h,d,angle=0)=>{
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mat);mesh.position.set(x,y,z);
    mesh.rotation.z=angle;g.add(mesh);return mesh;
  };
  function lamp(g,x,y,z){
    const chain=group(g,'Silk lantern',x,y,z);
    block(chain,roof,0,.72,0,.034,1,.034);
    const lantern=new T.Mesh(new T.CylinderGeometry(.28,.29,.63,8),paper);
    chain.add(lantern);
    for(const s of [-1,1])block(chain,roof,0,s*.33,0,.51,.07,.51);
    block(chain,amber,0,-.5,0,.068,.27,.068);
  }
  for(const side of [-1,1]){
    const wall=group(SETS[10],'Burnt west gallery',side*14,0,0);
    wall.rotation.y=side>0?-Math.PI/2:Math.PI/2;
    block(wall,stone,0,1,0,36,2,1.4);
    block(wall,wood,0,3.1,0,35,2.3,.75);
    for(let j=-4;j<=4;j++){
      block(wall,roof,j*4,3,.5,.26,4,.36);
      block(wall,reed,j*4,4.75,.52,.48,.27,.64);
      block(wall,roof,j*4,5.1,0,4.2,.62,2.1,j%3*.03);
      if(j%2)lamp(wall,j*4,3.68,1.15);
    }
    const gate=group(SETS[10],'Watchtower',side*5.6,0,-9);
    block(gate,wood,0,5,2,1.05,10,1.1);
    for(const y of [.5,8.4,9.1])block(gate,reed,0,y,2,1.22,.32,1.32);
    lamp(gate,-side,7,2.67);
    lamp(SETS[7],side*3.6,5.85,-4);
    const tower=group(SETS[13],'Street frontage',side*7.69,0,0);
    for(let i=0;i<7;i++){
      block(tower,night,0,1.7+i*2.28,-4,.18,.17,23);
      for(let j=0;j<6;j++){
        const lit=(i*27+j*7)%13===1;
        block(tower,lit?paper:night,0,2.7+i*2.28,5-j*3.6,.16,1.35,2.24);
      }
    }
    const alley=group(REFS.sc4Alley,'Utility risers',side*4.4,0,-5);
    for(let j=0;j<3;j++)block(alley,night,0,4,j*.42,.19,8,.19);
    block(alley,night,0,5.78,1.5,.56,.52,2.4);
    block(alley,amber,-side*.32,5.64,1.5,.24,.23,2.2);
  }
  // Break the rectangular window shadow into a horned outline and two runners.
  const shadow=REFS.sc12WindowShadow;
  shadow.geometry=new T.ShapeGeometry(new T.Shape([
    [-2,-1.75],[-2,-.43],[-1.17,-.18],[-.92,.45],[-1.15,1.27],[-.45,.84],
    [.48,.84],[1.25,1.48],[.95,.28],[1.08,-.1],[2,-.42],[2,-1.75]
  ].map(([x,y])=>new T.Vector2(x,y))));
  for(const runner of REFS.sc12FleeSil){
    runner.scale.setScalar(.76);
    block(runner,runner.material,0,.46,0,.24,.24,.06);
    for(const side of [-1,1]){
      block(runner,runner.material,side*.15,-.44,0,.095,.42,.06,side*.46);
      block(runner,runner.material,side*.19,.11,0,.10,.27,.06,side*.91);
    }
  }
  // Extend the cavern on the camera side to make room for the side-on strike.
  REFS.sc9FireCave.children[0].position.x=-13;
  const rear=REFS.sc9FireCave.children[0].clone();
  rear.position.set(0,5,-10);
  rear.rotation.y=Math.PI/2;
  rear.scale.z=1.5;
  REFS.sc9FireCave.add(rear);
  const arch=group(SETS[10],'Scorched arch',0,0,-9);
  for(let i=0;i<3;i++)block(arch,i===1?reed:roof,0,9.4+i*.44,2,13+i,.46,1.6+i*.62);
  for(let i=0;i<15;i++)block(arch,roof,i*.8-5.6,9.08,2.6,.26,.46,1.75);
  // Articulated hems share an edge pivot so trim sticks to fabric.
  const torso=CHARS.hero_martial.torso;
  for(const suffix of ['Skirt_L','Skirt_R','Back']){
    const p=group(torso,'Coat hinge '+suffix,0,.1,0);
    for(const ch of [...torso.children]){
      if(ch.name.endsWith('_Cloth'+suffix)||ch.name.endsWith('_Cloth'+suffix.replace('Skirt','Hem'))||
          (suffix==='Back'&&ch.name.endsWith('_ClothBackHem'))){
        ch.position.y-=.1;p.add(ch);
      }
    }
  }
}
export function wind(S,t){
  const speed=S.windUniforms.uWindStrength.value;
  const member=S.CHARS.hero_martial;
  for(const ch of member.torso.children){
    if(!ch.name.startsWith('Coat hinge'))continue;
    const delay=ch.name.endsWith('L')?-.4:ch.name.endsWith('R')?.4:1.3;
    ch.rotation.x=(.052+speed*.12)*(.6+.4*Math.sin(t*5.4+delay))-.22*member.torso.rotation.x;
    if(!ch.name.endsWith('Back'))ch.rotation.x*=-1;
    ch.rotation.z=-.08*member.torso.rotation.y+.016*Math.cos(t*4+delay);
  }
}
