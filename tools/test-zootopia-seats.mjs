// node tools/test-zootopia-seats.mjs
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
const T=createRequire(import.meta.url)("../js/vendor/three-r149.min.js");
globalThis.window={THREE:T};
const {parseBoy,boyAnimator}=await import("../js/zootopia-boy.js");
const {seatBody,sizeCabin,footboard}=await import("../js/zootopia-seats.js");
const floor=new T.Group(),shell=new T.Group(),seat=new T.Group();
floor.add(shell);
shell.add(seat);
seat.position.set(.236,-.43,.3);
seat.rotation.y=Math.PI;
const p=new T.Vector3();
const bounds=root=>{
    const box=new T.Box3();
    root.traverse(o=>{
        if(!o.isSkinnedMesh)return;
        o.skeleton.update();
        for(let j=0;j<o.geometry.attributes.position.count;j++){
            p.fromBufferAttribute(o.geometry.attributes.position,j);
            o.boneTransform(j,p);
            box.expandByPoint(p.applyMatrix4(o.matrixWorld));
        }
    });
    return box;
};
for(const [id,height] of Object.entries({boy:1.2,father:1.8,mother:1.6,sister:.8})){
    const bytes=readFileSync(new URL("../models/characterkit-"+id+".glb",import.meta.url));
    const model=parseBoy(new Uint8Array(bytes).buffer),pose=boyAnimator(model);
    const root=new T.Group(),base=height/model.height;
    root.scale.setScalar(base);
    root.add(model.root);
    floor.add(root);
    let span;
    for(const factor of [1,1.2,1.5,1]){
        shell.rotation.set(.12,.58,.23);
        sizeCabin(shell,[seat],factor);
        seatBody(root,id,seat);
        footboard(root,id,seat);
        pose(.3,.1,0,true,0,null,"flight");
        floor.updateMatrixWorld(true);
        const actual=root.getWorldScale(p);
        assert.ok(actual.distanceTo(new T.Vector3(base,base,base))<1e-8,id+" changed size");
        shell.rotation.set(0,0,0);
        floor.updateMatrixWorld(true);
        const box=bounds(root);
        const foot=seat.children.find(o=>o!==root);
        if(id==="boy"||id==="sister"){
            const gap=box.min.y-foot.getWorldPosition(p).y-.022;
            assert.ok(gap>=0&&gap<.01,id+" footboard clearance "+gap);
        }
        const body=box.getSize(new T.Vector3());
        span??=body;
        assert.ok(body.distanceTo(span)<1e-5,id+" seated rig stretched");
        assert.ok(box.max.y-seat.getWorldPosition(p).y<1.337,id+" hits train roof");
        floor.add(root);
        assert.equal(seat.children.length,0);
        root.position.set(0,0,0);
        pose(.5,.1,0,false,0,null,"walk");
        floor.updateMatrixWorld(true);
        assert.ok(Math.abs(bounds(root).getSize(p).y-height)<.01,id+" changed after exit");
    }
}
console.log("Four animated GLBs keep walking scale through 16 mounts and exits.");
