import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
const T=createRequire(import.meta.url)("../js/vendor/three-r149.min.js");
globalThis.window={THREE:T};
const {parseBoy,boyAnimator}=await import("../js/zootopia-boy.js");
const {familyTime}=await import("../js/zootopia-bonds.js");
const outside=new T.Group();
const lineup=Object.entries({boy:1.2,father:1.8,mother:1.6,sister:.8}).map(([id,h])=>{
    const model=parseBoy(new Uint8Array(readFileSync(new URL("../models/characterkit-"+id+".glb",import.meta.url))).buffer);
    const root=new T.Group(),scale=h/model.height;
    root.add(new T.Group(),model.root);
    root.scale.setScalar(scale);
    outside.add(root);
    return {id,actor:{root,contact:root.children[0],animate:boyAnimator(model)},scale};
});
const player=lineup[0].actor.root,party=lineup.slice(1);
let blocked=false;
const bond=familyTime({player,world:{outside},clear:()=>!blocked,height:()=>0,notice(){}});
const pos=b=>b.getWorldPosition(new T.Vector3());
const palm=(r,s)=>{const b=r.limbs[s>0?1:0].hand;return new T.Vector3(0,1,.23).normalize()
    .applyQuaternion(b.getWorldQuaternion(new T.Quaternion())).multiplyScalar({boy:.051,father:.083,mother:.062,sister:.037}[r.id]).add(pos(b));};
for(const person of party)for(const kind of ["hand","hug","five","wave","carry","rest"]){
    if(person.id==="sister"&&kind==="carry")continue;
    for(const [i,r] of lineup.entries()){
        const body=r.actor.root;
        body.position.set([0,-.9,.9,0][i],0,[0,-.85,-.85,-1.8][i]);body.rotation.set(0,0,0);
    }
    assert.ok(bond.start(kind,person,party,0,0));
    let seen=false,miss=0;
    for(let n=0;n<250;n++){
        const dt=1/45;
        bond.restore();
        if(n>100&&["hand","carry"].includes(kind))player.position.z+=dt*2.5;
        const yaw=n>110&&["hand","carry"].includes(kind)?Math.min(.7,(n-110)*dt*2):0;
        bond.move(dt,yaw,party);
        const s=bond.current;
        if(!s)break;
        for(const r of lineup)r.actor.animate(n*dt,dt,n>100?.56:0,kind==="rest",0,null,"walk");
        bond.pose();
        outside.updateMatrixWorld();
        if(!s.locked||s.t<.68)continue;
        seen=true;
        for(const r of lineup){
            assert.ok(r.actor.root.matrixWorld.elements.every(Number.isFinite));
            assert.ok(Math.abs(r.actor.root.getWorldScale(new T.Vector3()).y-r.scale)<1e-6);
        }
        if(kind==="hand"||kind==="five"&&s.t<1.21){
            const a=kind==="hand"?s.side:-s.side,b=-a;
            miss=Math.max(miss,palm(s.boy,a).distanceTo(palm(s.other,b)));
        }
        if(kind==="carry"&&s.t>1.55&&!s.release){
            assert.ok(s.girl.body.position.y>.55);
            if(n>137)bond.release();
        }
    }
    console.log(kind,person.id,seen,miss);
    assert.ok(miss<.032,kind+" palm separation "+person.id+" "+miss);
    if(kind==="carry")assert.equal(bond.current,null,"release failed");
    assert.ok(seen);
    bond.stop();
    for(const {actor} of lineup){
        assert.equal(actor.root.parent,outside);
        assert.ok(actor.root.children[0].visible);
        assert.equal(actor.root.position.y,0);
    }
}

// An obstruction during a hold must leave two independent walking bodies.
assert.ok(bond.start("hand",party[0],party,0,0));
blocked=true;
bond.move(.05,0,party);
assert.equal(bond.current,null);

assert.ok(!bond.start("rest",party[0],party,0,0));
player.position.set(0,0,0);
const nearTree=familyTime({player,world:{outside},height:()=>0,notice(){},
    clear:(x,z)=>Math.hypot(x-1.46,z+.25)>.52});
assert.ok(nearTree.start("rest",party[0],party,0,0));
assert.ok(nearTree.current.benchCenter.distanceTo(player.position)>.1);
nearTree.move(.06,0,party);
nearTree.stop();
assert.ok(player.position.length()<1e-6);

