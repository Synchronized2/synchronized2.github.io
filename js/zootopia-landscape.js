import {group,box,ball,rod,drum,cone,part} from "./zootopia-isles.js?v=6";
import {instanceParts} from "./zootopia-art.js?v=5";
const {sin,cos,PI}=Math;
const cream=0xfff2d6,red=0xd74938,gold=0xffb523,ink=0x2b495a,teal=0x138875,wood=0x935736;
const dyes=[red,teal,gold,0x298fc2];
export function harbour(g,sea,foam){
    for(let j=-3;j<=3;j++){
        const x=j*7+3,z=-13-5*cos(j*2);
        ball(sea,j%2?red:ink,x,.392,z,1.46,.347,.622);
        box(sea,cream,x,.535,z,2.41,.119,1.1);
        rod(sea,wood,[x,.53,z],[x,3.712,z],.034);
        for(const s of [-1,1])for(let k=0;k<10;k++){
            const width=(1-k*.098)*(s===1?1.27:.857);
            box(sea,k%5<2?dyes[(j+4)%4]:cream,x+s*(.047+width/2),.921+k*.249,z,width,.251,.071);
        }
        box(sea,dyes[(j+3)%4],x+.277,3.538,z,.554,.312,.045);
    }
    for(let j=0;j<100;j++){
        const x=sin(j*54.71)*16,z=-5.018-(j%21)*.613;
        box(foam,j%3?0x88e3ed:0xc0ffff,x,.126,z,.617+.35*sin(j),.009,.085).rotation.y=.049*sin(x);
    }
    for(let u=0;u<4;u++)box(sea,[0x78ded6,0x56d0d5,0x3bc4ce,0x28b7cc][u],0,.109,-4.482-u*1.01,31,.006,1.013);
    for(const s of [-1,1]){
        for(let j=0;j<16;j++){
            const a=j*PI/8;
            const x=s*5.46+1.69*cos(a),z=1.3+1.69*sin(a);
            ball(g,j%2?cream:s>0?red:teal,x,2.526,z,.363,.135,.36);
            rod(g,cream,[5.46*s,3.335,1.3],[x,2.562,z],.017);
        }
        for(let i=0;i<4;i++){
            const x=(3.52+i*.889)*s,z=-2.55+.33*sin(i*6.18);
            for(let j=0;j<5;j++){
                const a=j*1.2566;
                ball(g,i%2?red:0xffa26a,x+cos(a)*.104,.041,z+sin(a)*.104,.147,.041,.058).rotation.y=-a;
            }
            ball(g,cream,x,.074,z,.053);
        }
    }
    instanceParts(sea);instanceParts(foam);
}
export function ramparts(o,j){
    for(const s of [-1,1])for(const d of [-1,1]){
        const x=1.09*s,z=.551*d;
        if(j===1){
            for(const h of [.207,.851,1.016])drum(o,0xefbc71,x,h,z,.407,.082);
            for(let k=0;k<7;k++)box(o,0xc9894a,x+.32*sin(k*.8976),1.094,z+.32*cos(k*.8976),.136,.15,.135).rotation.y=k*.8976;
            for(const h of [.47,.572])ball(o,wood,x,h,z+d*.362,.071,.079,.034);
            for(let i=1;i<=3;i++)box(o,0xf0b46a,s*i*.237,.815,d*.571,.143,.159,.155);
        }
        if(j===2){
            ball(o,0x935436,s*.191,1.196,d*.477,.076,.144,.041);
            drum(o,0xd59455,0,1.412,0,.582,.091);
            ball(o,gold,x,1.59,z,.071);
        }
    }
    if(j===1)for(let i=-3;i<=3;i++){
        const a=i*.465;
        box(o,0xf5c276,.267*sin(a),.472+.264*cos(a),.611,.098,.108,.101).rotation.z=-a;
    }
}
export function windmill(g){
    const rotor=group(g,-6.72,4.77,-12.059);
    drum(g,cream,-6.72,2.12,-13.5,1.304,4.27);
    cone(g,red,-6.72,4.926,-13.5,1.601,1.577);
    for(const h of [1.31,2.941])drum(g,wood,-6.72,h,-13.5,1.379,.114);
    for(const s of [-1,1])box(g,teal,-6.72+s*.546,2.19,-12.32,.496,.802,.044);
    for(let j=0;j<4;j++){
        const a=j*PI/2;
        rod(rotor,wood,[0,0,0],[3.15*cos(a),3.15*sin(a),0],.055);
        for(let k=0;k<9;k++){
            const d=1.03+k*.248;
            box(rotor,k%3?cream:gold,d*cos(a)+.287*sin(a),d*sin(a)-.287*cos(a),.017,.24,.541,.052).rotation.z=a;
        }
    }
    ball(rotor,red,0,0,.069,.283);
    for(let j=0;j<58;j++){
        const x=sin(j*3.717)*9,z=cos(j*.492)*3-3.7;
        if(Math.abs(x)<3.07)continue;
        rod(g,teal,[x,0,z],[x,.298,z],.019);
        part(g,"gem",dyes[j%4],x,.322,z,.126,.096,.128);
    }
    instanceParts(rotor);instanceParts(g);
    return rotor;
}
export function lodge(g,x,z,ice){
    const paint=ice?0x995233:0xba493f;
    box(g,paint,x,1.49,z,5.971,3.005,4.02);
    for(let j=0;j<7;j++)box(g,paint,x,3.086+.236*j,z,5.71-.814*j,.264,4.014);
    for(const s of [-1,1]){
        box(g,ice?0xe6f4ff:ink,x+s*1.638,3.786,z,3.935,.284,4.749).rotation.z=-s*.53;
        for(const a of [-1,1]){
            box(g,cream,x+s*2.807,1.53,z+a*2.05,.145,3.105,.249);
            box(g,cream,x+s*1.764,1.796,z+a*2.039,1.301,1.248,.097);
            box(g,ice?gold:0x6bb5b6,x+s*1.764,1.796,z+a*2.089,1.127,1.096,.057);
            box(g,wood,x+s*1.764,1.796,z+a*2.133,.065,1.096,.071);
            box(g,wood,x+s*1.764,1.796,z+a*2.133,1.136,.077,.07);
            box(g,cream,x,1.038,z+a*2.038,1.668,2.156,.074);
            box(g,teal,x,1.014,z+a*2.084,1.453,2.031,.045);
            box(g,cream,x,1.014,z+a*2.118,.137,2.031,.045);
            box(g,cream,x,1.012,z+a*2.116,2.347,.097,.044).rotation.z=s*.906;
        }
    }
    box(g,wood,x+.926,4.472,z-.681,.699,2.31,.652);
    box(g,cream,x+.926,5.628,z-.681,.812,.154,.794);
}
