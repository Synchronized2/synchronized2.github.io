import {controls,bake,span} from "./zootopia-action.js?v=1";
import {decorate} from "./zootopia-decor.js?v=1";
import {placesToVisit,fields} from "./zootopia-avenue.js?v=2";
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
    for(const s of [-1,1]){
        box(g,ivory,x,.722,z+s*.674,2.931,.075,.039);
        box(g,ink,x+.381,1.015,z+s*.688,.226,.044,.036);
        box(g,ink,x+.077,.915,z+s*.681,.027,.466,.02);
        box(g,ink,x+.096,1.496,z+s*.623,.078,.629,.053);
        box(g,ink,x+1.336,1.496,z+s*.623,.078,.629,.053);
        box(g,ink,x+1.397,1.227,z+s*.735,.161,.104,.106);
        drum(g,red,x+s,.38,z+.751,.104,.044).rotation.x=PI/2;
        box(g,ink,x+1.47*s,.476,z,.18,.165,1.53);
    }
    drum(g,ink,x-.962,.97,z+.69,.119,.055).rotation.x=PI/2;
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
    decorate(base,id,accent);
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
    if(!cafe&&!school)for(const x of stage){
        drum(base,accent,x,.008,-1.12,.419,.012);
        drum(base,ivory,x,.019,-1.12,.358,.012);
        for(const s of [-1,1])ball(base,accent,x+s*.097,.028,-1.12,.068,.009,.145);
    }
    const shelf=x=>{
        box(base,0x804734,x,1.51,-4.256,2.726,2.545,.075);
        box(base,wood,x,2.773,-3.771,2.914,.117,1.153);
        for(let j=0;j<4;j++)box(base,accent,x,.453+j*.736,-3.282,2.62,.106,.068);
        for(const s of [-1,1])box(base,wood,x+s*1.184,.191,-3.709,.141,.382,.662);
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
                else if(k%2===0){const q=group(g,x+k*.48,.47+j*.736,-3.66);present(q,i);q.scale.setScalar(.45);bake(base,q);}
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
            for(let k=-2;k<=2;k++)for(const s of [-1,1]){
                box(cart,teal,s*.297,.508,.79+k*.119,.02,.333,.021);
                box(cart,teal,k*.114,.508,.79+s*.303,.021,.333,.02);
            }
            for(let j=0;j<4;j++){
                const y=.36+j*.099;
                for(const s of [-1,1]){
                    box(cart,j===3?red:teal,s*.3,y,.79,.027,.036,.634);
                    box(cart,teal,0,y,.79+s*.304,.619,.036,.032);
                }
            }
            rod(cart,red,[-.35,.695,.235],[.35,.695,.235],.044);
            for(const s of [-1,1])rod(cart,red,[s*.292,.695,.235],[s*.292,.648,.49],.026);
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
                const color=paint[(i+k+4)%6];
                if(school){
                    const h=.479+.083*cos(i+k);
                    box(base,color,x,y+h/2,-3.65,.262,h,.43);
                    box(base,ivory,x,y+.167,-3.428,.187,.067,.012);
                }else{
                    drum(base,color,x,y+.165,-3.65,.129,.309);
                    drum(base,ivory,x,y+.342,-3.65,.087,.098);
                    drum(base,gold,x,y+.418,-3.65,.073,.058);
                    box(base,ivory,x,y+.175,-3.53,.112,.122,.013);
                }
            }
        }
        for(let j=0;j<4;j++)box(base,ivory,-1.44,2.6-j*.35,-4.21,1.3-.143*j,.06,.032);
        if(cafe){
            box(base,wood,0,.711,.153,1.27,.124,3.067);
            box(base,ivory,0,.781,.153,1.304,.038,3.116);
            box(base,accent,0,.805,.153,.354,.015,3.129);
            drum(base,teal,0,.93,.15,.097,.241);
            for(let j=-1;j<=1;j++){
                rod(base,teal,[0,1.01,.15],[.094*j,1.236,.15],.014);
                ball(base,j?red:gold,.094*j,1.239,.15,.064);
            }
        }
        for(let i=0;i<4;i++){
            const x=(i%2?1:-1)*(school?1.36:.977),z=school?(i>=2?1.47:-1.097):(i>=2?.936:-.624);
            const a=school?PI:-Math.sign(x)*PI/2;
            const tx=school?x:0,tz=school?z-.694:z;
            fixtures.push({x,z,a});
            if(school){
                box(base,wood,tx,.705,tz,1.717,.135,.862);
                box(base,ivory,tx,.78,tz,1.743,.033,.887);
                for(const k of [-1,1])box(base,wood,tx+k*.676,.344,tz,.091,.68,.66);
            }else{
                box(base,wood,.41*x,.35,z,.102,.701,.116);
                drum(base,teal,.29*x,.918,z+.394,.069,.207);
                drum(base,ivory,.29*x,1.022,z+.394,.074,.017);
            }
            for(const s of [-1,1])for(const j of [-1,1])
                box(base,wood,x+s*(school?.237:.124),.237,z+j*(school?.124:.237),.069,.474,.069);
            box(base,accent,x-sin(a)*.079,.47,z-cos(a)*.079,school?.674:.371,.071,school?.371:.674);
            box(base,accent,x-sin(a)*.327,.756,z-cos(a)*.327,school?.674:.091,.574,school?.091:.674);
            box(base,gold,x-sin(a)*.327,1.043,z-cos(a)*.327,school?.714:.108,.061,school?.108:.714);
            const dish=group(display,school?x:x*.438,.804,tz);
            if(school){
                box(dish,ivory,0,.017,0,.68,.034,.46);
                box(dish,paint[i],.14,.05,.03,.042,.04,.34).rotation.y=.41;
            }else{
                drum(dish,teal,0,.013,0,.216,.024);
                drum(dish,ivory,0,.034,0,.207,.037);
                for(let j=0;j<4;j++)fruit(dish,(i+j)%3,.085*cos(j*1.57),.135,.085*sin(j*1.57),.08);
            }
            bake(display,dish);
        }
        instanceParts(display);
        ball(extra,gold,1.416,2.49,-4.17,.295,.295,.033);
        for(let j=0;j<3;j++)cone(extra,paint[2+j],.37+j*.62,1.754,-4.186,.54,.884).scale.z=.038;
    }else if(id==="bread"){
        shelf(-3.35);counter(-3.35);counter(3.35);
        for(let j=0;j<3;j++)for(let k=0;k<4;k++)ball(base,0xcf8036,-4.26+.59*k,.655+.736*j,-3.59,.257,.165,.24);
        box(base,ink,0,1.25,-3.15,2.42,2.51,1.36);
        box(base,0x642f21,0,1.27,-2.437,1.98,1.29,.077);
        for(let j=-1;j<=1;j++)drum(base,gold,j*.59,2.171,-2.386,.108,.106).rotation.x=PI/2;
        for(const s of [-1,1])box(base,0x966337,s*1.069,1.239,-2.389,.1,1.472,.059);
        for(let j=0;j<3;j++)box(base,0xd08b53,0,.71+j*.451,-2.373,1.884,.043,.154);
        box(base,ivory,0,1.953,-2.274,2.083,.071,.077);
        box(base,wood,-3.35,.766,-2.107,1.43,.067,.406);
        ball(display,ivory,0,0,0,.342,.109,.191);
        for(let i=0;i<5;i++)ball(extra,gold,-.66+i*.33,1.17,-2.32,.183,.172,.133);
        for(let j=-1;j<=1;j++)ball(extra,0xe29740,3.35+j*.56,1.172,-2.267,.264,.201,.284);
    }else if(id==="clinic"){
        counter(0);shelf(-3.35);shelf(3.35);bear(base,0,.985,-2.335,.393);
        for(const s of [-1,1])for(let j=0;j<3;j++)for(let k=-2;k<=2;k++){
            const x=3.35*s+k*.48,y=.7+j*.74;
            box(base,teal,x,y,-3.397,.121,.081,.017);drum(base,ivory,x,y,-3.54,.144,.407);drum(base,paint[j],x,y+.222,-3.54,.152,.063);
        }
        for(let j=0;j<2;j++)box(base,red,0,2.91,-4.28,j?.22:.86,j?.86:.22,.11);
        for(const s of [-1,1]){
            ball(extra,ivory,s*.047,1.428,-2.104,.082,.124,.039).rotation.z=-.631*s;
            ball(extra,red,s*.046,1.428,-2.077,.062,.098,.023).rotation.z=-.631*s;
        }
        for(let i=0;i<2;i++)ball(display,red,i*.13-.34,1.66,-1.986,.097,.159,.067).rotation.z=(i?-.47:.47);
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
    if(id==="bread"||id==="clinic")instanceParts(extra);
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
    const clear=(x,z)=>abs(x)<(market?3.75:4.53)&&z>(market?-1.25:-1.74)&&z<3.08;
    const roomForCart=(x,z)=>!market||abs(x-p.x)>.68||z>p.z-.28||z<p.z-1.61;
    const formation=createFormation((x,z)=>clear(x,z)&&roomForCart(x,z),()=>0,[]);
    const visor=group(scene);
    if(id==="fire"||id==="clinic"){
        const c=id==="fire"?red:ivory;
        ball(visor,c,0,.024,0,.242,.145,.218);drum(visor,c,0,-.008,0,.267,.046);
        for(let i=0;i<2;i++)box(visor,c===red?gold:red,0,.063,.212,i?.028:.109,i?.11:.028,.019);
    }
    let framing=0;
    let goal=-1,selection=-1,step=-1,count=0,clock=0,since=0,spray=false;
    const target=new T.Vector3(),focus=new T.Vector3(),look=new T.Vector3(0,1,0),head=boy.getObjectByName("Head");
    const nozzle=group(scene),hose=group(scene),tools=[];
    const fire=id==="fire",fuel=id==="fuel",medical=id==="clinic";
    if(fire||fuel||medical){
        drum(nozzle,ink,0,.057,0,.034,.175);
        drum(nozzle,medical?teal:fire?gold:red,0,.117,.024,.055,.237).rotation.x=PI/2;
        drum(nozzle,ivory,0,.117,.174,.042,.124).rotation.x=PI/2;
        for(let i=0;i<9;i++)drum(hose,medical?teal:fire?red:ink,0,0,0,medical?.011:.028,1);
        instanceParts(nozzle);
    }
    if(seated)team.forEach(({id:k},i)=>{
        const tool=group(scene);tools.push(tool);
        if(cafe){
            rod(tool,ink,[0,0,0],[0,.044,.131],.011);
            ball(tool,paint[i],0,.049,.14,.053);
        }else{
            drum(tool,paint[i],0,.045,0,.019,.183);
            cone(tool,wood,0,-.068,0,.019,.054).rotation.x=PI;
        }
        tool.scale.setScalar(k==="sister"?.62:k==="boy"?.81:1);
    });
    const vector=(...a)=>new T.Vector3(...a);
    function hands(i,work,age){
        const {motion:m,id:k,actor}=team[i];
        if(!m)return;
        const r=actor.root;
        if(seated){
            const tool=tools[i];
            tool.visible=cafe?step===2:step===1;
            if(!tool.visible)return;
            m.begin();
            const a=fixtures[i].a,h=fixtures[i];
            const stroke=.5-.5*cos(3.26*age+i*1.68),reach=k==="sister"?.182:k==="boy"?.293:.389;
            const start=vector(h.x+reach*sin(a)-.087*cos(a),.921,h.z+reach*cos(a)+.087*sin(a));
            if(cafe){
                const mouth=m.r.head.getWorldPosition(vector());
                mouth.y+=.047*m.scale;mouth.z+=cos(a)*.109;mouth.x+=sin(a)*.109;
                start.lerp(mouth,stroke);
            }else{
                start.x+=.096*sin(age*7+i);start.z+=.067*cos(age*5);
                m.r.head.rotateX(.135);
            }
            tool.position.copy(m.hold(-1,start));tool.rotation.y=a;
            return;
        }
        if(i){
            if(work){
                m.begin();
                const wave=.5+.5*sin(age*6+i);
                m.r.head.rotateX(.109*wave);
                for(const s of [-1,1])m.hold(s,m.local(s*(.14-.125*wave)*m.scale,.691*m.scale,.191*m.scale));
            }
            return;
        }
        nozzle.visible=hose.visible=false;
        if(market){
            m.begin();
            for(const s of [-1,1])m.hold(s,m.local(s*.131,.695,.235));
        }else if(work&&id==="bread"&&step===0){
            m.begin();
            const wave=.5+.5*sin(age*7);
            m.r.spine.rotateX(.096);
            for(const s of [-1,1])m.hold(s,vector(p.x-s*.106,.893+.045*wave,p.z-.211-.025*wave));
        }else if((fire&&step===2&&age<1.7||fuel&&step===1||medical&&step===1)&&goal<0&&p.distanceTo(target)<.14){
            m.begin();
            nozzle.visible=hose.visible=true;
            nozzle.position.copy(m.hold(-1,vector(p.x+.116,.708,p.z-.19)));
            nozzle.rotation.y=PI+(fire?.168*sin(age*6):0);
            m.hold(1,vector(p.x+.029,.768,p.z-.213));
            const end=medical?vector(-.135,1.465,-2.049):fuel?vector(0,1.1,-2.801):vector(3.32,1.158,-3.012);
            let prev=nozzle.position;
            for(const [j,obj] of hose.children.entries()){
                const u=(j+1)/hose.children.length,b=nozzle.position.clone().lerp(end,u);
                b.y=Math.max(.047,b.y-(medical?.18:.94)*sin(PI*u));
                span(obj,prev,b);prev=b;
            }
        }
    }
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
        goal=i;target.set(actionX[id][i],0,market?-1.12:id==="bread"||medical?-1.651:-1.36);
        ui.say("走去"+labels[i]+"…");
    }
    const seatTeam=()=>{
        team.forEach(({actor,id:k},i)=>{
            const {x,z,a}=fixtures[i],lift=k==="sister"?.19:k==="boy"?.082:0,y=.506+lift;
            if(lift)box(g,gold,x-.075*sin(a),.506+lift/2,z-.075*cos(a),school?.496:.349,lift,school?.349:.496);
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
            const angle=clamp(yaw+(cafe?.174:0),-.86,.86);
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
            nozzle.visible=hose.visible=false;
            for(const [i,{actor,moving}] of team.entries()){
                const work=step>=0&&goal<0&&age<1.45&&!pace&&(seated||p.distanceTo(target)<.141);
                const pose=seated?cafe&&step===2?"eat":school&&step===1?"read":{outing:true,look:sin(clock+i)*.4,wave:work&&!!i}:
                    !i&&work?"cook":!i&&market?{outing:true,driver:true,still:true}:"walk";
                actor.animate(clock+i*.19,dt,i?moving?.83:0:pace,seated,0,null,0,pose);
                hands(i,work&&!moving,age);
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
                display.position.set(step===0?-3.35:0,step===0?.834:1.365,step===0?-1.999:-2.298);
                display.scale.y=step===0?.79+.19*sin(clock*7):.6+Math.min(1,age);
            }else if(id==="fire"){
                extra.visible=(!spray||age<1.6);display.visible=nozzle.visible&&spray&&age<1.64;
                const jet=nozzle.localToWorld(vector(0,.117,.235));
                effects.forEach((o,i)=>o.scale.y=(1.24+.24*sin(clock*9+i))*(spray?Math.max(0,1-age/1.6):1));
                display.children.forEach((o,i)=>{
                    const f=(i/13+clock*1.73)%1;
                    o.position.set(jet.x*(1-f)+.433*sin(clock*6)*f,jet.y+.341*sin(PI*f)-.467*f,jet.z+(-3.19-jet.z)*f);
                });
            }else if(id==="fuel"){
                extra.visible=step===2;display.visible=step===2;
                display.children.forEach((o,i)=>o.visible=i<=age*7);
            }else if(seated){
                display.visible=step>=1;extra.visible=school&&step>=1;
                if(school)extra.position.y=step===2?.117*sin(clock*4):0;
                else if(step===1)display.position.y=.371*Math.pow(1-clamp(age/.639,0,1),2);
                else display.position.y=0;
            }
            let d=(camera.aspect<.81?(cafe?6.97:8.94):cafe?5.64:school?6.61:6.87)*clamp(zoom,.79,1.37);
            const fov=camera.aspect<.81?64:51;
            if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
            const el=clamp((cafe?.254:.355)+pitch,.26,1.18);
            // Keep the foreground chair above the thumb controls on short screens.
            focus.set(seated?0:p.x*.72,seated?.948:1.14,seated?.09:p.z*.66-.59);
            // Fit the trailing relative even while the leader crosses the room.
            if(!seated){
                let left=p.x,right=p.x,back=p.z;
                for(const {actor} of friends){
                    const q=actor.root.position;
                    left=Math.min(left,q.x);right=Math.max(right,q.x);back=Math.max(back,q.z);
                }
                focus.x=focus.x*.49+(left+right)*.255;
                focus.z+=Math.max(0,back-focus.z-1.376)*.43;
                const tan=Math.tan(fov*PI/360);
                d=Math.max(d,(right-left+1.29)/(1.67*tan*camera.aspect),1.27+(back-focus.z)*1.476);
            }
            look.lerp(focus,1-Math.exp(-dt*7));
            const reach=d*cos(el);
            // Bias the idle camera towards the clearest sightline. Compare
            // projected heads, not body origins, since heights differ. The
            // first drag or movement hands the view back to the player.
            let best=0;
            if(!seated&&!pace&&goal<0&&abs(yaw)<.025&&team.length>1){
                let lowest=Infinity;
                for(const offset of [0,-.26,.26,-.49,.49]){
                    if(abs(look.x+reach*sin(offset))>4.86)continue;
                    let cost=.085*abs(offset)+.067*abs(offset-framing);
                    for(let i=1;i<team.length;i++)for(let j=0;j<i;j++){
                        const a=team[i],b=team[j],u=a.actor.root.position,v=b.actor.root.position;
                        const dx=u.x-v.x,dz=u.z-v.z;
                        const dy=(a.motion?.scale||1)-(b.motion?.scale||1);
                        const across=dx*cos(offset)-dz*sin(offset);
                        const up=dy*cos(el)-(dx*sin(offset)+dz*cos(offset))*sin(el);
                        cost+=Math.max(0,.67-hypot(across,up*.81));
                    }
                    if(cost<lowest){lowest=cost;best=offset;}
                }
            }
            framing=T.MathUtils.damp(framing,best,5,dt);
            camera.position.set(look.x+reach*sin(angle+framing),look.y+d*sin(el),look.z+reach*cos(angle+framing));
            camera.position.x=clamp(camera.position.x,-4.887,4.887);
            camera.position.z=look.z+Math.sqrt(Math.max(0,reach*reach-(camera.position.x-look.x)**2));
            camera.lookAt(look);
        }
    };
}

