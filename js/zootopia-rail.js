import { instanceParts } from "./zootopia-art.js?v=3";

const T = window.THREE;
const rust = 0xb24f31, gold = 0xffb538, mint = 0x26827a, navy = 0x214455, cream = 0xffe6a2;
const up = new T.Vector3(0,1,0);
const wrap = u => u - Math.floor(u);
const coasterRoute = [
    [0,.49,14],[7,.49,14],[15,1,12],[19,2.2,6],[18,6,-3],[14,10.9,-11],
    [9,12.7,-14],[3,10.3,-14],[-5,2.7,-13],[-12,1.4,-11],[-18,4,-6],
    [-19,6.4,1],[-14,5.6,6],[-8,3.4,5],[-4,2,0],[1,2.9,-5],
    [8,5.9,-5],[11,7,1],[7,6.7,5],[0,5.3,5],[-7,3.2,7],[-13,1.3,10],[-11,.52,13],[-6,.49,14]
];
const jungleRoute = [
    [0,.31,-13],[-7,.31,-13],[-14,.47,-12],[-19,1.15,-7],[-20,1.4,1],[-15,1.1,8],
    [-10,.36,12],[-3,.31,10],[4,.31,9],[9,.44,11],[16,1.17,10],[21,1.46,4],
    [21,1.25,-3],[16,.48,-8],[10,.34,-12],[6,.31,-13]
];

// A common arc-length table drives ties, rails, camera and individual car axles.
function railway(points, fast) {
    const curve = new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)), true);
    curve.arcLengthDivisions = 1600;
    const length = curve.getLength();
    const count = Math.ceil(length/.29);
    const frames = [];
    let seconds = 0;
    for (let i=0; i<=count; i++) {
        const u = i/count;
        const p = curve.getPointAt(u);
        const f = curve.getTangentAt(u);
        const x = new T.Vector3().crossVectors(up,f).normalize();
        const ahead = curve.getTangentAt(wrap(u+1.5/length));
        const behind = curve.getTangentAt(wrap(u-1.5/length));
        const turn = ahead.sub(behind).dot(x);
        x.applyAxisAngle(f,T.MathUtils.clamp(-turn*(fast?.64:.23),-.42,.42));
        const y = new T.Vector3().crossVectors(f,x);
        const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,f));
        const v = fast ? (u<.25 ? 4.7 : Math.sqrt(18+10.2*(13-p.y))) : 4.6;
        const station = T.MathUtils.smoothstep(Math.min(u,1-u)*length, 0, 12);
        const speed = T.MathUtils.lerp(1.6,v,station);
        if(i) seconds += length/count/speed;
        frames.push({p,x,y,q,seconds});
    }
    function distance(t) {
        const clock = t*seconds;
        let lo=0, hi=count;
        while(hi-lo>1) {
            const mid = (lo+hi)>>1;
            if(frames[mid].seconds<clock) lo=mid;
            else hi=mid;
        }
        const f = (clock-frames[lo].seconds)/(frames[hi].seconds-frames[lo].seconds);
        return (lo+f)/count*length;
    }
    function pose(car,d) {
        const at = wrap(d/length)*count, i=Math.floor(at);
        car.position.lerpVectors(frames[i].p,frames[i+1].p,at-i);
        car.quaternion.slerpQuaternions(frames[i].q,frames[i+1].q,at-i);
    }
    return {frames,count,seconds,distance,pose};
}

