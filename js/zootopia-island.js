import { parks, trails } from "./zootopia-parks.js?v=8";

const T = window.THREE;
const tau = Math.PI*2;
const sites = Object.values(parks);
const blocked = [
    [-51,-38,21.2,15.1], [6,64,22,14.18], [0,-52,5.48], [53,-43,6.82],
    [65,20,6.8,3.17], [-62,41,1.58], [-71,35,2.8], [-53,32,2.12], [-46,40,1.53],
    [0,-62,2.9], [-6,-58,2.9], [7,-60,2.9], [43,-50,2], [63,-48,1.8], [58,-55,1.8]
];

export function insidePark(x,z) {
    if ((x/103)**2+(z/91)**2>1) return false;
    const beach = Math.abs(x-65);
    if ((beach/15)**2+((z-17)/11)**2<1 && !(beach<1.85 && z>=23)) return false;
    return !blocked.some(([cx,cz,w,h])=>h ? Math.abs(cx-x)<w && Math.abs(cz-z)<h :
        (x-cx)**2+(z-cz)**2<w*w);
}

function clearForTree(x,z) {
    if (sites.some(p=>Math.hypot(p.cx-x,p.cz-z)<p.radius+4)) return false;
    if (Math.abs(z-20.75)<6 && x<22 && x>-46) return false;
    for(const path of trails)for(let i=1;i<path.length;i++){
        const [u,v]=path[i-1],dx=path[i][0]-u,dz=path[i][1]-v;
        const t=T.MathUtils.clamp(((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz),0,1);
        if ((x-u-t*dx)**2+(z-v-t*dz)**2<10.24) return false;
    }
    return true;
}

export function buildIsland(outside,kit,glowing,water) {
    const {mesh,batch,group}=kit;
    const land=group(outside);
    // Keep the original lake and river cutouts. A separate island apron starts
    // just inside the old shoreline, beneath its edge.
    const apron = new T.Shape();
    apron.absellipse(0,0,109,97,0,tau,false);
    const hole = new T.Path();
    hole.moveTo(-64,-62);
    hole.lineTo(-64,61);
    hole.lineTo(64,61);
    hole.lineTo(64,-62);
    hole.closePath();
    apron.holes.push(hole);
    const grass = new T.ShapeGeometry(apron,64).rotateX(-Math.PI/2);
    const v = grass.attributes.position;
    const greens = [];
    for(let i=0;i<v.count;i++) {
        const g=.89+.16*Math.sin(v.getX(i)*.27+v.getZ(i)*.11);
        greens.push(g,1,g);
    }
    grass.setAttribute("color",new T.Float32BufferAttribute(greens,3));
    const meadow = kit.seasons.surface(new T.MeshStandardMaterial({vertexColors:true}), "meadow");
    mesh(land,grass,meadow,0,-.046,0,1,1,1);
    const shore = new T.Shape();
    shore.absellipse(0,0,114,102,0,tau,false);
    shore.holes.push(hole);
    mesh(land,new T.ShapeGeometry(shore,64).rotateX(-Math.PI/2),0xf2ca81,0,-.105,0,1,1,1);
    mesh(land,new T.PlaneGeometry(610,610).rotateX(-Math.PI/2),water,0,-.49,0,1,1,1);
    // Close the west end of the original stream.
    mesh(land,"box",0x9c8766,-25.06,-.25,8,.123,.421,4.02);
    let seed=7429;
    function random(){
        seed=(Math.imul(1664525,seed)+1013904223)>>>0;
        return seed/4294967296;
    }
    const beds=Array.from({length:36},()=>group(land));
    function patch(x,z){
        return beds[T.MathUtils.clamp(3+Math.floor(x/38),0,5)+6*T.MathUtils.clamp(3+Math.floor(z/36),0,5)];
    }
    function palm(x,z,h){
        const g=patch(x,z), r=random()*tau;
        for(let j=0;j<6;j++){
            const bend=j*j*.018;
            batch(g,"rod",j%2?0xa3663a:0x945332,x+bend,h*(j+.5)/6,z,.227-j*.015,h*.186,.23-j*.015);
        }
        for(let j=0;j<9;j++) {
            const a=r+j*tau/9;
            const t=j%2?.93:1;
            batch(g,"crown",j%3?0x237852:0x76a23c,x+.47+1.13*Math.sin(a),h*t,z+1.13*Math.cos(a),.51,.299,1.62,a,true);
        }
        batch(g,"bud",0xc48131,x+.26,h-.39,z+.209,.263,.317,.256);
    }
    for(let i=0;i<410;i++){
        const a=random()*tau,r=.24+Math.sqrt(random())*.78;
        const x=Math.sin(a)*r*102,z=Math.cos(a)*r*90;
        if(Math.abs(x)<26&&Math.abs(z)<29 || (x>8&&x<39&&z>-1&&z<31) || !clearForTree(x,z))continue;
        const g=patch(x,z),h=1.85+random()*4;
        if (x>36&&z>0||z>42&&x>-25&&x<43) palm(x,z,h);
        else {
            batch(g,"rod",0x865132,x,h*.4,z,.198,h*.89,.198);
            for(let j=0;j<3;j++) {
                const r=h*(.49-j*.084);
                batch(g,x<0?"pine":"crown",[0x206350,0x3b804d,0x8cb943][j],x,h*(.64+j*.282),z,r,h*.53,r,a,true);
            }
        }
    }
    for(const [x,z] of [[54,26],[76,16],[50,9],[66,4],[60,30],[-18,66],[31,65],[18,48],[-7,49]])palm(x,z,5.41);
    for(let i=0;i<62;i++){
        const a=tau*i/62;
        const x=142*Math.sin(a),z=133*Math.cos(a);
        const h=5+random()*18;
        batch(patch(x,z),"pebble",i%3?0x688e7a:0x688281,x,-2,z,9+random()*11,h,9+random()*10,a);
        if(h>18)batch(patch(x,z),"pebble",0xe2e5cf,x,h*.64,z,6,h*.26,6,a);
    }
    for(const line of trails){
        const curve=new T.CatmullRomCurve3(line.map(([x,z])=>new T.Vector3(x,0,z)));
        const steps=Math.ceil(curve.getLength()/1.21);
        for(let i=0;i<=steps;i++){
            const p=curve.getPointAt(i/steps), d=curve.getTangentAt(i/steps);
            const {x,z}=p, yaw=Math.atan2(d.x,d.z);
            if(Math.abs(x+16)<2.5 && z<6) continue;
            // Planks, lamps and hedges along the extended paths must not
            // grow through the station, the basket or the boarding party.
            if (!insidePark(x,z)) continue;
            const g=patch(x,z);
            batch(g,"box",i%3?0xe2b77c:0xe7bd88,x,-.032,z,2.71,.084,1.39,yaw);
            for(const s of [-1,1]){
                const u=x+s*d.z*1.47,v=z-s*d.x*1.47;
                if (!insidePark(u,v) || sites.some(p=>Math.hypot(u-p.x,v-p.z)<3.8)) continue;
                batch(g,"box",i%2?0xc78f55:0xb88353,u,.018,v,.21,.125,1.156,yaw);
                if(i%8===2) {
                    batch(g,"rod",0x25635c,u,.707,v,.064,1.46,.064);
                    batch(g,"bud",glowing,u,1.536,v,.178,.231,.178);
                    batch(g,"cone",0x255854,u,1.82,v,.231,.223,.231);
                } else if(i%3===1){
                    batch(g,"crown",0x5e9438,u,.14,v,.37,.316,.42);
                    batch(g,"bud",s>0?0xf49d98:0xffce61,u,.45,v,.12,.103,.151);
                }
            }
        }
    }
}
