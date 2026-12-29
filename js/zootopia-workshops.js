import {placesToVisit,fields} from "./zootopia-avenue.js?v=1";
import {group,box,ball,rod,drum,cone,sit,support} from "./zootopia-isles.js?v=6";
import {instanceParts} from "./zootopia-art.js?v=3";
import {createFormation} from "./zootopia-party.js?v=5";

const T=window.THREE,{PI,sin,cos,hypot,abs}=Math,clamp=T.MathUtils.clamp;
const ivory=0xfff4d6,teal=0x137a76,red=0xeb5041,gold=0xffbc38,wood=0xad693d,ink=0x243c54,pink=0xf4849f;
const paint=[red,gold,0x83bd3e,0x3bb4b3,0x5676c6,pink];
const snacks=["苹果","橘子","青梨"],toys=["小火车","小熊","小飞机"];
const scripts={
    market:["挑苹果","挑橘子","挑青梨","收银结账"],
    cafe:["点餐","端上招牌菜","全家用餐"],
    bread:["揉面团","送进烤箱","装袋出炉"],
    fire:["戴消防帽","接水带","喷水灭火"],
    clinic:["戴上医生帽","听小熊心跳","贴爱心贴"],
    school:["当小老师","画一幅画","认识颜色"],
    fuel:["打开油盖","拿起油枪","加满油"],
    toys:["小火车","小熊","小飞机","带回树屋"]
};
function bear(g,x,y,z,r){
    ball(g,wood,x,y+r,z,r*.78,r,r*.62);
    ball(g,0xca8954,x,y+2.17*r,z,r);
    for(const s of [-1,1]){
        ball(g,wood,x+s*.74*r,y+2.94*r,z,.37*r);
        ball(g,ink,x+s*.37*r,y+2.31*r,z+r*.911,.106*r);
        ball(g,wood,x+s*.66*r,y+.36*r,z+.4*r,.42*r);
        ball(g,wood,x+s*.84*r,y+1.27*r,z,.328*r,.62*r,.4*r).rotation.z=s*.71;
    }
    ball(g,ivory,x,y+1.91*r,z+r*.84,r*.46,r*.35,r*.25);
    ball(g,ink,x,y+2*r,z+r*1.09,r*.135);
}
function present(g,i){
    if(i===1){bear(g,0,0,0,.33);return;}
    if(i===2){
        ball(g,gold,0,.42,0,.25,.24,.73);
        ball(g,0x378ead,0,.534,-.026,.189,.21,.387);
        box(g,teal,0,.39,0,1.83,.083,.29);
        box(g,red,0,.515,-.61,.11,.47,.22);
        box(g,ink,0,.42,.74,.077,.83,.044).rotation.z=.6;
        ball(g,red,0,.42,.77,.108);return;
    }
    box(g,teal,0,.27,0,1.38,.18,.57);
    box(g,red,-.35,.578,0,.57,.59,.53);
    box(g,ivory,-.35,.65,0,.4,.272,.54);
    box(g,gold,-.35,.9,0,.71,.098,.66);
    drum(g,red,.46,.762,0,.1,.34);
    drum(g,teal,.29,.51,0,.223,.7).rotation.z=PI/2;
    for(let i=-1;i<=1;i++)for(const s of [-1,1]){
        drum(g,ink,i*.46,.169,s*.29,.166,.08).rotation.x=PI/2;
        drum(g,gold,i*.46,.169,s*.29,.078,.088).rotation.x=PI/2;
    }
}
function fruit(g,i,x,y,z,r){
    ball(g,[red,0xff8925,0xa8ca39][i],x,y,z,r,i===2?r*1.28:r,r);
    ball(g,teal,x+.048,y+r,z,r*.56,.029,.046).rotation.z=.48;
}
function truck(g,x,z,fire){
    const c=fire?red:gold;
    box(g,ink,x,.46,z,2.94,.22,1.28);
    box(g,c,x,.83,z,3.01,.65,1.34);
    box(g,0x7ebed0,x+.72,1.46,z,1.28,.66,1.22);
    box(g,c,x+.72,1.82,z,1.45,.14,1.35);
    box(g,ivory,x+.72,1.49,z,.079,.62,1.26);
    for(const s of [-1,1]){
        drum(g,ink,x+s,.38,z+.636,.38,.207).rotation.x=PI/2;
        drum(g,ivory,x+s,.38,z+.636,.21,.221).rotation.x=PI/2;
        ball(g,ivory,x+1.53,.85,z+s*.45,.055,.14,.139);
    }
    if(!fire)return;
    box(g,ivory,x-.71,1.52,z,1.45,.77,1.36);
    for(const h of [1.26,1.68])box(g,ink,x-.71,h,z+.73,1.48,.045,.064);
    for(let i=-3;i<=3;i++)box(g,wood,x-.71+.21*i,1.47,z+.735,.039,.48,.052);
    for(const s of [-1,1])drum(g,s>0?red:0x3265ea,x+.7,1.978,z+s*.39,.15,.19);
}