export function buildRailway(root,kit,glow,fast) {
    const {mesh,group,bar} = kit;
    const track = railway(fast?coasterRoute:jungleRoute, fast);
    const {frames, count} = track;
    const trestle = group(root);
    const at = (frame,x,y) => frame.p.clone().addScaledVector(frame.x,x).addScaledVector(frame.y,y);
    const beam = (a,b,r,color) => bar(trestle,a.toArray(),b.toArray(),r,color);
    for (const side of [-1,1]) {
        const path = new T.CatmullRomCurve3(frames.slice(0,-1).map(f=>at(f,side*.46,0)),true);
        const rail = new T.TubeGeometry(path,count,.061,6,true);
        mesh(root,rail,fast?0xec4533:navy,0,0,0,1,1,1,true);
    }
    for(let i=0; i<count; i+=2) {
        const f=frames[i];
        const tie=mesh(trestle,"box",fast?0xfcad38:0x87533d,...at(f,0,-.11).toArray(),1.38,.124,.166);
        tie.quaternion.copy(f.q);
        if(i%8) continue;
        for(const s of [-1,1]) {
            const top=at(f,s*.51,-.13);
            const foot=at(f,s*(.52+f.p.y*.07),0);
            foot.y=0;
            beam(foot,top,.092,fast?0x375869:0x92633f);
            mesh(trestle,"box",0x9e8972,foot.x,.079,foot.z,.38,.19,.38);
            if(f.p.y>1.9){
                const opposite=at(f,-s*.51,-.13);
                beam(foot,opposite,.049,0x9e673b);
                const next=at(frames[(i+8)%count],s*.51,-.15);
                beam(foot,next,.049,0x577478);
            }
        }
    }
    // Three illuminated gateways at the crown and at the valley.
    for(const u of fast?[.28,.30,.32,.55,.57,.59]:[.24,.26,.28,.72,.74,.76]){
        const f=frames[Math.floor(count*u)];
        const ring=group(root,...at(f,0,1.11).toArray());
        ring.quaternion.copy(f.q);
        mesh(ring,new T.TorusGeometry(1.87,.102,6,26),fast?rust:mint,0,0,0,1,1,1);
        for(let i=0;i<13;i++){
            const a=i*Math.PI/12;
            kit.batch(ring,"bud",glow,Math.cos(a)*1.87,Math.sin(a)*1.87,-.082,.078,.078,.078);
        }
    }
    instanceParts(trestle);
    const cars=[];
    const seats=[];
    for(let i=0;i<(fast?4:5);i++) {
        const car=group(root);
        const part=(...args)=>mesh(car,...args);
        const body=[0xe15435,0xffb42c,0x278d89,0xe16338,0x31927d][i];
        part("rounded",navy,0,.24,0,1.13,.14,1.55,true);
        part("rounded",body,0,.394,0,1.18,.301,1.5,true);
        for (const side of [-1,1]) {
            for(const z of [-.5,.5]){
                part("rod",navy,side*.47,.126,z,.138,.166,.138).rotation.z=Math.PI/2;
                part("rod",gold,side*.563,.126,z,.072,.03,.072).rotation.z=Math.PI/2;
            }
            part("rounded",body,side*.54,.66,0,.14,.43,1.49);
            part("box",cream,side*.613,.60,0,.018,.086,1.31);
            part("cylinder",navy,side*.636,.62,0,.153,.039,.153).rotation.z=Math.PI/2;
            part("bud",gold,side*.663,.62,0,.036,.112,.112);
        }
        part("rounded",0x763f32,0,.81,-.55,.976,.99,.15);
        part("rounded",0x74352e,0,.693,-.291,.95,.331,.394);
        part("rounded",body,0,.68,.667,1.21,.46,.233);
        bar(car,[-.49,1.218,.304],[.49,1.218,.304],.042,gold);
        part("rounded",0xba6541,0,.915,-.284,.894,.11,.384);
        part("rounded",cream,0,1.239,-.474,.676,.173,.126);
        for(const s of [-1,1]){
            bar(car,[s*.45,.635,.253],[s*.45,1.218,.304],.031,navy);
            part("bud",gold,s*.453,1.219,.304,.064,.064,.064);
            part("rounded",fast?cream:gold,s*.617,.778,-.181,.023,.044,.944);
            if(fast) part("rounded",body,s*.464,.928,-.525,.105,.41,.384).rotation.x=-.38;
            else part("bud",cream,s*.618,.76,.469,.034,.065,.065);
        }
        const carSeat = group(car, 0, .97, -.174);
        seats.push(carSeat);
        if(!i){
            part("bud",glow,0,.68,.795,.13,.13,.06);
            if(!fast){
                part("cylinder",navy,0,.964,.685,.104,.292,.104);
                part("cylinder",gold,0,1.124,.685,.136,.084,.136);
            }
        }else if(!fast){
            for (const x of [-.51,.51]) for(const z of [-.59,.59])
                part("rod",gold,x,1.524,z,.036,1.514,.036);
            part("rounded",0xfce0a0,0,2.307,0,1.34,.158,1.68,true);
            part("rounded",body,0,2.388,0,1.14,.106,1.51);
        }
        instanceParts(car);
        cars.push(car);
    }
    function sample(t) {
        const d=track.distance(t);
        cars.forEach((car,i)=>track.pose(car,d-i*1.83));
    }
    sample(0);
    return {seat: seats[0], seats, seconds:track.seconds,sample,rail:true};
}