export async function openVisit(id,party,ui){
    const field=fields.find(([key])=>key===id);
    const make=field?(await import("./zootopia-meadows.js?v=3")).outdoors:indoor;
    const scene=new T.Scene(),sun=new T.DirectionalLight(0xffedd7,1.14);
    scene.background=new T.Color(field?0x98dafa:0x99c7ce);
    scene.add(new T.HemisphereLight(0xfff8e6,0xd3c1b5,1.027),sun);
    sun.position.set(-4,9,5);
    const team=party.map(({id,actor})=>{
        const r=actor.root;
        return {id,actor,motion:controls({actor,id}),parent:r.parent,p:r.position.clone(),q:r.quaternion.clone(),visible:r.visible};
    });
    const lens=new T.PerspectiveCamera(53,1,.05,210);
    function leave(){
        for(const {actor,parent,p,q,visible,motion} of team){
            motion?.reset();
            const r=actor.root;
            parent.add(r);r.position.copy(p);r.quaternion.copy(q);r.visible=visible;
            actor.animate(0,.1,0,false,0,null,0,"walk");
        }
        // Instance buffers belong to this visit. Primitives and rig materials are shared.
        scene.traverse(o=>{if(o.userData.printed){o.geometry.dispose();o.material.map.dispose();o.material.dispose();}if(o.isInstancedMesh){o.dispose();o.material.dispose();}});
        ui.buttons([],null);
    }
    try{
        team.forEach(({actor})=>{const r=actor.root;scene.add(r);r.visible=true;r.rotation.set(0,PI,0);});
        const activity=make(id,scene,team,ui),tick=activity.tick;
        activity.tick=(...args)=>{
            for(const r of team)r.motion?.reset();
            return tick(...args);
        };
        return {leave,scene,lens,activity,name:field?.[1]||placesToVisit.find(q=>q.id===id).name};
    }catch(err){leave();throw err;}
}
