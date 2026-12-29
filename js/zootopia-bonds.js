// Temporary pose layer, sampled AFTER the GLB mixer. The actor roots keep
// their original parents and world scale throughout a family interaction.
const T=window.THREE;
const {sin,cos,atan2,hypot,min,max,abs,PI}=Math;
const ease=t=>T.MathUtils.smoothstep(t,0,1);
const angle=a=>atan2(sin(a),cos(a));
const point=(p,a,x,y,z)=>new T.Vector3(p.x+x*cos(a)+z*sin(a),p.y+y,p.z+z*cos(a)-x*sin(a));
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const pos=b=>b.getWorldPosition(new T.Vector3());
const palm={boy:.051,father:.083,mother:.062,sister:.037};
const chain=(body,names)=>names.map(n=>body.getObjectByName(n));
const V=T.Vector3,Q=T.Quaternion;
function rig(body,id){
    const limbs=[-1,1].map(sign=>{
        const s=sign===1?".L":".R";
        const [arm,elbow,hand,leg,knee,foot]=chain(body,["UpperArm","Forearm","Hand","Thigh","Shin","Foot"].map(n=>n+s));
        return {arm,elbow,hand,leg,knee,foot,sign};
    });
    const [pelvis,spine,head]=chain(body,["Pelvis","Spine","Head"]);
    const bones=[pelvis,spine,head,...limbs.flatMap(l=>[l.arm,l.elbow,l.hand,l.leg,l.knee,l.foot])];
    if(bones.some(b=>!b))return null;
    const saved=bones.map(b=>({b,p:new V(),q:new Q()}));
    return {body,id,limbs,pelvis,spine,head,
        save(){for(const j of saved){j.q.copy(j.b.quaternion);j.p.copy(j.b.position);}},
        restore(){for(const j of saved){j.b.quaternion.copy(j.q);j.b.position.copy(j.p);}}
    };
}
function aim(bone,from,to,weight){
    const parent=bone.parent.getWorldQuaternion(new Q()).invert();
    const q=new Q().setFromUnitVectors(from.normalize().applyQuaternion(parent),to.normalize().applyQuaternion(parent));
    bone.quaternion.slerp(q.multiply(bone.quaternion),weight);
}
// Law of cosines, with a pole pointing out from the torso. Never elongate
// the bones to catch up to an unreachable target.
function solve(a,b,c,target,pole,weight,extra=0){
    const origin=pos(a),middle=pos(b),end=pos(c);
    const u=middle.distanceTo(origin),v=end.distanceTo(middle)+extra;
    const ray=target.clone().sub(origin);
    const d=T.MathUtils.clamp(ray.length(),abs(u-v)+.0001,u+v-.0001);
    ray.normalize();
    const along=(d*d+u*u-v*v)/(2*d);
    pole.addScaledVector(ray,-pole.dot(ray)).normalize();
    const joint=ray.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(max(0,u*u-along*along)));
    aim(a,middle.sub(origin),joint,weight);
    const elbow=pos(b);
    const reach=origin.addScaledVector(ray,d).sub(elbow);
    aim(b,pos(c).sub(elbow),reach.clone(),weight);
    if(extra)aim(c,new V(0,1,.23).applyQuaternion(c.getWorldQuaternion(new Q())),reach,weight);
}
const direction=(body,x,y,z)=>new V(x,y,z).applyQuaternion(body.getWorldQuaternion(new Q()));
function reach(r,sign,target,w,high=false){
    const {arm,elbow,hand}=r.limbs[sign>0?1:0];
    solve(arm,elbow,hand,target,direction(r.body,sign*.62,-1,high?-.22:-.62),w,palm[r.id]);
}
function bend(r,amount,lean){
    if(amount<.0001)return;
    const feet=r.limbs.map(l=>[pos(l.foot),l.foot.getWorldQuaternion(new Q())]);
    const p=pos(r.pelvis);
    p.y-=amount;
    r.pelvis.position.copy(r.pelvis.parent.worldToLocal(p));
    r.spine.rotateX(lean);
    r.head.rotateX(-lean*.46);
    r.limbs.forEach(({leg,knee,foot},i)=>{
        solve(leg,knee,foot,feet[i][0],direction(r.body,i?.52:-.52,0,1),1);
        foot.quaternion.copy(foot.parent.getWorldQuaternion(new Q()).invert().multiply(feet[i][1]));
    });
}
function interactPose(kind,boy,other,side,t,w){
    const small=other.id==="sister";
    if(kind==="wave"){
        for(const r of [boy,other]){
            const a=r.body.rotation.y,sign=r===boy?-side:side;
            const arm=r.limbs[sign>0?1:0].arm;
            reach(r,sign,point(pos(arm),a,sign*(.09+.07*sin(12*t)),palm[r.id]*3.6,.078),w,true);
            r.head.rotateZ(.07*sin(t*5)*w);
        }
        return;
    }
    if(kind==="hug"){
        bend(small?boy:other,(small?.113:other.id==="father"?.203:.127)*w,.14*w);
        for(const r of [boy,other]){
            const partner=r===boy?other:boy;
            const center=pos(partner.spine);
            r.head.rotateZ((r===boy?1:-1)*.155*w);
            for(const s of [-1,1]){
                const y=r===boy?(small?.106:-.045):(small?.015:.143);
                reach(r,s,point(center,r.body.rotation.y,s*(r===boy?.175:.145),y,.054),w);
            }
        }
        return;
    }
    const holding=kind==="hand";
    const a=holding?side:-side,b=holding?-side:side;
    const ua=boy.limbs[a>0?1:0],ub=other.limbs[b>0?1:0];
    if(!holding&&small)bend(boy,.11*w,.1*w);
    if(holding&&small){
        // Lower the inside shoulder a little for the shortest walking partner.
        const up=pos(boy.head).sub(pos(boy.spine));
        aim(boy.spine,up,direction(boy.body,side*.196,1,0),w);
        boy.head.rotateZ(side*.113*w);
    }
    const start=pos(ua.arm),end=pos(ub.arm);
    const fraction=boy.id==="sister"?.332:small?.609:other.id==="father"?.398:.437;
    const meet=start.lerp(end,fraction);
    if(holding){
        meet.y-=small?.036:.014;
        meet.add(direction(boy.body,0,0,.034+.015*sin(t*4)));
    }else meet.y+=small?.018:.014;
    reach(boy,a,meet,w,true);
    reach(other,b,meet,w,true);
    if(!holding){
        boy.head.rotateX((small?.2:-.18)*w);
        other.head.rotateX((small?-.16:.17)*w);
    }
}
function carryPose(parent,girl,lift,grip,side){
    const a=parent.body.rotation.y;
    const low=parent.id==="mother";
    bend(parent,(low?.31:.38)*(grip-lift),.33*(grip-lift));
    const base=parent.body.position;
    const hip=pos(parent.pelvis);
    const seat=point(base,a,-side*.125,0,.268);
    seat.y=hip.y+(low?.116:.128);
    const child=girl.body;
    const target=point(seat,a,0,-.21,0);
    child.position.lerp(target,lift);
    child.rotation.y=a;
    for(const {leg,knee,foot,sign} of girl.limbs){
        aim(leg,pos(knee).sub(pos(leg)),direction(child,sign*.24,-.09,1),lift);
        aim(knee,pos(foot).sub(pos(knee)),direction(child,sign*.08,-1,.09),lift);
        reach(girl,sign,point(seat,a,.025+sign*.105,.207,.11),lift);
    }
    girl.head.rotateZ(.12*lift);
    const center=pos(girl.pelvis);
    reach(parent,-1,point(center,a,-.112,.074,.044),grip);
    reach(parent,1,point(center,a,.063,-.044,.061),grip);
}
function foldingBench(parent){
    const g=new T.Group(),geo=new T.BoxGeometry(),mats=new Map();
    parent.add(g);
    function plank(color,x,y,z,w,h,d){
        if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color}));
        const m=new T.Mesh(geo,mats.get(color));
        m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);
    }
    for(const x of [-1.24,1.24]){
        for(const z of [-.22,.048])plank(0x215751,x,.206,z,.085,.412,.076);
        plank(0x215751,x,.636,-.27,.085,.622,.081);
        plank(0xe2a34f,x,.96,-.27,.109,.053,.093);
    }
    for(let i=0;i<3;i++){
        plank(0xc57340,0,.39,.037-i*.139,2.93,.066,.132);
        plank(i===2?0xf7bc64:0xe89750,0,.562+i*.144,-.297,2.93,.126,.067);
    }
    g.userData.pads={};
    for(const id of ["boy","sister"]){
        const h=id==="boy"?.219:.307;
        plank(0x235f59,0,h/2,.226,.445,h,.235);
        g.userData.pads[id]=g.children.at(-1);
    }
    return g;
}