// Standing conversations must not move root transforms or leak into a seat.
const {company}=await import("../js/zootopia-company.js");
const social=company(player,()=>0,()=>true);
player.position.set(0,0,0);
for(const [i,r] of party.entries()){
    r.stride=0;r.targetHeight=[1.8,1.6,.8][i];
    r.actor.root.position.set(i===2?0:i?1:-1,0,i===2?1:0);
}
for(let i=0;i<32;i++)social.plan(party,.08,true);
assert.equal(social.partner(party[0]),party[2]);
const head=party[0].actor.root.getObjectByName("Head"),before=head.quaternion.clone();
for(let i=0;i<49;i++){
    social.plan(party,.08,true);
    for(const p of party)social.animate(p.actor.root,p.id,i*.08,0,0,p);
    assert.ok(Number.isFinite(head.quaternion.w));
    social.restore();
    assert.ok(head.quaternion.equals(before));
}
social.plan(party,.08,false);
assert.equal(social.partner(party[0]),null);
for(let i=0;i<3;i++){
    for(const p of party)social.animate(p.actor.root,p.id,1,1,0,p,true);
    assert.equal(outside.children.filter(o=>o.name.includes("雨伞")&&o.visible).length,2);
    social.restore();
    assert.equal(outside.children.filter(o=>o.name.includes("雨伞")&&o.visible).length,0);
}
console.log("Conversation clearance, interruption, bone reset and reusable rain covers passed.");

const {rainwear}=await import("../js/zootopia-rainwear.js");
const dress=rainwear();
for(let i=0;i<4;i++){
    dress(true,player,party);
    const pieces=[];
    outside.traverse(o=>{if(/雨[帽衣]$/.test(o.name))pieces.push(o);});
    assert.equal(pieces.length,4);
    for(const m of pieces){
        assert.ok(m.visible&&["Head","Spine"].includes(m.parent.name));
        assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
    }
    dress(false,player,party);
    assert.ok(pieces.every(m=>!m.visible));
}
console.log("Both children's hoods and coats reuse four meshes and reset indoors.");

blocked=false;
for(const side of [-1,1]){
    lineup.forEach(({actor:{root}},i)=>{
        root.position.set([0,side*.91,-side*.91,0][i],0,[0,-.88,-.88,-1.84][i]);root.rotation.set(0,0,0);
    });
    assert.ok(bond.start("hand",party[0],party,0,0,true));
    let worst=0,count=0;
    for(let i=0;i<180;i++){
        bond.restore();
        const yaw=Math.max(0,i-60)*.048;
        player.rotation.y=yaw;
        if(i>60){player.position.x+=Math.sin(yaw)*.054;player.position.z+=Math.cos(yaw)*.054;}
        bond.move(1/45,yaw,party);
        for(const r of lineup)r.actor.animate(i/45,1/45,i>60?.65:0,false,0,null,"walk");
        bond.pose();
        const s=bond.current;
        assert.ok(s);
        if(s.t<.6)continue;
        count++;
        worst=Math.max(worst,palm(s.pair.little,-side).distanceTo(palm(s.pair.mother,side)));
    }
    console.log("second pair",side,count,worst);
    assert.ok(count>100&&worst<.035);
    bond.release();
    assert.equal(bond.current,null);
}

const {keepBuildingsOutsideCamera}=await import("../js/zootopia-world.js");
const focus=new T.Vector3(-16,1.2,5);
let lastX;
for(let i=0;i<90;i++){
    const eye=new T.Vector3(-16+(i%2?.012:-.012),2,0);
    keepBuildingsOutsideCamera(focus,eye);
    assert.ok(Math.abs(eye.x+16)>1);
    if(i)assert.ok(Math.abs(eye.x-lastX)<.1);
    lastX=eye.x;
}
const {createHousehold}=await import("../js/zootopia-household.js");
const indoor=createHousehold({scene:new T.Group(),residents:party,player:player.position});
indoor.add(party[0],[.365,1]);
const body=indoor.guests.get("father").body;
const cam={position:new T.Vector3(0,1,0)},target=new T.Vector3(0,1,2);
for(let i=0;i<90;i++){
    body.position.x=i%2?.395:.365;
    indoor.unobstruct(cam,target,true,1/60);
    assert.equal(body.visible,false);
}
body.position.x=.62;
for(let i=0;i<12;i++)indoor.unobstruct(cam,target,true,1/60);
assert.ok(body.visible);
indoor.restore();
console.log("90 camera-side crossings and 90 indoor occlusion crossings stable.");

let narrow=false;
const lane=familyTime({player,world:{outside},clear:(x,z)=>z<3||z>6||x<.59,height:()=>0,notice(){}});
lineup.forEach(({actor:{root}},i)=>{
    root.position.set([0,-.91,.91,0][i],0,[0,-.88,-.88,-1.84][i]);
    root.rotation.set(0,0,0);
});
lane.start("hand",party[0],party,0,0,true);
for(let i=0;i<140;i++){
    if(i>=30)player.position.z+=.1;
    narrow=player.position.z>4.2&&player.position.z<6;
    lane.move(.04,0,party);
    assert.ok(lane.current);
    if(narrow)assert.ok(lane.current.pair.mother.body.position.x<.59);
}
assert.equal(lane.current.pair.tuck,0);
lane.move(.04,0,party.slice(0,2));
assert.equal(lane.current,null);
console.log("Narrow approach, return to full width and party change passed.");
