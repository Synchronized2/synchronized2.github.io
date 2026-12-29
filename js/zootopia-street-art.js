// Static painted parts share one buffer per body. Only the four walking
// pivots and the signal lamps move. No model or texture requests.
import {group,box,ball,drum,rod} from "./zootopia-isles.js?v=5";
const T=window.THREE, {PI}=Math;
const enamel=new T.MeshLambertMaterial({vertexColors:true});
const glass=0x244659,cream=0xfff3d6,ink=0x25334a,gold=0xffba49;
const palette=[0x18a9ab,0xff6854,0x628eef,0xffb637,0x9b74df,0x71c665];
const cache=new Map();
function bake(g){
    const pos=[],norm=[],rgb=[],indices=[],v=new T.Vector3(),m=new T.Matrix3();
    g.updateMatrixWorld(true);
    g.traverse(o=>{
        if(!o.isMesh)return;
        const geo=o.geometry,{position,normal,color}=geo.attributes,c=o.material.color,base=pos.length/3;
        m.getNormalMatrix(o.matrixWorld);
        for(let i=0;i<position.count;i++){
            v.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld);
            pos.push(v.x,v.y,v.z);
            v.fromBufferAttribute(normal,i).applyNormalMatrix(m);
            norm.push(v.x,v.y,v.z);
            rgb.push(c.r*color.getX(i),c.g*color.getY(i),c.b*color.getZ(i));
        }
        for(const j of geo.index.array)indices.push(base+j);
    });
    const geo=new T.BufferGeometry();
    for(const [key,data] of [["position",pos],["normal",norm],["color",rgb]])
        geo.setAttribute(key,new T.Float32BufferAttribute(data,3));
    geo.setIndex(indices);geo.computeBoundingSphere();
    return geo;
}
function piece(parent,key,draw){
    if(!cache.has(key)){
        const template=new T.Group();
        draw(template);cache.set(key,bake(template));
    }
    const mesh=new T.Mesh(cache.get(key),enamel);
    parent.add(mesh);return mesh;
}
const lamps=[0xff3849,0xffc832,0x36f5a7].map(color=>new T.MeshBasicMaterial({color}));
const lens=new T.SphereGeometry(1,8,5);
function glow(parent,x,y,z,w,h,d){
    const m=new T.Mesh(lens,lamps[0]);
    m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
}
export function motor(parent,kind,k){
    const g=group(parent),bus=kind===2,mini=kind===0;
    const c=palette[k],l=bus?3.06:mini?1.35:1.86,w=bus?1.04:mini?.76:.92;
    g.name=bus?"风铃公交":mini?"街坊小车":"彩色轿车";
    piece(g,"car"+kind+k,t=>{
        box(t,c,0,.68,0,w*1.91,.79,l*1.97);
        box(t,ink,0,.34,0,w*1.88,.17,l*1.91);
        box(t,cream,0,.49,0,w*1.95,.13,l*1.99);
        const top=bus?2.56:mini?1.56:1.7;
        const half=bus?l-.09:l*.668;
        box(t,glass,0,(top+1)*.5,-.079,w*1.78,top-1,half*2);
        box(t,bus?cream:c,0,top,-.079,w*1.89,.157,half*2+.07);
        for(const s of [-1,1]){
            for(const b of [-1,1]){
                box(t,b>0?cream:0xf04442,s*w*.67,.79,b*(l-.013),w*.39,.187,.059);
                drum(t,ink,s*(w-.111),.35,b*l*.63,.345,.216).rotation.z=PI/2;
                drum(t,cream,s*(w-.111),.35,b*l*.63,.194,.228).rotation.z=PI/2;
                drum(t,gold,s*(w-.111),.35,b*l*.63,.085,.24).rotation.z=PI/2;
            }
            for(let j=0;j<=(bus?5:2);j++)
                box(t,c,s*w*.892,(top+1)*.5,-.079-half+2*half*j/(bus?5:2),.082,top-1,.084);
            box(t,cream,s*w*.968,1.058,0,.043,.084,1.92*l);
            if(bus){
                box(t,cream,s*.944,1.237,0,.036,.352,5.96);
                for(let j=-2;j<=2;j++)ball(t,j%2?gold:cream,s*.938,.811,j*.67,.06,.14,.14);
                for(const z of [-1.56,1.984])box(t,ink,s*.975,1.343,z,.058,1.75,.048);
            }else{
                box(t,cream,s*w*.92,1.28,.35,.147,.128,.228);
                box(t,ink,s*w*.96,.89,-.51,.035,.05,.246);
            }
        }
        box(t,ink,0,.756,l,.592,.168,.045);
        box(t,gold,0,.607,-l,.423,.156,.054);
        if(bus){
            box(t,cream,0,2.68,-.45,1.28,.179,2.33);
            for(let i=-3;i<=3;i++)box(t,glass,0,2.78,-.45+.192*i,1,.033,.08);
            box(t,ink,0,2.281,2.944,1.31,.305,.067);
            for(let i=-2;i<=2;i++)box(t,gold,.172*i,2.285,2.99,.106,i%2?.09:.152,.035);
        }
    });
    const brake=glow(g,0,bus?2.47:1.02,-l-.01,.356,.044,.035);
    return {g,brake,length:l+.08,width:w+.04};
}
export function citizen(parent,k){
    const g=group(parent),leaf=k>=3,c=palette[k],accent=leaf?0x85cd59:gold;
    g.name=leaf?"花园散步客":"星际巡逻员";
    piece(g,"citizen"+k,t=>{
        ball(t,c,0,.8,0,.295,.393,.211);
        drum(t,cream,0,1.064,0,.281,.127);
        if(leaf){
            ball(t,cream,0,1.403,0,.374,.379,.326);
            for(const s of [-1,1]){
                ball(t,ink,s*.133,1.41,.303,.039,.066,.026);
                ball(t,0xff9382,s*.208,1.323,.263,.064,.036,.022);
                ball(t,accent,s*.135,1.875,0,.113,.232,.076).rotation.z=-s*.91;
                ball(t,0x30996c,s*.199,.89,.164,.073,.161,.045).rotation.z=-s*.53;
            }
            ball(t,0x754339,0,1.296,.314,.058,.026,.019);
            ball(t,c,0,1.663,-.03,.422,.195,.399);
            for(let j=0;j<8;j++){
                const a=PI*j/4;
                ball(t,k===3?gold:c,.333*Math.cos(a),1.61,.32*Math.sin(a),.117,.1,.103);
            }
            box(t,0xa26d4a,0,.82,-.231,.36,.38,.14);
        }else{
            box(t,glass,0,.829,-.21,.401,.451,.185);
            ball(t,c,0,1.43,0,.392,.411,.383);
            ball(t,ink,0,1.425,.167,.367,.295,.282);
            for(const s of [-1,1]){
                drum(t,cream,s*.37,1.44,0,.139,.085).rotation.z=PI/2;
                ball(t,0x7af5f2,s*.128,1.421,.422,.033,.072,.018);
                rod(t,cream,[s*.229,.981,.119],[0,.789,.217],.032);
            }
            rod(t,ink,[-.23,1.69,0],[-.291,1.973,0],.022);
            ball(t,accent,-.291,1.973,0,.061);
            box(t,cream,0,.753,.227,.227,.175,.051);
            box(t,c,0,.753,.26,.119,.09,.016);
        }
    });
    const joints=[];
    for(const side of [-1,1])for(const leg of [true,false]){
        const j=piece(g,"limb"+k+leg,t=>{
            drum(t,leg?ink:c,0,-.18,0,.092,.36);
            ball(t,leg?c:cream,0,-.366,leg?.064:0,.112,.114,leg?.172:.113);
            if(leg)box(t,cream,0,-.46,.054,.185,.054,.252);
        });
        j.position.set(side*(leg?.133:.324),leg?.487:.98,0);
        joints.push({j,sign:leg?side:-side});
    }
    return {g,joints};
}
export function light(parent,x,z,angle){
    const g=group(parent,x,0,z);
    g.name="路口信号灯";g.rotation.y=angle;
    piece(g,"light",t=>{
        drum(t,ink,0,1.77,0,.083,3.54);
        drum(t,gold,0,.377,0,.148,.75);
        box(t,ink,0,3.12,0,.674,1.729,.418);
        for(let i=-1;i<=1;i++){
            box(t,glass,0,3.36+i*.526,.257,.59,.065,.381);
            drum(t,0x102437,0,3.12+i*.526,.214,.203,.077).rotation.x=PI/2;
        }
    });
    return {g,bulb:glow(g,0,3.646,.26,.183,.183,.074)};
}
export function aspect(head,state){
    head.bulb.material=lamps[state];head.bulb.position.y=3.646-.526*state;
}
export function stopSign(parent,x,z,a){
    const g=group(parent,x,0,z);
    g.rotation.y=a;g.name="风铃公交站";
    piece(g,"stop",t=>{
        drum(t,ink,0,1.32,0,.064,2.64);
        box(t,0x149588,0,2.26,0,1.1,.874,.154);
        for(const s of [-1,1]){
            box(t,cream,0,2.287,s*.08,.693,.424,.033);
            box(t,glass,0,2.35,s*.104,.551,.167,.03);
            for(const b of [-1,1])ball(t,ink,b*.231,2.056,s*.11,.064);
        }
    });
    return g;
}