export function familyTime({world,player,clear,height,notice}){
    const rigs=new WeakMap();
    let action=null,posed=[],bench;
    function get(body,id){
        if(!rigs.has(body))rigs.set(body,rig(body,id));
        return rigs.get(body);
    }
    function restore(){
        for(const r of posed)r.restore();
        posed.length=0;
    }
    function stop(){
        restore();
        if(!action)return;
        const {kind,child,person,boy,home}=action;
        if(child){
            const body=child.actor.root;
            if(action.lifting)body.position.copy(home);
            if(child.actor.contact)child.actor.contact.visible=true;
        }
        if(kind==="rest"){
            if(bench)bench.visible=false;
            for(const r of action.people){
                r.body.position.copy(r.stand);
                r.body.rotation.y=r.yaw;
            }
        }
        if(boy)player.rotation.y=action.yaw;
        person.detour=person.planning=null;
        action=null;
    }
    const free=(p,ground)=>clear(p.x,p.z)&&abs(height(p.x,p.z)-ground)<.145;
    function line(a,b){
        const n=Math.ceil(gap(a,b)/.125);
        for(let i=1;i<=n;i++){
            const t=i/n;
            if(!free({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t},a.y))return false;
        }
        return true;
    }
    // A folding bench can shift along the path, but never across railings.
    // Probe only on request and include the full width and leg space.
    function findBench(p,cam){
        const offsets=[[0,0],[0,.65],[0,-.65],[-.61,0],[.61,0],[0,1.28],[0,-1.28],
            [-.8,.8],[.8,.8],[-.8,-.8],[.8,-.8],[0,1.86],[0,-1.86]];
        for(const tilt of [0,.48,-.48,1.22,-1.22]){
            const a=cam+tilt;
            candidate: for(const [dx,dz] of offsets){
                const center=point(p,cam,dx,0,dz);
                if(!line(p,center))continue;
                center.y=height(center.x,center.z);
                for(const x of [-1.48,1.48,-1.18,1.18,-.88,.88,-.59,.59,-.29,.29,0]){
                    for(const z of [-.39,-.1,.22,.53]){
                        const pt=point(center,a,x,0,z);
                        if(!clear(pt.x,pt.z)||abs(height(pt.x,pt.z)-center.y)>.064)continue candidate;
                    }
                }
                return {center,a};
            }
        }
        return null;
    }
    function start(kind,person,party,yaw,cam,paired=false){
        stop();
        const boy=get(player,"boy"),other=get(person.actor.root,person.id);
        const child=kind==="carry"?party.find(r=>r.id==="sister"):null;
        const girl=child&&get(child.actor.root,child.id);
        if(!boy||!other||kind==="carry"&&!girl)return false;
        const p=player.position,q=other.body.position;
        const sign=(q.x-p.x)*cos(yaw)-(q.z-p.z)*sin(yaw)>0?1:-1;
        const people=[boy,...party.map(r=>get(r.actor.root,r.id))];
        if(people.some(r=>!r))return false;
        if(kind==="rest"){
            const site=findBench(p,cam);
            if(!site)return false;
            cam=site.a;
            bench??=foldingBench(world.outside);
            bench.position.copy(site.center);bench.rotation.y=cam;bench.visible=true;
            bench.userData.pads.sister.visible=people.some(r=>r.id==="sister");
            for(const r of people){
                r.stand=r.body.position.clone();r.yaw=r.body.rotation.y;
            }
        }
        action={kind,person,child,girl,boy,other,people,side:sign,yaw,cam,t:0,age:0,locked:false,
            home:child?.actor.root.position.clone(),release:false};
        if(kind==="hand"&&paired){
            const mom=party.find(r=>r.id==="mother"),sis=party.find(r=>r.id==="sister");
            if(person.id!=="father"||!mom||!sis){stop();return false;}
            action.pair={mom,sis,mother:get(mom.actor.root,mom.id),little:get(sis.actor.root,sis.id),
                tuck:0,momSpeed:0,sisSpeed:0};
        }
        if(kind==="rest")action.benchCenter=bench.position;
        return true;
    }
    function release(){
        if(!action)return;
        if(action.kind==="carry"&&action.locked) {
            if(!action.release){action.release=true;action.down=max(0,1.4-action.t);}
        }
        else stop();
    }
    function cancel(){
        stop();notice("这边有点挤，找块空地再一起玩吧。");
    }
    // Approach around the leader, without walking through their centre.
    function seek(body,dest,face,leader,dt,avoid){
        const p=body.position,d=gap(p,dest);
        const turn=angle(face-body.rotation.y);
        body.rotation.y+=turn*(1-Math.exp(-dt*13));
        if(d<.016)return true;
        const step=min(d,dt*3.35),a=atan2(dest.x-p.x,dest.z-p.z);
        const before=gap(p,leader);
        for(const dev of [0,.71,-.71,1.31,-1.31,1.69,-1.69]){
            const next=point(p,a+dev,0,0,step);
            if(avoid?.some(q=>gap(next,q)<min(.405,gap(p,q)-.001)))continue;
            if(gap(next,leader)<min(.51,gap(dest,leader)-.018,before-.005)||!line(p,next))continue;
            p.set(next.x,height(next.x,next.z),next.z);break;
        }
        return gap(p,dest)<.025;
    }
    // Children on the inside. Fold the second row behind the first on narrow
    // paths, preserving the hand span instead of stretching either arm.
    function secondRow(s,dt,locked){
        const row=s.pair,p=player.position,side=s.side;
        const m=row.mother.body,g=row.little.body;
        const oldM=m.position.clone(),oldG=g.position.clone();
        const goal=t=>{
            const x=-side*(.65-.69*t),z=-.32-.74*t;
            const child=point(p,s.yaw,x,0,z),adult=point(p,s.yaw,x-side*.46,0,z);
            if(!line(p,child)||!line(p,adult)||!line(child,adult))return null;
            child.y=height(child.x,child.z);adult.y=height(adult.x,adult.z);
            return {child,adult};
        };
        row.hold=max(0,(row.hold||0)-dt);
        const extend=row.hold?row.tuck:max(0,row.tuck-dt*1.6);
        let t=extend,next=goal(t);
        while(!next&&t<1){t=min(1,t+.2);next=goal(t);}
        if(!next)return false;
        if(t>extend)row.hold=.4;
        row.tuck=t;
        const {adult,child}=next;
        if(locked){
            if(gap(oldM,adult)>.85||gap(oldG,child)>.85||!line(oldM,adult)||!line(oldG,child))return false;
            m.position.copy(adult);g.position.copy(child);
            m.rotation.y=g.rotation.y=s.yaw;
        }else{
            const a=seek(m,adult,s.yaw,p,dt,[g.position,s.other.body.position]);
            const b=seek(g,child,s.yaw,p,dt,[m.position,s.other.body.position]);
            s.locked=s.locked&&a&&b&&abs(angle(m.rotation.y-s.yaw))<.14&&abs(angle(g.rotation.y-s.yaw))<.14;
        }
        row.momSpeed=gap(oldM,m.position)/dt;
        row.sisSpeed=gap(oldG,g.position)/dt;
        return true;
    }
    function move(dt,yaw,party){
        if(!action)return;
        const s=action,{kind,other,person,girl,child,side}=s;
        const locked=s.locked;
        if(s.pair&&(!party.includes(s.pair.mom)||!party.includes(s.pair.sis)))return stop();
        s.yaw=yaw;s.age+=dt;
        if(!party.includes(person)||child&&!party.includes(child))return stop();
        const p=player.position;
        if(kind==="rest"){
            s.t+=dt;
            const slots={boy:0,sister:.70,father:-.77,mother:1.42};
            if(party.length===3)Object.assign(slots,{boy:-.35,sister:.35,father:-1.08,mother:1.08});
            else if(party.length===2)Object.assign(slots,{[party[0].id]:-.77,[party[1].id]:.77});
            else slots[person.id]=-.77;
            const base=bench.position;
            for(const r of s.people){
                const [h,z]={boy:[.2,.198],father:[.404,.245],mother:[.358,.298],sister:[.115,.166]}[r.id];
                if(bench.userData.pads[r.id])bench.userData.pads[r.id].position.x=slots[r.id];
                r.body.position.copy(point(base,s.cam,slots[r.id],.423-h,z));
                r.body.rotation.y=s.cam;
            }
            s.locked=true;
            return;
        }
        const hand=kind==="hand",carry=kind==="carry";
        const radius=hand?(person.id==="sister"?.421:.56):carry?.815:kind==="hug"?.327:kind==="five"?.38:.943;
        const target=point(p,yaw,side*radius,0,carry?-.78:kind==="hug"?.181:0);
        const face=carry?yaw-side*.42:hand?yaw:yaw-side*PI/2;
        if(carry&&(!free(target,p.y)||!line(p,target))){
            // Queue behind the boy when there is no room abreast.
            target.copy(point(p,yaw,side*.38,0,-1.26));
        }
        if(!free(target,p.y)||!line(p,target))return cancel();
        if(!hand&&!carry)player.rotation.y+=angle(yaw+side*PI/2-player.rotation.y)*(1-Math.exp(-dt*12));
        const b=other.body,q=b.position;
        const old=q.clone();
        if(s.locked&&hand){
            if(gap(q,target)>.85||!line(q,target))return cancel();
            b.position.copy(target);b.position.y=height(q.x,q.z);b.rotation.y=yaw;
        }else if(!s.locked||carry){
            const arrived=seek(b,target,face,p,dt,s.pair?[s.pair.mother.body.position,s.pair.little.body.position]:null);
            if(carry&&s.locked&&gap(q,p)>2.7)return cancel();
            if(!s.locked&&arrived&&abs(angle(b.rotation.y-face))<.13)s.locked=true;
        }
        s.speed=gap(old,q)/dt;
        if(s.pair&&!secondRow(s,dt,locked))return cancel();
        if(carry){
            const stand=point(q,b.rotation.y,-side*.046,0,.435);
            if(!line(q,stand)){
                // Tuck the child towards the carrier before giving up on
                // a narrow footpath. Keep a valid place to set her down.
                stand.copy(point(q,b.rotation.y,-side*.10,0,.327));
                if(!line(q,stand))return cancel();
            }
            stand.y=height(stand.x,stand.z);
            if(!s.lifting){
                if(seek(girl.body,stand,b.rotation.y,q,dt)&&s.locked)s.lifting=true;
                else s.locked=false;
            }
            if(s.lifting){
                s.home.copy(stand);
                girl.body.position.copy(stand);
            }
        }
        if(!s.locked&&s.age>3.6)return cancel();
        if(!s.locked)return;
        s.t+=dt;
        if(s.release)s.down=(s.down||0)+dt;
        if(s.down>1.38||(!hand&&!carry&&s.t>(kind==="hug"?2.66:1.91)))stop();
    }
    function pose(){
        if(!action?.locked)return;
        const s=action,{kind,boy,other,girl,side,t}=s;
        if(kind==="rest")return;
        posed.push(boy,other);
        if(girl)posed.push(girl);
        if(s.pair)posed.push(s.pair.little,s.pair.mother);
        for(const r of posed)r.save();
        if(kind==="carry"){
            const u=s.release?1.4-s.down:t;
            const lift=ease((u-.46)/.91);
            carryPose(other,girl,lift,ease(u/.46),s.side);
            if(s.child.actor.contact)s.child.actor.contact.visible=lift<.04;
        }else{
            const duration=kind==="hug"?2.66:1.91;
            const w=ease(t/.47)*(kind==="hand"?1:ease((duration-t)/.45));
            interactPose(kind,boy,other,side,t,w);
            if(s.pair){
                const {mother,little}=s.pair;
                bend(mother,.095*w,.045*w);
                mother.spine.rotateZ(-side*.09*w);
                mother.head.rotateZ(side*.07*w);
                interactPose("hand",little,mother,-side,t,w);
            }
        }
    }
    return {start,move,pose,restore,stop,release,get current(){return action;}};
}
export {rig,reach,bend,solve};
