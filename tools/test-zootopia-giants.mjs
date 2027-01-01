import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
const T=createRequire(import.meta.url)("../js/vendor/three-r149.min.js");
globalThis.window={THREE:T};
const {buildAdventure,stepAdventure}=await import("../js/zootopia-adventure.js");
const hall=buildAdventure("giants"),{scene,rig,exhibits}=hall;
const names=["吞海者","陆食者","食天者","布鲁普","玛雅","利维坦","克拉肯","宇宙红鱼"];
const creatures=names.map(name=>scene.getObjectByName(name));
const cam=new T.PerspectiveCamera(55,1.85,.05,900);
const step=(time,dt=.04,view=0,yaw=0,tilt=.33,x=0,y=0)=>{
    const status=stepAdventure(hall,[],cam,dt,x,y,yaw,tilt,1,time,view);
    scene.updateMatrixWorld(true);
    assert.ok(!status[2]&&cam.matrixWorld.elements.every(Number.isFinite));
    return status[1];
};
hall.start([]);
assert.equal(step(0,0),names[0]+" 1/8");
assert.ok(creatures.slice(2).every(g=>!g.children.length),"distant animals were built on entry");
assert.ok(!scene.getObjectByName("展窗 · "+names.at(-1)));
const original=creatures[0].children[0];
const stops=[];
let prev=0;
for(let i=0;i<5630;i++){
    const label=step(.04*i);
    assert.ok(creatures.filter(g=>g.visible).length<=3);
    const x=rig.position.x;
    assert.ok(Math.abs(x-prev)<.43,"tram jumped");
    prev=x;
    if(!label.startsWith("前往")&&label!==stops.at(-1))stops.push(label);
}
const labels=names.map((n,i)=>n+" "+(i+1)+"/"+names.length);
assert.deepEqual(stops,[...labels,...labels.slice(0,-1).reverse()]);
hall.start([]);
exhibits.pause();
const point=new T.Vector3(),offset=new T.Vector3();
for(let k=0;k<names.length;k++){
    const animal=creatures[k];
    const bounds=new T.Box3();
    for(let i=0;i<320;i++){
        assert.equal(step(.31*i),labels[k]);
        assert.equal(rig.position.x,k*26);
        animal.traverse(mesh=>{
            if(!mesh.isMesh)return;
            const pos=mesh.geometry.attributes.position;
            const morph=mesh.geometry.morphAttributes.position||[];
            for(let v=0;v<pos.count;v++){
                point.fromBufferAttribute(pos,v);
                morph.forEach((attr,j)=>point.addScaledVector(offset.fromBufferAttribute(attr,v),mesh.morphTargetInfluences[j]));
                bounds.expandByPoint(point.applyMatrix4(mesh.matrixWorld));
            }
        });
    }
    console.log(names[k],"tank bounds",bounds.min.toArray(),bounds.max.toArray());
    assert.ok(bounds.min.y>1.95&&bounds.max.y<12.55);
    assert.ok(bounds.min.z>4.65&&bounds.max.z<24.55);
    assert.ok(bounds.min.x>k*26-11.4&&bounds.max.x<k*26+11.4);
    point.copy(animal.position).project(cam);
    assert.ok(exhibits.tap(point,cam)&&exhibits.close);
    for(const aspect of [.46,.72,1,1.86,2.16]){
        cam.aspect=aspect;cam.fov=aspect<.84?72:55;cam.updateProjectionMatrix();
        step(2);
        assert.ok(!rig.visible&&!hall.land.visible);
        assert.equal(creatures.filter(g=>g.visible).length,1);
        assert.ok(exhibits.tap(animal.position.clone().project(cam),cam));
        const first=cam.position.clone();
        step(3,.1,0,0,.33,1,1);
        assert.ok(first.distanceTo(cam.position)>.1);
        for(let j=0;j<36;j++){
            step(4+j*.15,.04,0,j*Math.PI/18,.33);
            assert.ok(cam.position.distanceTo(animal.position)>9);
            assert.ok(Math.abs(animal.position.clone().project(cam).x)<.48);
        }
        step(5,.03,1);
        assert.ok(rig.visible&&hall.land.visible&&cam.position.z<3.45);
        assert.equal(rig.position.x,26*k);
    }
    exhibits.inspect();exhibits.next();
}
hall.start([]);
assert.ok(!exhibits.paused&&!exhibits.close);
assert.equal(step(0),labels[0]);
assert.equal(creatures[0].children[0],original);
exhibits.next(-1);
assert.equal(step(1),labels.at(-1));
assert.ok(exhibits.paused);
exhibits.next();
assert.equal(step(2),labels[0]);
const worker=readFileSync(new URL("../sw.js",import.meta.url),"utf8");
for(const [file,dependency] of [["zootopia","trip"],["zootopia-trip","adventure"],["zootopia-adventure","giants"]]){
    const src=readFileSync(new URL("../js/"+file+".js",import.meta.url),"utf8");
    const ref=src.match(new RegExp("zootopia-"+dependency+"\\.js\\?v=\\d+"))?.[0];
    assert.ok(ref&&worker.includes(ref),"missing cached "+dependency);
}
console.log("Eight exhibits, tram reversal, pausing, gestures, five aspect ratios and re-entry passed.");
