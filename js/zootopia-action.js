import {rig,reach,bend,solve} from "./zootopia-bonds.js?v=3";
const T=window.THREE;
const size={boy:1,father:1.59,mother:1.41,sister:.61};
const handLength={boy:.051,father:.083,mother:.062,sister:.037};
const sole={boy:.088,father:.145,mother:.129,sister:.078};
const V=T.Vector3,Q=T.Quaternion;
export function controls({actor,id}){
    const body=actor.root,r=rig(body,id);
    if(!r)return null;
    const scale=size[id],q=new Q();
    let active=false;
    const local=(x,y,z)=>new V(x,y,z).applyQuaternion(body.getWorldQuaternion(q)).add(body.getWorldPosition(new V()));
    function grip(s){
        const hand=r.limbs[s>0?1:0].hand;
        return new V(0,1,.23).setLength(handLength[id]).applyQuaternion(hand.getWorldQuaternion(q)).add(hand.getWorldPosition(new V()));
    }
    return {scale,r,local,grip,
        begin(){r.save();active=true;},
        reset(){if(active)r.restore();active=false;},
        crouch(d,lean){bend(r,d*scale,lean);},
        hold(sign,target,weight=1){reach(r,sign,target,weight);return grip(sign);},
        pedal(sign,phase){
            const {leg,knee,foot}=r.limbs[sign>0?1:0];
            const start=foot.getWorldPosition(new V()),orientation=foot.getWorldQuaternion(new Q());
            const radius=.057*scale;
            const target=new V(0,radius*(.33+Math.sin(phase)),radius*(.29+Math.cos(phase)));
            const turn=body.getWorldQuaternion(q);
            target.applyQuaternion(turn).add(start);
            solve(leg,knee,foot,target,new V(sign*.21,0,1).applyQuaternion(turn),1);
            foot.quaternion.copy(foot.parent.getWorldQuaternion(q).invert().multiply(orientation));
            const pad=foot.getWorldPosition(start);
            pad.y-=sole[id]+.017;
            return pad;
        }
    };
}
// A link whose two ends can follow animated bones or moving equipment.
const up=new V(0,1,0),axis=new V();
export function span(m,a,b){
    m.position.lerpVectors(a,b,.5);
    m.scale.y=axis.subVectors(b,a).length();
    m.quaternion.setFromUnitVectors(up,axis.normalize());
}
export function bake(parent,g){
    g.updateMatrix();
    for(const child of [...g.children]){
        child.applyMatrix4(g.matrix);parent.add(child);
    }
    g.removeFromParent();
}