function room(id,scene){
    const g=group(scene),base=group(g),accent=placesToVisit.find(q=>q.id===id).color;
    const cart=group(g),display=group(g),extra=group(g);
    const inventory=[],effects=[],fixtures=[];
    const market=id==="market",cafe=id==="cafe",school=id==="school";
    const stage=[-3.35,0,3.35];
    for(let i=-5;i<=5;i++)for(let j=-4;j<=4;j++)
        box(base,(i+j)%2?0xffe3bc:0xffedd6,i,-.061,j,.992,.12,.994);
    box(base,ivory,0,2,-4.54,11.28,4,.13);
    for(const side of [-1,1]){
        box(base,0xffe0b4,side*5.55,1.98,0,.12,3.97,9.16);
        for(const z of [-2,1.69]){
            box(base,accent,side*5.45,2.16,z,.131,2.61,2.69);
            for(const a of [-1,1])for(const b of [-1,1])
                box(base,0xaee7f3,side*5.376,2.16+a*.59,z+b*.62,.075,1.1,1.16);
            box(base,ivory,side*5.32,.96,z,.38,.125,2.6);
            for(let i=-3;i<=3;i++)box(base,i%2?accent:ivory,side*5.29,3.34,z+.38*i,.34,.34,.376);
        }
        box(base,accent,side*5.43,.24,0,.124,.49,9);
        drum(base,accent,side*4.92,.32,3.74,.4,.62);
        for(let i=-3;i<=3;i++)ball(base,i%2?0x528f4b:0x86bd52,side*4.92+i*.093,.95,3.74+cos(i)*.16,.122,.56,.128).rotation.z=-.25*i;
    }
    box(base,accent,0,.41,-4.42,11,.8,.12);
    box(base,accent,0,3.81,-4.43,11.14,.33,.14);
    for(let i=-5;i<=5;i++){
        const y=3.27+.014*i*i;
        box(base,paint[(i+5)%6],i*.93,y,-4.28,.28,.3,.047).rotation.z=PI/4;
        rod(base,wood,[i*.93,y+.2,-4.3],[i*.93,3.73,-4.3],.014);
    }
    for(const x of stage){
        drum(base,accent,x,.008,-1.12,.469,.012);
        drum(base,ivory,x,.019,-1.12,.372,.012);
    }
    const shelf=x=>{
        for(const s of [-1,1])box(base,wood,x+s*1.33,1.41,-3.77,.102,2.73,.91);
        for(let j=0;j<4;j++)box(base,0xe9aa69,x,.42+j*.736,-3.77,2.72,.09,.94);
    };
    function counter(x,w=2.71){
        box(base,accent,x,.452,-2.77,w,.894,1.12);
        box(base,ivory,x,.92,-2.77,w+.12,.122,1.22);
        for(let j=-1;j<=1;j++)box(base,ivory,x+j*w*.27,.531,-2.203,w*.22,.482,.042);
    }
    if(market||id==="toys"){
        stage.forEach((x,i)=>{
            shelf(x);
            for(let j=0;j<3;j++)for(let k=-2;k<=2;k++){
                if(market)fruit(base,i,x+k*.49,.69+j*.736,-3.54,.216);
                else if(k%2===0){const q=group(g,x+k*.48,.47+j*.736,-3.66);present(q,i);q.scale.setScalar(.45);instanceParts(q);}
            }
        });
        if(market){
            // Checkout scanner and a conveyor, beyond the trolley's travel limit.
            box(base,teal,4.51,.453,-2.39,1.26,.891,.79);
            box(base,ink,4.51,.934,-2.39,1.34,.124,.91);
            box(base,ivory,4.72,1.29,-2.49,.67,.6,.12);
            box(base,teal,4.72,1.29,-2.41,.56,.472,.05);
            for(let i=0;i<3;i++)box(base,gold,4.56+i*.16,1.31,-2.37,.093,.16,.045);
            for(const s of [-1,1])for(const z of [.53,1.05]){
                ball(cart,ink,s*.253,.106,z,.08,.102,.1);
                rod(cart,teal,[s*.25,.166,z],[s*.32,.706,z],.025);
            }
            box(cart,teal,0,.302,.79,.57,.06,.61);
            for(let j=0;j<4;j++){
                const y=.36+j*.099;
                for(const s of [-1,1]){
                    box(cart,j===3?red:teal,s*.3,y,.79,.027,.036,.634);
                    box(cart,teal,0,y,.79+s*.304,.619,.036,.032);
                }
            }
            rod(cart,red,[-.35,.694,.49],[.35,.694,.49],.044);
            for(let i=0;i<9;i++){
                const q=group(cart,(i%3-1)*.164,.411,.78+.157*(Math.floor(i/3)-1));
                for(let kind=0;kind<3;kind++){const choice=group(q);fruit(choice,kind,0,0,0,.082);}
                q.visible=false;inventory.push(q);
            }
            instanceParts(cart);
        }else{
            counter(0,2.49);
            for(let i=0;i<3;i++){
                const toy=group(display,0,.985,-2.72);present(toy,i);instanceParts(toy);effects.push(toy);
            }
        }
    }else if(cafe||school){
        const board=school?0x175d54:0x5c392e;
        box(base,wood,0,2.036,-4.36,5.25,2.13,.1);
        box(base,board,0,2.036,-4.29,5,1.96,.08);
        for(const s of [-1,1]){
            shelf(3.75*s);
            for(let i=0;i<3;i++)for(let k=-3;k<=3;k++){
                const x=3.75*s+k*.318,y=.48+i*.736;
                if(school)box(base,paint[(i+k+4)%6],x,y+.264,-3.65,.252,.535,.43);
                else drum(base,paint[(i+k+4)%6],x,y+.167,-3.65,.129,.31);
            }
        }
        for(let j=0;j<4;j++)box(base,ivory,-1.44,2.6-j*.35,-4.21,1.3-.143*j,.06,.032);
        for(let i=0;i<4;i++){
            const x=(i%2?1:-1)*(school?1.47:1.09),z=i>=2?1.71:-1.19;
            const a=school?PI:-Math.sign(x)*PI/2;
            const tx=school?x:0,tz=school?z-.81:z;
            fixtures.push({x,z,a});
            box(base,wood,tx,.372,tz,.195,.736,.195);
            if(school||!(i%2))box(base,0xe2a65c,tx,.734,tz,school?1.88:1.11,.085,1.16);
            box(base,teal,x,.267,z,.55,.45,.52);
            box(base,accent,x,.47,z,.73,.071,.63);
            box(base,accent,x-sin(a)*.309,.742,z-cos(a)*.309,school?.733:.089,.627,school?.088:.674);
            const dish=group(display,school?x:x*.255,.79,tz);
            if(school){
                box(dish,ivory,0,.017,0,.68,.034,.46);
                box(dish,paint[i],.14,.05,.03,.042,.04,.34).rotation.y=.41;
            }else{
                drum(dish,ivory,0,.034,0,.251,.06);
                for(let j=0;j<4;j++)fruit(dish,(i+j)%3,.085*cos(j*1.57),.135,.085*sin(j*1.57),.08);
            }
        }
        ball(extra,gold,1.416,2.49,-4.17,.295,.295,.033);
        for(let j=0;j<3;j++)cone(extra,paint[2+j],.37+j*.62,1.754,-4.186,.54,.884).scale.z=.038;
    }else if(id==="bread"){
        shelf(-3.35);counter(-3.35);counter(3.35);
        for(let j=0;j<3;j++)for(let k=0;k<4;k++)ball(base,0xcf8036,-4.26+.59*k,.655+.736*j,-3.59,.257,.165,.24);
        box(base,ink,0,1.25,-3.15,2.42,2.51,1.36);
        box(base,0x642f21,0,1.27,-2.437,1.98,1.29,.077);
        for(let j=-1;j<=1;j++)drum(base,gold,j*.59,2.171,-2.386,.108,.106).rotation.x=PI/2;
        ball(display,ivory,0,0,0,.51,.21,.332);
        for(let i=0;i<5;i++)ball(extra,gold,-.66+i*.33,1.17,-2.32,.183,.172,.133);
        for(let j=-1;j<=1;j++)ball(extra,0xe29740,3.35+j*.56,1.172,-2.61,.264,.201,.284);
    }else if(id==="clinic"){
        counter(0);shelf(-3.35);shelf(3.35);bear(base,0,.985,-2.68,.454);
        for(const s of [-1,1])for(let j=0;j<3;j++)for(let k=-2;k<=2;k++){
            const x=3.35*s+k*.48,y=.7+j*.74;
            drum(base,ivory,x,y,-3.54,.144,.407);drum(base,paint[j],x,y+.222,-3.54,.152,.063);
        }
        for(let j=0;j<2;j++)box(base,red,0,2.91,-4.28,j?.22:.86,j?.86:.22,.11);
        for(const s of [-1,1])box(extra,pink,.55,1.535,-2.29,.43,.138,.056).rotation.z=.7*s;
        for(let i=0;i<2;i++)ball(display,red,i*.13-.34,1.66,-2.25,.097,.159,.067).rotation.z=(i?-.47:.47);
    }else{
        const fire=id==="fire";
        truck(base,-3.36,-3.16,fire);
        if(fire){
            for(let i=-2;i<=2;i++){
                const flame=cone(extra,i%2?gold:red,i*.315,.723,-3.17,.366,1.65-.235*abs(i));
                effects.push(flame);
            }
            for(let i=0;i<13;i++)ball(display,0x79ddff,0,0,0,.09);
            for(let i=-1;i<=1;i++){
                drum(base,red,3.33+i*.68,.68,-3.1,.257,1.36);
                box(base,ink,3.33+i*.68,1.421,-3.1,.32,.118,.183);
            }
        }else{
            for(const x of [0,3.35]){
                box(base,teal,x,1.14,-3.28,1.31,2.27,.818);
                box(base,ink,x,1.65,-2.85,1.08,.72,.08);
                for(let i=-1;i<=1;i++)box(base,gold,x+i*.27,1.7,-2.79,.122,.31,.071);
            }
            for(let i=0;i<10;i++)box(display,0x91f87a,-.454+.1*i,1.4,-2.78,.079,.094,.065);
            rod(extra,ink,[0,1,-2.8],[-1,.387,-2.5],.046);
            rod(extra,ink,[-1,.387,-2.5],[-2.51,.91,-2.44],.046);
        }
    }
    instanceParts(base);
    return {g,cart,display,extra,inventory,effects,fixtures};
}
const actionX={
    bread:[-3.35,0,3.35],fire:[-3.35,3.35,0],market:[-3.35,0,3.35,3.35],
    clinic:[-3.35,0,0],toys:[-3.35,0,3.35,0],fuel:[-3.35,0,0]
};
const resultText={
    fire:["消防员六一出动！","水带接好了","火苗熄灭啦！"],
    bread:["面团揉好啦","面包在烤箱里慢慢鼓起来","香喷喷的面包出炉了！"],
    clinic:["小医生准备好了","扑通、扑通，听到心跳啦","小熊贴上了爱心贴"],
    fuel:["油盖打开啦","油枪接好了","小汽车加满油啦！"],
    cafe:["今天吃水果拼盘","水果拼盘上桌啦","大家一起吃吧！"],
    school:["小老师，今天画什么？","黑板上多了一座彩色小山","红、黄、绿、蓝，你找到了吗？"]
};
function indoor(id,scene,team,ui){
    const {g,cart,display,extra,effects,fixtures,inventory}=room(id,scene);
    const boy=team[0].actor.root,p=boy.position,friends=team.slice(1);
    const market=id==="market",school=id==="school",cafe=id==="cafe",seated=school||cafe;
    const clear=(x,z)=>abs(x)<(market?3.49:4.53)&&z>(market?-.89:-1.72)&&z<3.08;
    const formation=createFormation(clear,()=>0,[]);
    const visor=group(scene);
    if(id==="fire"||id==="clinic"){
        const c=id==="fire"?red:ivory;
        ball(visor,c,0,.024,0,.242,.145,.218);drum(visor,c,0,-.008,0,.267,.046);
        for(let i=0;i<2;i++)box(visor,c===red?gold:red,0,.063,.212,i?.028:.109,i?.11:.028,.019);
    }
    let goal=-1,selection=-1,step=-1,count=0,clock=0,since=0,spray=false;
    const target=new T.Vector3(),focus=new T.Vector3(),look=new T.Vector3(0,1,0),head=boy.getObjectByName("Head");
    const labels=scripts[id];
    function feedback(msg){ui.say(msg);since=clock;}
    function arrive(i){
        step=i;
        if(market){
            if(i===3){
                if(!count){feedback("先挑喜欢的水果吧");return;}
                feedback("结好账啦，共 "+count+" 个水果");count=0;
                inventory.forEach(m=>m.visible=false);
            }else{
                if(count>=9){feedback("购物车满了，去结账吧");return;}
                inventory[count].children.forEach((o,n)=>o.visible=n===i);
                inventory[count].visible=true;
                count++;feedback(snacks[i]+"放进车里了 · 共 "+count+" 个");
            }
        }else if(id==="toys"){
            if(i<3){selection=i;feedback("选中了"+toys[i]);}
            else if(selection>=0){
                try{localStorage.setItem("zoo-home-present",String(selection));feedback(toys[selection]+"放在树屋客厅的矮桌上了");}
                catch{feedback("浏览器没有允许保存玩具");}
            }else feedback("先选一件玩具吧");
        }else{
            if(id==="fire")spray=i===2;
            feedback(resultText[id][i]);
        }
    }
    function choose(i){
        if(i<0||i>=labels.length)return;
        if(seated){arrive(i);return;}
        goal=i;target.set(actionX[id][i],0,market?-.84:-1.1);
        ui.say("走去"+labels[i]+"…");
    }
    const seatTeam=()=>{
        team.forEach(({actor,id:k},i)=>{
            const {x,z,a}=fixtures[i],y=.506;
            sit(actor,k,g,x,y,z,a);support(g,i,k,x,y,z,0,a);
        });
    };
    if(seated)seatTeam();
    else{
        p.set(0,0,1.57);boy.rotation.y=PI;
        formation.arrange(friends,p,PI,true);
    }
    ui.buttons(labels,choose);
    ui.say(seated?"选一项，和家人一起体验":"摇杆走动，点下面的按钮自动走过去");
    return {
        seated,
        action(){choose((step+1)%labels.length);},
        tick(dt,x,y,yaw,pitch,zoom,camera){
            clock+=dt;
            let pace=0;
            const angle=clamp(yaw,-.86,.86);
            if(!seated){
                let dx=x*cos(angle)-y*sin(angle),dz=-x*sin(angle)-y*cos(angle);
                if(hypot(dx,dz)>.08)goal=-1;
                if(goal>=0){dx=target.x-p.x;dz=target.z-p.z;}
                const len=hypot(dx,dz);
                if(len>.026){
                    const advance=Math.min(len,dt*3.4*(goal>=0?1:Math.min(1,len)))/len;
                    const previous=p.clone();
                    const allowed=(u,v)=>clear(u,v)&&friends.every(({actor})=>{
                        const q=actor.root.position,d=hypot(q.x-u,q.z-v);
                        return d>.65||d>q.distanceTo(p);
                    });
                    if(allowed(p.x+dx*advance,p.z))p.x+=dx*advance;
                    if(allowed(p.x,p.z+dz*advance))p.z+=dz*advance;
                    pace=clamp(p.distanceTo(previous)/(dt*3.4),0,1);
                    const turn=Math.atan2(dx,dz)-boy.rotation.y;
                    boy.rotation.y+=Math.atan2(sin(turn),cos(turn))*(1-Math.exp(-dt*16));
                }
                if(goal>=0&&p.distanceTo(target)<.09){arrive(goal);goal=-1;}
                if(!pace&&goal<0)boy.rotation.y+=Math.atan2(sin(PI-boy.rotation.y),cos(PI-boy.rotation.y))*(1-Math.exp(-dt*12));
                if(market){
                    cart.position.copy(p);
                    cart.rotation.y=PI;
                    if(pace>.05)boy.rotation.y=PI;
                }
                formation.arrange(friends,p,boy.rotation.y);
                for(const r of friends){
                    r.moving=formation.follow(r,friends,p,dt);
                    const q=r.actor.root;
                    const a=r.moving&&r.motionYaw!=null?r.motionYaw:Math.atan2(p.x-q.position.x,p.z-q.position.z);
                    q.rotation.y+=Math.atan2(sin(a-q.rotation.y),cos(a-q.rotation.y))*(1-Math.exp(-dt*8));
                }
            }
            const age=clock-since;
            for(const [i,{actor,moving}] of team.entries()){
                const work=step>=0&&goal<0&&age<1.45&&!pace;
                const pose=seated?cafe&&step===2?"eat":school&&step===1?"read":{outing:true,look:sin(clock+i)*.4,wave:work&&!!i}:
                    !i&&work?"cook":!i&&market?{outing:true,driver:true,still:true}:"walk";
                actor.animate(clock+i*.19,dt,i?moving?.83:0:pace,seated,0,null,0,pose);
            }
            const wearing=(id==="fire"||id==="clinic")&&step>=0;
            visor.visible=wearing;
            if(wearing){
                visor.position.copy(p);visor.position.y=1.146;
                if(head){head.getWorldPosition(visor.position);visor.position.y+=.235;}
                visor.rotation.y=boy.rotation.y;
            }
            display.visible=extra.visible=step>=0;
            if(id==="toys"){
                effects.forEach((o,i)=>o.visible=i===selection);
                if(selection>=0)effects[selection].rotation.y=clock;
            }else if(id==="clinic"){
                display.visible=step===1;extra.visible=step===2;
                display.position.y=.056*Math.sin(clock*7);
            }else if(id==="bread"){
                display.visible=step>=0&&step<2;extra.visible=step===2;
                display.position.set(step===0?-3.35:0,1.206,step===0?-2.67:-2.298);
                display.scale.y=step===0?.79+.19*sin(clock*7):.6+Math.min(1,age);
            }else if(id==="fire"){
                extra.visible=(!spray||age<1.6);display.visible=spray&&age<1.64;
                effects.forEach((o,i)=>o.scale.y=(1.24+.24*sin(clock*9+i))*(spray?Math.max(0,1-age/1.6):1));
                display.children.forEach((o,i)=>{
                    const f=(i/13+clock*1.73)%1;
                    o.position.set(p.x*(1-f),.75+sin(PI*f)*.61,p.z-.39+(-2.66-p.z)*f);
                });
            }else if(id==="fuel"){
                extra.visible=step===1;display.visible=step===2;
                display.children.forEach((o,i)=>o.visible=i<=age*7);
            }else if(seated){
                display.visible=step>=1;extra.visible=school&&step>=1;
                if(school)extra.position.y=step===2?.117*sin(clock*4):0;
            }
            const d=(camera.aspect<.81?8.88:7.52)*clamp(zoom,.75,1.37);
            const el=clamp(.48+pitch,.35,1.18);
            // Keep the foreground chair above the thumb controls on short screens.
            focus.set(seated?0:p.x*.72,seated?.78:1,seated?.09:p.z*.66-.54);
            look.lerp(focus,1-Math.exp(-dt*7));
            const reach=d*cos(el);
            camera.position.set(look.x+reach*sin(angle),look.y+d*sin(el),look.z+reach*cos(angle));
            camera.position.x=clamp(camera.position.x,-5.16,5.16);
            camera.lookAt(look);
        }
    };
}

