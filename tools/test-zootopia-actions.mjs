// Node 22+. Unlike the navigation tests this exercises the four production rigs.
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
const T=createRequire(import.meta.url)("../js/vendor/three-r149.min.js");
globalThis.window={THREE:T};
const {parseBoy,boyAnimator}=await import("../js/zootopia-boy.js");
const {openVisit}=await import("../js/zootopia-workshops.js");
const {controls}=await import("../js/zootopia-action.js");
const {sit}=await import("../js/zootopia-seats.js");
const outside=new T.Group(),sample=new T.Vector3();
let meshes=0;
const family=Object.entries({boy:1.2,father:1.8,mother:1.6,sister:.8}).map(([id,h])=>{
    const bytes=readFileSync(new URL("../models/characterkit-"+id+".glb",import.meta.url));
    const model=parseBoy(new Uint8Array(bytes).buffer),pose=boyAnimator(model);
    const root=new T.Group(),scale=h/model.height;
    root.add(model.root);root.scale.setScalar(scale);outside.add(root);
    root.traverse(o=>{
        if(!o.isSkinnedMesh)return;
        meshes++;
        const g=o.geometry,n=g.attributes.position.count;
        assert.equal(g.attributes.skinWeight.count,n);
        assert.equal(g.attributes.skinIndex.count,n);
        if(o.material.vertexColors)assert.equal(g.attributes.color.count,n);
        assert.ok(g.index.array.every(i=>i<n));
    });
    const actor={root,animate(t,dt,pace,sit,turn,jump,_,mode){pose(t,dt,pace,sit,turn,jump,mode);}};
    return {id,actor,scale};
});
assert.ok(meshes>0&&meshes<=32,"unexpected family draw count "+meshes);
for(const member of family){
    const {actor,id}=member,m=controls(member);
    sit(actor,id,outside,0,1.23,0,.73);
    actor.animate(0,.1,0,true,0,null,0,"ride");
    const origin=m.r.limbs.map(l=>l.foot.getWorldPosition(new T.Vector3()));
    for(let j=0;j<36;j++){
        m.begin();
        for(const sign of [-1,1]){
            const foot=m.r.limbs[sign>0?1:0].foot;
            const pad=m.pedal(sign,Math.PI*j/18+(sign>0?Math.PI:0));
            const difference=foot.getWorldPosition(sample).sub(pad);
            assert.ok(Math.abs(difference.x)+Math.abs(difference.z)<1e-5);
            assert.ok(difference.y>.07&&difference.y<.17);
        }
        m.reset();
        m.r.limbs.forEach(({foot},i)=>assert.ok(foot.getWorldPosition(sample).distanceTo(origin[i])<1e-6));
    }
    actor.root.position.set(0,0,0);actor.root.rotation.set(0,0,0);
}
const issues=[];
for(const aspect of [334/590,720/428]){
    for(const id of ["market","cafe","bread","fire","clinic","school","fuel","toys","sand","kite","horse","ski"]){
        let buttons,choose,message;
        const visit=await openVisit(id,family,{buttons(names,fn){buttons=names;choose=fn;},say(s){message=s;}});
        const {scene,lens,activity}=visit;
        lens.aspect=aspect;lens.updateProjectionMatrix();
        for(let i=0;i<buttons.length;i++){
            choose(i);
            for(let n=0;n<100;n++){
                activity.tick(.076,i===0&&n<15&&(id==="ski"||id==="horse")?1:0,0,0,.105,1,lens);
                if(n>15&&!message.startsWith("走去"))break;
            }
            assert.ok(!message.startsWith("走去"),id+message);
            scene.updateMatrixWorld();lens.updateMatrixWorld();
            for(const {actor,scale,id:who} of family){
                const o=actor.root;
                assert.ok(o.getWorldScale(sample).toArray().every(s=>Math.abs(s-scale)<1e-6));
                for(const key of ["Head","Hand.L","Foot.R"]){
                    o.getObjectByName(key).getWorldPosition(sample).project(lens);
                    assert.ok(sample.toArray().every(Number.isFinite));
                    if(Math.abs(sample.x)>1||Math.abs(sample.y)>1||sample.z>1)
                        issues.push([id,i,who,key,sample.toArray().map(v=>+v.toFixed(2))]);
                }
            }
        }
        visit.leave();
        for(const {actor} of family)assert.equal(actor.root.parent,outside);
    }
}
assert.deepEqual(issues,[]);
console.log("Four production models,",meshes,"skinned draws, pedal contacts, pose reset and 12 visits in portrait and landscape passed.");
