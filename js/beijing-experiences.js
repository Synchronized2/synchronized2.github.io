import {kit} from "./beijing-kit.js";
const {group, box, cyl, ball, beam, batch, sign, glow} = kit;
const T = window.THREE;
const pi = Math.PI, gold=0xffc44a, dark=0x243948, red=0xb53f33, cream=0xffe4ac;

function specialEffects(root) {
    const stage = group(root,0,0,-8);
    box(stage,dark,0,5,-4.5,15,10,.5);
    box(stage,0x227a98,0,.22,0,15,.38,9);
    for(let i=-3; i<=3; i++) {
        const h = 3+Math.cos(i*4.7)*1.82;
        box(stage,0x506780,i*1.96,h/2+.41,-3.6,1.86,h,1.1);
        for (let y=1; y<h; y+=.83) for(let j=-1; j<=1; j++){
            box(stage,glow(0xffc977),i*1.96+j*.43,y,-3,.24,.4,.03);
        }
    }
    for(const s of [-1,1]) {
        box(stage,red,7.52*s,5,0,.6,10,9.5);
        cyl(stage,red,s*7,4.5,4.5,.67,.72,9);
        for(const y of [.44,8.5]) cyl(stage,gold,s*7,y,4.5,.8,.81,.43);
    }
    box(stage,dark,0,9.46,0,15.9,1.62,10);
    sign(stage,"灯光，摄像，开拍！",0,9.52,5.1,10,1.31,"#8f302c");
    for(let i=-12;i<=12;i++) ball(stage,glow(gold),i*.6,8.75,5,.09);
    batch(stage);
    const tug = group(stage);
    box(tug,red,0,0,0,4.6,.62,1.4);
    box(tug,cream,.48,.76,0,2.03,1.24,1.26);
    box(tug,dark,.48,1.04,0,2.1,.52,1.32);
    box(tug,cream,.48,1.38,0,2.34,.15,1.61);
    cyl(tug,dark,1.14,1.86,0,.23,.28,.92);
    beam(tug,cream,[-1,0,0],[-1,2.6,0],.058);
    for(let i=-3;i<=3;i++) ball(tug,dark,i*.62,-.05,.69,.245,.245,.13);
    batch(tug);
    const fire = group(stage);
    for(let i=0;i<35;i++) {
        const x = Math.sin(i*43.2)*5.7;
        cyl(fire,glow(i%2 ? 0xff7731 : 0xffce54),x,1,-2+i%3*.41,.015,.32,1.34+Math.sin(i)*.73,6);
    }
    batch(fire);
    const flash = new T.PointLight(0xbceaff,0,17);
    flash.position.set(0,4,1);
    stage.add(flash);
    return {
        duration:14, blocks:[[0,-8,15.6,10]],
        update(seconds,t) {
            const p = t ?? 0;
            const wave = Math.sin(p*pi);
            tug.position.set(t==null ? 0 : 6*Math.cos(p*pi),.85+wave*Math.abs(Math.sin(19*p)),1+.7*wave);
            tug.rotation.z = (.06+wave*.48)*Math.sin(seconds*3);
            flash.intensity = wave*7*Math.pow(Math.max(0,Math.sin(p*76)),15);
            fire.visible = p>.36;
            fire.scale.y = Math.max(.01,Math.sin((p-.36)/.64*pi))*(1.63+.46*Math.sin(seconds*18));
        },
        camera(t,first,eye,target) {
            eye.set(first ? -2.4 : 4*Math.cos(t*pi),first ? 1.9 : 4.45,first ? .1 : 4);
            target.set(tug.position.x*.55,2.25,-8);
        }
    };
}

function safari(root) {
    const jeep = group(root);
    box(jeep,0x266e5d,0,.72,0,1.94,.67,3.31);
    box(jeep,0xe0a34d,0,.99,0,2.03,.12,3.35);
    box(jeep,dark,0,.68,-1.69,1.15,.35,.07);
    for (const s of [-1,1]) {
        ball(jeep,glow(cream),s*.75,.74,-1.67,.145);
        for(const z of [-1.06,1.06]) {
            cyl(jeep,dark,s, .43,z,.49,.49,.31).rotation.z = pi/2;
            cyl(jeep,0xa1a8a2,s*1.16,.43,z,.24,.24,.04).rotation.z = pi/2;
            beam(jeep,dark,[s*.93,1,z],[s*.93,2.28,z],.057);
        }
        box(jeep,0x815137,0,1.35,s*.62+.26,1.71,.73,.2);
    }
    box(jeep,0xe4c792,0,2.35,0,2.13,.15,2.5);
    batch(jeep);
    const path = new T.CatmullRomCurve3([[0,-3],[2,-9],[9,-13],[20,-13],[25,-9],[26,-3],[23,2],
        [20,2.2],[24,-5],[20,-13],[4,-13],[-2,-8],[-2,-3.5]].map(([x,z])=>new T.Vector3(x,.04,z)),true);
    const dir = new T.Vector3();
    return {
        duration:25, blocks:[[0,-3,2.36,3.4]],
        update(seconds,t) {
            path.getPointAt(t??0,jeep.position);
            path.getTangentAt(t??0,dir);
            jeep.rotation.y = Math.atan2(-dir.x,-dir.z);
            jeep.position.y += .032*Math.sin(seconds*13);
        },
        camera(t,first,eye,target) {
            const p = jeep.position;
            if(first){
                eye.copy(p).addScaledVector(dir,.56);
                eye.y += 1.87;
                target.copy(eye).addScaledVector(dir,5);
                target.y += .85;
            } else {
                eye.copy(p).addScaledVector(dir,-3.8);
                eye.y += 3.98;
                target.copy(p).addScaledVector(dir,1.37);
                target.y += 1.42;
            }
        }
    };
}

