import {span,bake} from "./zootopia-action.js?v=1";
import {harbour,ramparts,windmill,lodge} from "./zootopia-landscape.js?v=1";
import {group,box,ball,drum,cone,rod,pine,sit} from "./zootopia-isles.js?v=6";
import {instanceParts} from "./zootopia-art.js?v=3";
const T=window.THREE,{sin,cos,PI,abs}=Math,clamp=T.MathUtils.clamp;
const red=0xe75137,gold=0xffb62f,ivory=0xfff1c9,ink=0x2b4652,teal=0x109888,blue=0x3575cc;
const colors=[red,teal,gold,blue];
function backdrop(g,ice,beach){
    const grass=ice?0xf3faff:beach?0xf7d697:0x94d456;
    box(g,grass,0,-.16,0,165,.31,163);
    for(let i=-5;i<=5;i++){
        const h=12+cos(i*4.46)*7;
        cone(g,ice?0x6991b4:0x78b392,i*14,h*.44,-50-sin(i)*7,16,h);
        if(ice)cone(g,0xe2f5ff,i*14,h*.775,-50-sin(i)*7,5.71,h*.35);
    }
    for(let j=-6;j<=6;j++)for(const s of [-1,1]){
        const x=(15+5*sin(j*.83))*s,z=j*6;
        if(beach){
            if(z<-3)continue;
            drum(g,0x8d5835,x,1.7,z,.134,3.4);
            for(let k=0;k<7;k++){
                const a=k*.898;
                ball(g,k%2?0x479855:0x87bb43,x+cos(a),3.44,z+sin(a),1.29,.156,.38).rotation.y=-a;
            }
        }else{
            pine(g,x,z,3.4+sin(j));
            if(ice)cone(g,0xfcffff,x,2.99+sin(j)*.8,z,.74,1.31);
            else for(let k=0;k<7;k++)ball(g,colors[k%4],x*.7+cos(k),.094,z+sin(k),.103);
        }
    }
    for(let j=-2;j<=2;j++)for(let k=0;k<4;k++)ball(g,0xfffcf0,j*13+k*2,10+cos(k*4)+sin(j)*2,-30,3,1.4,1.6);
}
function sandcastle(g,team,ui){
    const sea=group(g),foam=group(g),keep=group(g),buckets=[],spades=[];
    box(sea,0x37b7cc,0,.041,-33,149,.134,58);
    for(let i=-12;i<=12;i++)ball(foam,0xe6fff1,i*.91,.093,-4.12+.2*cos(i),.78,.059,.36);
    for(let i=0;i<28;i++){
        const x=sin(i*5.22)*8,z=cos(i*.78)*3;
        if(abs(x)>3.8)ball(g,i%2?0xffab92:ivory,x,.038,z,.137,.071,.19);
    }
    for(const s of [-1,1]){
        drum(g,woodColor,s*5.46,1.46,1.3,.054,2.92);
        cone(g,s<0?teal:red,s*5.46,2.91,1.3,1.79,.81);
        ball(g,gold,s*5.46,3.37,1.3,.137);
        box(g,s>0?red:teal,s*5.46,.016,1.3,1.9,.036,3.6);
        for(let i=-3;i<=3;i++)box(g,ivory,s*5.46,.041,1.3+i*.43,1.9,.018,.112);
    }
    harbour(g,sea,foam);
    const layers=[];
    for(let j=0;j<4;j++){
        const layer=group(keep);layers.push(layer);
        const color=0xe2ae62;
        if(!j)ball(layer,0xedc076,0,.036,0,1.57,.293,1.05);
        if(j===1){
            box(layer,color,0,.39,0,2.32,.76,1.19);
            for(const s of [-1,1])for(const b of [-1,1])drum(layer,color,1.09*s,.51,.551*b,.367,1.02);
            box(layer,0x91532b,0,.25,.61,.399,.506,.051);
            ball(layer,0x91532b,0,.5,.61,.198,.197,.035);
        }
        if(j===2){
            drum(layer,color,0,1.05,0,.52,.86);
            cone(layer,0xd18448,0,1.79,0,.622,.812);
            for(const s of [-1,1])for(const b of [-1,1])cone(layer,0xd18448,1.09*s,1.24,.551*b,.421,.601);
        }
        if(j===3){
            drum(layer,ink,0,2.31,0,.027,.71);
            box(layer,red,.26,2.51,0,.518,.292,.037);
            for(let k=-3;k<=3;k++)ball(layer,colors[(k+3)%4],k*.24,.754,.622,.068);
        }
        ramparts(layer,j);instanceParts(layer);
    }
    for(const [i,{actor,id}] of team.entries()){
        const x=[-1.88,1.88,-2.989,2.989][i],z=i<2?1.09:-1.12;
        actor.root.position.set(x,0,z);actor.root.rotation.y=Math.atan2(-x,-z);
        const pile=group(g,x*1.166,0,z*1.387);buckets.push(pile);
        drum(pile,colors[i],.0,.185,.0,.18,.37);drum(pile,ivory,0,.38,0,.19,.037);
        drum(pile,0xe2ad66,0,.405,0,.15,.023).visible=false;
        for(const s of [-1,1])rod(pile,ink,[s*.178,.268,0],[s*.149,.578,0],.012);
        rod(pile,woodColor,[-.149,.578,0],[.149,.578,0],.021);
        const tool=group(g);spades.push(tool);
        rod(tool,woodColor,[0,0,0],[0,-.26,.21],.024);box(tool,colors[i],0,-.3,.26,.138,.191,.044).rotation.x=-.62;
        tool.scale.setScalar(team[i].motion?.scale||1);
        ball(tool,0xe3aa5e,0,-.321,.218,.063,.061,.062);
        rod(tool,colors[i],[-.067,0,0],[.067,0,0],.019);
    }
    let level=0,elapsed=0;
    const action=i=>{
        elapsed=0;
        level=i===2?0:i===0?Math.max(1,level):Math.min(4,level+1);
        for(const bucket of buckets)bucket.children[2].visible=i===0;
        if(i===0&&level>1){ui.say("小桶又装满沙子了");return;}
        ui.say(["小铲子准备好了","挖出沙丘了！","压出四座城墙","盖上尖尖的屋顶","城堡上飘起了小红旗！"][level]);
    };
    ui.buttons(["挖沙","堆城堡","推平重来"],action);ui.say("一起挖沙，堆一座城堡吧");
    return {action:()=>action(1),tick(t,dt,x,y,aim){
        elapsed+=dt;
        foam.position.z=.24*sin(t*1.67);sea.position.z=foam.position.z;
        layers.forEach((o,i)=>{o.visible=i<level;o.scale.y=Math.min(1,o.visible?o.scale.y+dt*2.8:.015);});
        team.forEach(({actor,motion:m},i)=>{
            const spade=spades[i],dig=level>0&&level<4&&elapsed<2.69;
            actor.animate(t+i*.21,dt,0,false,0,null,0,{outing:true,still:true,wave:level===4&&elapsed<2.1});
            spade.visible=level<4;
            if(!m||!spade.visible)return;
            m.begin();
            const u=dig?(.5-.5*cos(elapsed*4.64+i*.41))*clamp((2.69-elapsed)*4,0,1):0;
            const h=m.scale;
            m.crouch(.172*u,.437*u);
            spade.position.copy(m.hold(-1,m.local(-.148*h,(.532-.21*u)*h,(.129+.107*u)*h)));
            m.hold(1,m.local(.167*h,(.518-.19*u)*h,.155*h));
            spade.rotation.set(.076*u,actor.root.rotation.y+.25*(1-u),.111*(1-u),"YXZ");
            spade.children[2].visible=dig&&sin(elapsed*4.64+i*.41)<0;
        });aim.set(0,.66,.12);return 8.21;
    }};
}
const woodColor=0x935736;
function kites(g,team,ui){
    const rotor=windmill(g);
    const wind=team.map(({actor},i)=>{
        const o=group(g);
        box(o,colors[i],0,0,0,.867,.867,.043).rotation.z=PI/4;
        box(o,gold,0,0,.031,.45,.45,.033).rotation.z=PI/4;
        for(const s of [-1,1])ball(o,ink,s*.13,.091,.063,.044);
        for(const s of [-1,1]){
            const ear=i%2?ball(o,colors[i],s*.211,.423,0,.104,.285,.047):cone(o,colors[i],s*.268,.384,0,.141,.29);
            ear.rotation.z=-s*.212;
            ball(o,ivory,s*.146,.103,.049,.089,.097,.024);
            ball(o,ink,s*.145,.094,.079,.047);
            ball(o,0xff9272,s*.237,-.043,.069,.056,.034,.017);
            rod(o,ivory,[0,0,-.032],[s*.61,0,-.032],.013);
        }
        ball(o,ink,0,-.018,.073,.052,.032,.022);
        rod(o,ivory,[0,-.606,-.031],[0,.606,-.031],.014);
        const reel=group(g);
        drum(reel,ivory,0,0,0,.043,.107).rotation.z=PI/2;
        for(const s of [-1,1])drum(reel,colors[i],s*.059,0,0,.072,.022).rotation.z=PI/2;
        instanceParts(o);
        const ribbons=[];
        for(let n=0;n<7;n++)ribbons.push(box(g,n%2?ivory:colors[i],0,0,0,.12,.205,.049));
        const line=box(g,ivory,0,0,0,.016,1,.016);
        const x=(i-(team.length-1)/2)*1.26;
        actor.root.position.set(x,0,abs(x)*.21);actor.root.rotation.y=PI;
        return {o,x,line,ribbons,reel,hand:actor.root.getObjectByName("Hand.R")};
    });
    let pull=0,height=3,goal=3;
    const up=new T.Vector3(0,1,0),hand=new T.Vector3(),dir=new T.Vector3();
    function action(i=0){goal=clamp(goal+(i===0?1.26:-1.26),1.73,7);ui.say("风筝高度约 "+goal.toFixed(1)+" 米 · 左右控制方向");}
    ui.buttons(["放线","收线"],action);ui.say("左右控风筝，上下收放线");
    return {action,tick(t,dt,x,y,aim){
        rotor.rotation.z=t*.69;
        goal=clamp(goal+y*dt*2,1.73,7);
        pull=clamp(pull+x*dt*2.4,-2.7,2.7);height=T.MathUtils.damp(height,goal,2.6,dt);
        wind.forEach(({o,line,x:u,ribbons,reel,hand:bone},i)=>{
            const {actor,motion:m}=team[i];
            actor.animate(t,dt,0,false,0,null,0,{outing:true,still:true,look:pull*-.093});
            o.position.set(u*1.53+pull+.42*sin(t*1.4+i*.54),height+.31*cos(t+i),-3-height*.51+i*.18);
            o.rotation.z=-.074*pull+.16*sin(t*2+i);
            if(m){
                m.begin();
                const h=m.scale;
                m.r.head.rotateX(-.029*height);
                hand.copy(m.hold(-1,m.local(-.116*h,(.779+.039*sin(4*t+i))*h,.214*h)));
                m.hold(1,m.local(.055*h,.69*h,.216*h));
                reel.scale.setScalar(h);
            }else bone?.getWorldPosition(hand);
            reel.position.copy(hand);
            line.position.lerpVectors(hand,o.position,.5);dir.subVectors(o.position,hand);
            line.scale.y=dir.length();line.quaternion.setFromUnitVectors(up,dir.normalize());
            let prev=o.localToWorld(new T.Vector3(0,-.556,.022));
            ribbons.forEach((m,j)=>{
                const next=new T.Vector3(o.position.x+sin(t*3-j*.52)*j*.037,o.position.y-.693-j*.134,o.position.z-.097*j);
                span(m,prev,next);prev=next;
            });
        });aim.set(pull*.44,height*.49,-2);return 8.89+Math.max(0,height-4)*.471;
    }};
}
function pony(parent,i,id){
    const g=group(parent),body=group(g),legs=[],c=[0xb97842,0xf7dfbe,0x88523a,0xdaa35e][i];
    const width=id==="sister"?.138:id==="boy"?.214:.273;
    ball(body,c,0,.801,0,width,.342,.694);
    for(const z of [-.421,.396])ball(body,c,0,.804,z,width*1.077,.303,.298);
    ball(body,colors[i],0,1.021,.059,width+.083,.136,.413);
    ball(body,gold,0,1.062,.059,width+.064,.129,.381);
    ball(body,woodColor,0,1.129,.059,width+.038,.081,.332);
    ball(body,c,0,1.106,-.579,.176,.456,.23).rotation.x=-.27;
    ball(body,c,0,1.433,-.783,.221,.232,.37);
    ball(body,0xf7c890,0,1.382,-1.02,.206,.173,.182);
    ball(body,ink,0,.724,.722,.091,.431,.1).rotation.x=-.31;
    for(const s of [-1,1]){
        cone(body,c,s*.13,1.674,-.68,.079,.228);
        ball(body,ink,s*.191,1.471,-.852,.047);
        ball(body,ink,s*.097,1.409,-1.198,.026);
        rod(body,woodColor,[s*.184,1.406,-.981],[s*.16,1.582,-.688],.022);
        ball(body,gold,s*.208,1.41,-.963,.033);
        ball(body,ivory,s*.214,1.486,-.868,.015);
        ball(body,0xffbc9e,s*.13,1.668,-.73,.039,.069,.024);
        rod(body,woodColor,[s*width,.77,.119],[s*width,1.111,.038],.033);
        ball(body,gold,s*(width+.03),.901,.128,.034,.054,.057);
        for(const a of [-1,1]){
            const leg=group(g,s*width*.636,.728,a*.459);
            ball(body,c,s*width*.636,.673,a*.459,.101,.229,.131);
            drum(leg,c,0,-.157,0,.078,.321);
            const shin=group(leg,0,-.314,0);
            drum(shin,c,0,-.121,0,.064,.263);
            drum(shin,ivory,0,-.266,0,.069,.112);
            ball(shin,ink,0,-.342,-.031,.087,.084,.121);
            legs.push({leg,shin});
        }
    }
    ball(body,ivory,0,1.548,-1.072,.049,.124,.081);
    ball(body,woodColor,0,1.368,-1.018,.212,.036,.178);
    for(let k=0;k<6;k++)ball(body,ink,0,.976+k*.124,-.326-k*.049,.094,.127,.143);
    instanceParts(body);return legs;
}
function track(g,team,ui,ice){
    const trail=group(g),steps=[];
    const grove=group(g);
    for(let j=-7;j<=7;j++)for(const side of [-1,1]){
        const x=side*(8.53+.37*cos(3*j)),z=j*5;
        if(ice){
            for(let h=0;h<3;h++){
                const y=1.11+h*1.03;
                cone(grove,0x397b74,x,y,z,1.17-.213*h,2.42);
                cone(grove,ivory,x,y+.22,z,1.033-.216*h,2.19);
            }
            drum(grove,woodColor,x,.44,z,.171,.87);
        }else{
            drum(grove,woodColor,x,1.212,z,.185,2.429);
            for(const s of [-1,1])ball(grove,s<0?0x54993d:0x90bf39,x+s*.21,2.5+s*.473,z,.99,.949,.924);
            for(const s of [-1,1])ball(grove,red,x-.73*side,2.371,z+s*.43,.109);
        }
    }
    const village=group(g);
    for(const s of [-1,1])for(let k=-2;k<=2;k++)lodge(village,s*14.5,k*18+4*s,ice);
    instanceParts(village);instanceParts(grove);
    for(let j=-10;j<=10;j++){
        const q=group(trail,0,0,j*5);
        if(!ice)box(q,0xe6b578,0,.012,0,15,.038,5.05);
        for(let k=-5;k<=5;k++){
            const x=1.31*k+.29*sin(k*4+j);
            if(ice)box(q,0xd7e8f5,x,.001,1.37*sin(k+j),.043,.011,1.66);
            else ball(q,0xcf9965,x,.039,1.48*cos(k+j),.156,.012,.063);
        }
        for(const s of [-1,1]){
            const x=s*7.57;
            if(ice){
                drum(q,teal,x,.86,0,.04,1.76);
                box(q,j%2?red:blue,x-.36*s,1.45,0,.72,.423,.044);
                for(let k=0;k<3;k++)ball(q,0xcee5ff,x+s*.44,.026,k-1,.48,.163,.684);
            }else{
                box(q,woodColor,x,.51,0,.18,1.02,.18);
                for(const h of [.398,.835])box(q,ivory,x,h,0,.121,.134,5.031);
            }
        }
        for(const s of [-1,1]){
            if(ice){
                for(const h of [.26,.61])box(q,blue,s*7.61,h,0,.048,.043,5.006);
                for(let k=-2;k<=2;k++)box(q,red,s*7.609,.434,k,.036,.366,.031);
                box(q,j%2?red:blue,s*7.566,.343,0,.159,.688,.181);
            }else{
                ball(q,0x78ac4a,s*7.992,.139,1.706,.437,.254,.743);
                for(let k=0;k<3;k++)ball(q,colors[(k+j+12)%4],s*7.91,.329,1.331+k*.31,.081);
            }
        }
        bake(trail,q);
    }
    instanceParts(trail);
    for(let i=0;i<5;i++){
        const arrow=group(trail);steps.push(arrow);
        for(const side of [-1,1])box(arrow,gold,side*.331,.053,0,.854,.028,.19).rotation.y=-side*.68;
    }
    let side=0,meters=0,speed=0,cruise=ice?6:3.4,front=false;
    const riders=team.map(({actor,id},i)=>{
        const r=group(g);
        let legs;const poles=[],reins=[];
        const hat=group(r);
        const heightScale=team[i].motion?.scale||1;
        const size={boy:.203,father:.248,mother:.237,sister:.164}[id];
        ball(hat,colors[i],0,0,0,size*1.153,size*.689,size*1.153);
        drum(hat,ice?ink:woodColor,0,-.038,0,size*1.15,.041);
        if(ice){
            box(hat,ink,0,-.031,-size*1.068,size*1.49,size*.507,.057);
            box(hat,0x65dbe6,0,-.021,-size*1.068-.036,size*1.271,size*.366,.026);
        }else ball(hat,ink,0,-.041,-size*.913,size*.883,.027,size*.621);
        instanceParts(hat);
        if(ice){
            for(const s of [-1,1]){
                const lane=({boy:.127,father:.122,mother:.109,sister:.057}[id]+(id==="sister"?.014:0))*s;
                const len=.58+.362*heightScale;
                box(r,colors[i],lane,.042,0,id==="sister"?.093:.132,.062,len*1.62);
                for(const z of [-.482,.533])box(r,ivory,lane,.077,len*z,.086,.017,.117);
                box(r,ink,lane,.082,.023,.093,.035,.216);
                ball(r,colors[i],lane,.082,-len*.802,.066,.061,.148);
                const pole=group(r);
                const h=id==="sister"?.408:id==="boy"?.608:id==="mother"?.797:.91;
                rod(pole,ink,[0,.03,0],[0,-h,.44],.014);
                ball(pole,colors[i],0,-h+.042,.418,.073,.022,.071);
                poles.push({pole,s,h});
            }
            instanceParts(r);r.add(actor.root);actor.root.position.set(0,.079,0);actor.root.rotation.y=PI;
        }else{
            legs=pony(r,i,id);sit(actor,id,r,0,1.201,.046,PI);
            for(const s of [-1,1])reins.push({s,link:drum(r,woodColor,0,0,0,.014,1),stirrup:box(r,gold,0,0,0,.139,.028,.178),strap:drum(r,woodColor,0,0,0,.019,1)});
        }
        ball(r,ice?0xb4d0e3:0xc8945e,0,ice?.018:.016,0,ice?.349:.44,.013,.731);
        return {r,legs,actor,poles,reins,hat};
    });
    const flurry=new T.InstancedMesh(steps[0].children[0].geometry,new T.MeshLambertMaterial({color:ice?0xffffff:0xefcc92,vertexColors:true}),team.length*14);
    flurry.frustumCulled=false;g.add(flurry);
    const particle=new T.Object3D();
    function action(i=2){
        if(i===2){front=!front;ui.say(front?"看家人":"左右转向，沿着箭头走");return;}
        cruise=i===0?(ice?11:6.4):0;ui.say(cruise?"出发！左右控制方向":"停下来看看风景");
    }
    ui.buttons([ice?"加速滑行":"小跑","慢慢停下","切换视角"],action);
    ui.say("左右控制方向，上下调节速度");
    return {action,tick(t,dt,x,y,aim){
        speed=T.MathUtils.damp(speed,y<-.1?0:y>.1?(ice?12:7):cruise,3,dt);
        meters+=speed*dt;side=clamp(side+x*dt*4.16,-4.28,4.28);
        trail.position.z=meters%10;grove.position.z=meters%5;village.position.z=meters%18;
        steps.forEach((arrow,i)=>{
            const n=Math.floor(meters/10)+i;
            arrow.position.set(3.57*sin(n*.72),0,-10*i);
        });
        flurry.count=0;
        riders.forEach(({r,legs,actor,poles,reins,hat},i)=>{
            const m=team[i].motion,h=m?.scale||1;
            const v=clamp(speed/(ice?9:6),0,1);
            const n=(i-(team.length-1)*.5);
            const cycle=meters*2.91+i*1.83;
            r.position.set(n*1.5+side,ice?.01:.028+Math.min(.051,speed*.009)*abs(sin(cycle)),abs(n)*.74);
            r.rotation.y=T.MathUtils.damp(r.rotation.y,-x*.21,7,dt);
            if(speed>.3)for(let j=0;j<14;j++){
                const u=(meters*.469+j*.371)%1;
                const spread=(j%2?1:-1)*(.153+u*.23);
                particle.position.set(r.position.x+spread-u*x*.277,.091+.319*v*sin(PI*u),r.position.z+.557+u*1.16);
                particle.scale.setScalar((1-u)*.112*v);particle.rotation.z=j+u*3;
                particle.updateMatrix();flurry.setMatrixAt(flurry.count++,particle.matrix);
            }
            if(ice){
                actor.animate(t,dt,0,false,0,null,0,{outing:true,brace:.075*speed,turning:-x,look:x*.25});
                if(!m)return;
                m.begin();
                const crouch=.021+v*(.099+.014*cos(cycle*.51));
                m.crouch(crouch,.091+v*.298);
                m.r.spine.rotateZ(x*.176);
                for(const {pole,s,h:shaft} of poles){
                    const swing=sin(t*3.9)*v;
                    const hand=m.hold(s,m.local(s*.248*h,(.615-crouch+.036*swing)*h,(.128+.066*swing)*h));
                    pole.position.copy(r.worldToLocal(hand));
                    pole.scale.y=clamp((pole.position.y-.048)/shaft,.648,1.078);
                    pole.rotation.x=-.106+.101*swing;
                }
            }else{
                actor.animate(t,dt,0,true,0,null,0,"carousel");
                legs.forEach(({leg,shin},j)=>{
                    const a=cycle+(j===1||j===2?0:PI);
                    leg.rotation.x=.414*v*sin(a);
                    shin.rotation.x=-v*Math.max(0,cos(a))*.544;
                });
                if(!m)return;
                m.begin();
                m.r.spine.rotateX(.074+.111*v+.061*v*sin(cycle*2));
                for(const {s,link,stirrup,strap} of reins){
                    const hand=m.hold(s,r.localToWorld(new T.Vector3(-s*.121*h,1.237+h*.182,-.203*h)));
                    span(link,new T.Vector3(-s*.211,1.411,-.96),r.worldToLocal(hand));
                    const foot=m.r.limbs[s>0?1:0].foot;
                    stirrup.position.copy(r.worldToLocal(foot.getWorldPosition(new T.Vector3())));
                    stirrup.position.y-=.089*h+.013;
                    span(strap,new T.Vector3(-s*.169,1.127,.094),stirrup.position);
                }
            }
            hat.position.copy(r.worldToLocal(m.r.head.getWorldPosition(new T.Vector3())));
            hat.position.y+=({boy:.308,father:.363,mother:.34,sister:.234}[team[i].id])-(ice?.031:0);
            hat.rotation.z=ice?x*.109:0;
        });
        flurry.instanceMatrix.needsUpdate=true;
        aim.set(side,ice?.942:1.27,front?.414:-.331);
        return front?-6.98:7.129;
    }};
}
export function outdoors(id,scene,team,ui){
    const g=group(scene),ice=id==="ski",beach=id==="sand";
    backdrop(g,ice,beach);instanceParts(g);
    scene.fog=new T.FogExp2(0xc4eafa,.017);
    const play=beach?sandcastle(g,team,ui):id==="kite"?kites(g,team,ui):track(g,team,ui,ice);
    if(beach)instanceParts(g);
    let time=0;
    const aim=new T.Vector3();
    return {action:play.action,seated:beach,tick(dt,x,y,yaw,pitch,zoom,camera){
        time+=dt;
        const range=play.tick(time,dt,x,y,aim);
        const a=yaw+(range<0?PI:0);
        const angle=clamp(pitch+(id==="kite"?.025:beach?.497:.26),beach?.486:.02,.97);
        const tall=camera.aspect<.82,fov=tall?65:51;
        if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
        const r=abs(range)*(tall?(beach?1.202:id==="kite"?1.291:1.373):1)*clamp(zoom,tall?.918:.774,1.48);
        camera.position.set(aim.x+r*sin(a)*cos(angle),aim.y+r*sin(angle),aim.z+r*cos(a)*cos(angle));
        if(ice||id==="horse"){
            const safeX=clamp(camera.position.x,-7.017,7.017);
            camera.position.y+=Math.abs(camera.position.x-safeX)*.81;
            camera.position.x=safeX;
        }
        camera.lookAt(aim);
    }};
}