export async function openVisit(id,party,ui){
    const field=fields.find(([key])=>key===id);
    const make=field?(await import("./zootopia-meadows.js?v=2")).outdoors:indoor;
    const scene=new T.Scene(),sun=new T.DirectionalLight(0xffebca,1.4);
    scene.background=new T.Color(field?0x98dafa:0xf6d8aa);
    scene.add(new T.HemisphereLight(0xfff8e6,0xe5bda2,1.25),sun);
    sun.position.set(-4,9,5);
    const team=party.map(({id,actor})=>{
        const r=actor.root;
        return {id,actor,parent:r.parent,p:r.position.clone(),q:r.quaternion.clone(),visible:r.visible};
    });
    const lens=new T.PerspectiveCamera(53,1,.05,210);
    function leave(){
        for(const {actor,parent,p,q,visible} of team){
            const r=actor.root;
            parent.add(r);r.position.copy(p);r.quaternion.copy(q);r.visible=visible;
            actor.animate(0,.1,0,false,0,null,0,"walk");
        }
        // Instance buffers belong to this visit. Primitives and rig materials are shared.
        scene.traverse(o=>{if(o.isInstancedMesh){o.dispose();o.material.dispose();}});
        ui.buttons([],null);
    }
    try{
        team.forEach(({actor})=>{const r=actor.root;scene.add(r);r.visible=true;r.rotation.set(0,PI,0);});
        const activity=make(id,scene,team,ui);
        return {leave,scene,lens,activity,name:field?.[1]||placesToVisit.find(q=>q.id===id).name};
    }catch(err){leave();throw err;}
}
