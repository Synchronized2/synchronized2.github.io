// Additive, one-frame animation. Never move an actor out of its navigation slot.
import {rig,reach,bend,solve} from "./zootopia-bonds.js?v=3";
const T=window.THREE,{sin,cos,atan2,abs}=Math;
const pulse=(t,d)=>T.MathUtils.smoothstep(t,0,.48)*T.MathUtils.smoothstep(d-t,0,.55);
export function company(player,height,clear){
    const cache=new WeakMap(),active=[],footPos=new T.Vector3(),orientation=new T.Quaternion();
    let pair=null,idle=0,index=0;
    const held=[];
    function holdCover(r,person,side){
        const body=r.body,a=body.rotation.y;
        const stick=r.limbs[side>0?1:0].arm.getWorldPosition(new T.Vector3());
        stick.x+=sin(a)*.24;stick.z+=cos(a)*.24;stick.y-=.16;
        if(!cache.has(body))cache.set(body,rig(body,r.id));
        const cover=cache.get(body).cover??=rainCover(body.parent,r.id);
        cover.visible=true;held.push(cover);
        cover.position.copy(stick);
        cover.position.y=body.position.y+person.targetHeight+.125;
        reach(r,side,stick,1);
    }
    function restore(){
        for(const cover of held)cover.visible=false;
        held.length=0;
        for(const r of active){r.restore();if(r.cover)r.cover.visible=false;}
        active.length=0;
    }
    function reset(){restore();pair=null;idle=0;}
    function open(a,b,party){
        const path=new T.Line3(a,b),near=new T.Vector3();
        function between(p){return p!==a&&p!==b&&path.closestPointToPoint(p,true,near).distanceTo(p)<.37;}
        if(between(player.position)||party.some(p=>between(p.actor.root.position)))return false;
        const d=a.distanceTo(b);
        if(d<.69||d>3.2||abs(a.y-b.y)>.17)return false;
        for(let i=1;i<6;i++)if(!clear(a.x+(b.x-a.x)*i/6,a.z+(b.z-a.z)*i/6))return false;
        return true;
    }
    function plan(party,dt,quiet){
        if(!quiet||party.length<2||party.some(p=>p.stride>.12||p.actor.root.position.distanceTo(player.position)>3.6)){
            pair=null;idle=0;return;
        }
        if(pair){
            pair.t+=dt;
            if(pair.t>=4.6||!party.includes(pair.a)||!party.includes(pair.b)){
                pair=null;idle=-2;
            }
            return;
        }
        idle+=dt;
        if(idle<2.1)return;
        idle=0;
        const options=[];
        for(const a of party)for(const b of party)
            if(a!==b&&open(a.actor.root.position,b.actor.root.position,party))options.push({a,b,t:0});
        if(options.length)pair=options[index++%options.length];
    }
    function partner(p){return p===pair?.a?pair.b:p===pair?.b?pair.a:null;}
    function animate(body,id,time,pace,turn,person,rain=false){
        if(!cache.has(body))cache.set(body,rig(body,id));
        const r=cache.get(body);
        if(!r)return;
        r.save();active.push(r);
        const other=person&&partner(person);
        const phase=time*2.35+active.length*1.8;
        const run=T.MathUtils.smoothstep(pace,.72,1.43);
        r.spine.rotateX(.14*run+.012*sin(phase));
        r.head.rotateY(.32*turn+.085*sin(phase*.54)*(1-Math.min(1,pace)));
        r.head.rotateX(-.066*run);
        if(rain&&person&&id!=="sister"){
            holdCover(r,person,id==="father"?1:-1);
        }else if(other){
            const t=pair.t,w=pulse(t,4.6),child=id==="sister",low=other.id==="sister";
            const reply=person===pair.a?t-.52:t-2.1;
            const nod=pulse(reply,1.82);
            if(low)bend(r,.105*w,.13*w);
            r.head.rotateX((low?.28:child?-.31:0)*w+.088*nod*sin(reply*7));
            r.head.rotateZ(.065*w*sin(phase));
            const a=body.rotation.y,p=body.position,q=other.actor.root.position;
            if(nod>0&&cos(a-atan2(q.x-p.x,q.z-p.z))>.9){
                const side=person===pair.a?1:-1;
                const hand=r.limbs[side>0?1:0].arm.getWorldPosition(new T.Vector3());
                const x=side*(.14+.062*sin(reply*10)),z=child?.094:.155;
                hand.x+=cos(a)*x+sin(a)*z;hand.z+=cos(a)*z-sin(a)*x;
                hand.y+=child?.1:low?-.09:.19;
                reach(r,side,hand,nod,true);
            }
        }
        // Lift only the uphill foot, retaining ankle rotation and clip stride.
        const p=body.position;
        if(height(p.x+.22,p.z)===p.y&&height(p.x-.22,p.z)===p.y&&
           height(p.x,p.z+.22)===p.y&&height(p.x,p.z-.22)===p.y)return;
        for(const l of r.limbs){
            l.foot.getWorldPosition(footPos);
            const rise=height(footPos.x,footPos.z)-p.y;
            if(rise<.004||rise>.13)continue;
            l.foot.getWorldQuaternion(orientation);footPos.y+=rise;
            solve(l.leg,l.knee,l.foot,footPos,new T.Vector3(.24*l.sign,0,1).applyQuaternion(body.quaternion),1);
            l.foot.quaternion.copy(l.foot.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(orientation));
        }
    }
    return {plan,partner,animate,restore,reset,holdCover};
}

// Two pooled parasols, attached to the outdoor scene rather than the skeleton.
function rainCover(parent,id){
    const g=new T.Group(),cloth=new T.MeshStandardMaterial({
        color:id==="father"?0x389cc8:0xed6580,side:T.DoubleSide,transparent:true,opacity:.58,depthWrite:false});
    const trim=new T.MeshStandardMaterial({color:0xffdc80});
    function add(geo,mat,y){
        const m=new T.Mesh(geo,mat);m.position.y=y;g.add(m);return m;
    }
    add(new T.SphereGeometry(.51,12,5,0,Math.PI*2,0,1.53),cloth,0).scale.y=.42;
    add(new T.CylinderGeometry(.011,.011,1.13,8),trim,-.33);
    add(new T.SphereGeometry(.034,8,6),trim,.24);
    add(new T.TorusGeometry(.51,.012,6,24),trim,.009).rotation.x=Math.PI/2;
    g.name=id+" · 雨伞";parent.add(g);return g;
}