function challenge(root,id) {
    const camp = id==="camp", dojo = id==="dojo";
    const wall = group(root,0,0,-5.2);
    const wood = camp ? 0x926d42 : 0x993d25;
    box(wall,wood,0,2.7,-2.12,10,5.4,.35);
    box(wall,camp ? 0x4b7156 : 0xe8ba73,0,2.63,-1.9,9.14,4.64,.22);
    for(const x of [-4.62,4.62]) {
        cyl(wall,wood,x,2.54,.85,.23,.31,5.08);
        cyl(wall,gold,x,4.53,.85,.32,.32,.24);
        ball(wall,glow(camp ? cream : 0xff7e38),x,3.71,1.06,.36,.51,.36);
    }
    box(wall,wood,0,.17,0,10,.32,4.7);
    box(wall,camp ? 0x938057 : 0x23645e,0,5.26,0,10.91,.48,4.94);
    for(let i=-10;i<=10;i++) {
        beam(wall,camp ? 0xc19659 : 0x387571,[i*.5,5.4,2.51],[i*.5,6,-2.5],.17);
    }
    const name = camp ? "侏罗纪营地" : dojo ? "功夫游戏" : "阿宝功夫训练营";
    sign(wall,name,0,4.8,2.39,6.42,1.23,camp ? "#205e46" : "#912926");
    batch(wall);
    const targets = [-2.63,0,2.63].map((x,i)=>{
        const post = group(wall,x,1.91,0);
        if (camp) {
            ball(post,0x9f805d,0,-.14,0,1.17,1.15,1);
            for(const s of [-1,1]) {
                beam(post,cream,[-.61,-.36*s,.94],[.61,.36*s,.94],.1);
                for(const side of [-1,1]) ball(post,cream,.61*s,.36*side,.94,.185);
            }
        } else if (dojo) {
            cyl(post,0x347d7a,0,-.87,0,.49,.78,1.43);
            cyl(post,0x396166,0,-.06,0,.68,.49,.26);
            cyl(post,gold,0,.12,0,.79,.79,.13);
            cyl(post,dark,0,.2,0,.63,.63,.04);
        } else {
            cyl(post,wood,0,-.57,-.35,.19,.25,1.94);
            for(const [r,c,z] of [[1,wood,0],[.86,cream,.16],[.66,red,.32],[.39,gold,.48]]) {
                cyl(post,c,0,0,z,r,r,.27,24).rotation.x = pi/2;
            }
        }
        batch(post);
        return post;
    });
    const arrow = group(wall);
    cyl(arrow,glow(gold),0,0,0,.29,.01,.46,5);
    box(arrow,glow(0xffe6b2),0,.29,0,.18,.37,.18);
    batch(arrow);
    const sequence = camp ? [1,0,2] : dojo ? [2,0,1,0] : [0,2,1,2,0];
    return {
        blocks:[[0,-5.2,10.4,4.73]], sequence,
        verb:camp?"发掘":dojo?"投壶":"出拳",
        update(seconds,t) {
            const step = t == null ? 0 : Math.round(t*sequence.length);
            arrow.visible = t!=null;
            arrow.position.set((sequence[step]-1)*2.63,3.31+Math.sin(seconds*5)*.17,.54);
            targets.forEach((target,i)=>{
                const done = sequence.slice(0,step).includes(i);
                target.scale.y = camp && done ? .19 : 1;
                target.rotation.y = i===sequence[step] ? Math.sin(seconds*3)*.2 : 0;
            });
        },
        camera(t,first,eye,target) {
            eye.set(0,2.95,1.73);
            target.set(0,2.23,-5.2);
        }
    };
}

export function buildExperience(root,id) {
    const ride = id === "film" ? specialEffects(root) : id === "adventure" ? safari(root) :
        id === "raptor" ? {
            duration:12,update(){},
            camera(t,first,eye,target) {
                eye.set((first ? 1.65 : 4.8)*Math.cos(t*pi),first ? 1.79 : 4.56,first ? -.35 : 1.43);
                target.set(0,2.58,-5.12);
            }
        } : challenge(root,id);
    const localCamera = ride.camera;
    ride.camera = (t,first,eye,target) => {
        localCamera(t,first,eye,target);
        root.localToWorld(eye);
        root.localToWorld(target);
    };
    return ride;
}
