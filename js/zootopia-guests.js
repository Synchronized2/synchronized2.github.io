// Sculpted for the town from the character portraits supplied in
// Synchronized2/Daifu (022f27b), data/images/hero/*/*_portrait.png
// and app/src/main/assets/characters/{plants,zombies}. No external assets.
import {group,box,ball,rod,cone} from "./zootopia-isles.js?v=6";
import {piece as part} from "./zootopia-street-art.js?v=3";
const T=window.THREE;
const {PI,sin,cos,max,abs,atan2,acos,hypot}=Math;
export const ultramanNames=[
    "迪迦","赛罗","银河","特利迦","梦比优斯","泽塔","布莱泽","欧布","艾克斯","维克特利",
    "戴拿","盖亚","阿古茹","高斯","奈克瑟斯","麦克斯","杰克","赛文","初代","泰罗",
    "雷欧","爱迪","葛雷","帕瓦特","乔尼亚斯","阿斯特拉","希卡利","泰迦","风马","泰塔斯",
    "罗索","布鲁","格丽乔","捷德","捷德终极","银河维克特利","赛罗无限","迪迦闪耀","特利迦永恒","泽塔德尔塔天爪",
    "欧布三位一体","艾克斯贝塔火花","盖亚至高","阿古茹SV","奈克瑟斯红色青年","高斯日蚀","梦比优斯凤凰勇者","赛文X","黑暗迪迦","银河初升"
];
export const plantNames=[
    "向日葵","豌豆射手","坚果墙","大嘴花","寒冰射手","樱桃炸弹","高坚果","冰西瓜投手","小喷菇","阳光菇",
    "胆小菇","大喷菇","魅惑菇","火爆辣椒","地刺","地刺王","玉米投手","西瓜投手","南瓜头","三叶草",
    "仙人掌","海蘑菇","灯笼草","磁力菇","卷心菜投手","花盆","金盏花","双发射手","三线射手","火炬树桩",
    "香蒲","杨桃","咖啡豆","忧郁菇","冰菇","毁灭菇","土豆地雷","窝瓜","玉米加农炮","棱镜草",
    "保龄球射手","菜问","能量花","激光豆","原始豌豆射手","原始向日葵","猫尾草","闪电芦苇","甜菜护卫","月光花"
];
export const zombieNames=[
    "普通僵尸","路障僵尸","铁桶僵尸","读报僵尸","舞王僵尸","小丑僵尸","撑杆僵尸","铁栅门僵尸","橄榄球僵尸","矿工僵尸",
    "跳舞僵尸","潜水僵尸","雪橇车僵尸","海豚骑士僵尸","气球僵尸","蹦极僵尸","梯子僵尸","投石车僵尸","伽刚特尔","小鬼僵尸",
    "巨人僵尸","旗帜僵尸","报纸僵尸","戴夫僵尸","喷火僵尸","冰车僵尸","章鱼僵尸","渔夫僵尸","机器僵尸","鸡舍僵尸",
    "野人僵尸","骑士僵尸","法师僵尸","海盗僵尸","船长僵尸","滚筒僵尸","路障海盗僵尸","失落之城僵尸","未来僵尸","黑暗时代僵尸",
    "埃及僵尸","电工僵尸","旗帜路障僵尸","西部牛仔僵尸","钢琴僵尸","巨浪沙滩僵尸","冰鼬僵尸","飞行员僵尸","机械巨人","彩陶僵尸"
];
export const names=[...ultramanNames,...plantNames,...zombieNames];
export const guestRadius=k=>k<50?.58:k<100?.45:.63;
const cream=0xfff3d6,silver=0xb6c4d5,pewter=0x57677c,white=0xfffdf5,ink=0x172139,red=0xe42436,
    blue=0x175eb8,purple=0x503aac,gold=0xf6ab18,ice=0x16dffb,light=0xb2ffff;
// Convert painted sRGB swatches once before the park's filmic tone map.
const shaded=new WeakSet();
function piece(g,key,draw){
    const o=part(g,key,draw);
    if(!shaded.has(o.geometry)){
        const a=o.geometry.attributes.color,c=new T.Color();
        for(let i=0;i<a.count;i++){
            c.fromBufferAttribute(a,i).convertSRGBToLinear();
            a.setXYZ(i,c.r,c.g,c.b);
        }
        shaded.add(o.geometry);
    }
    return o;
}
const sides=[-1,1],paint=new T.MeshBasicMaterial();
const detail=new T.SphereGeometry(1,8,5);
const tint=Array(detail.attributes.position.count*3).fill(1);
detail.setAttribute("color",new T.Float32BufferAttribute(tint,3));
function bead(g,c,x,y,z,w,h=w,d=w){
    const b=ball(g,c,x,y,z,w,h,d);b.geometry=detail;return b;
}
// Each row defines height, two radii, colour up to the next row, optional
// chevron rise, and X/Z offsets. A shared boundary keeps stripes flush.
function profile(g,rows,n=16){
    const p=[],colors=[],indices=[],c=new T.Color();
    for(let j=0;j<rows.length-1;j++){
        c.setHex(rows[j][3]);
        const base=p.length/3;
        for(let l=0;l<2;l++){
            const [y,w,d,,rise=0,x=0,z=0]=rows[j+l];
            for(let i=0;i<n;i++){
                const a=2*PI*i/n,u=sin(a),v=cos(a);
                p.push(x+w*u,y+rise*abs(u),z+d*v);
                const shade=.82+.18*abs(v);
                colors.push(c.r*shade,c.g*shade,c.b*shade);
            }
        }
        for(let i=0;i<n;i++){
            const a=base+i,b=base+(i+1)%n;
            indices.push(a,b,a+n,b,b+n,a+n);
        }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(p,3));
    geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    // Smooth the seam between adjacent bands without blurring the paint.
    const norms=geo.attributes.normal,v=new T.Vector3(),u=new T.Vector3();
    for(let i=2*n;i<norms.count;i+=2*n)for(let j=i;j<i+n;j++){
        v.fromBufferAttribute(norms,j).add(u.fromBufferAttribute(norms,j-n)).normalize();
        norms.setXYZ(j,v.x,v.y,v.z);norms.setXYZ(j-n,v.x,v.y,v.z);
    }
    const mesh=new T.Mesh(geo,paint);g.add(mesh);return mesh;
}
function line(g,c,r,...path){
    for(let i=1;i<path.length;i++)rod(g,c,path[i-1],path[i],r);
}
function oval(g,c,x,y,z,w,h,d,tilt=0,turn=0){
    const o=ball(g,c,x,y,z,w,h,d);
    o.rotation.order="YXZ";o.rotation.y=turn;o.rotation.z=tilt;return o;
}
function helmet(t,k){
    const zero=k===1,galaxy=k===2,trigger=k===3;
    const edge=galaxy?ice:trigger?gold:pewter;
    profile(t,[
        [-.26,.07,.09,pewter,0,0,.052],[-.226,.133,.156,silver,0,0,.038],
        [-.143,.208,.193,silver,0,0,.012],[-.038,.241,.214,silver],
        [.086,.245,.226,silver],[.164,.19,.171,silver],[.218,.11,.102,silver],[.236,0,0]
    ],20);
    // Front-to-back fin and the coloured lens in its forehead setting.
    profile(t,[[.015,.027,.199,pewter,0,0,.038],[.123,.048,.211,silver,0,0,.015],
        [.22,.039,.166,galaxy?ice:silver,0,0,-.025],[galaxy?.347:.303,.005,.014,silver,0,0,-.08]],10);
    if(galaxy){
        profile(t,[[.068,.024,.016,ice,0,0,.235],[.215,.063,.055,ice,0,0,.115],
            [.35,0,0,ice,0,0,-.056]],6);
    }
    oval(t,pewter,0,.113,.229,.032,.056,.014);
    oval(t,zero?0x47ffac:trigger?0x8979ff:light,0,.114,.24,.021,.042,.012);
    for(const s of sides){
        const angle=(zero?.435:galaxy?.355:.26)*s;
        // Swept visor with a recessed bezel, pale centre and tiny glint.
        oval(t,zero?ink:pewter,s*.115,.002,.185,.113,.066,.042,angle,s*.43);
        oval(t,galaxy||zero?0xffbc19:0xffe490,s*.115,.005,.197,.099,.052,.04,angle,s*.43);
        oval(t,galaxy||zero?0xffee68:0xfffcec,s*.113,.01,.207,.087,.043,.035,angle,s*.43);
        bead(t,white,s*.088,.024,.246,.016,.01,.006);
        line(t,edge,.014,[s*.028,.018,.226],[s*.132,.083,.187],[s*.21,.137,.086]);
        profile(t,[[-.143,.012,.014,pewter,0,s*.19,.025],[-.055,.042,.075,silver,0,s*.236,-.025],
            [.075,.016,.062,silver,0,s*.249,-.05],[.113,.003,.015,silver,0,s*.251,-.105]],8);
        oval(t,edge,s*.258,-.028,-.025,.012,.062,.034,s*-.3);
        line(t,pewter,.011,[s*.205,-.061,.118],[s*.116,-.15,.185],[s*.055,-.204,.196]);
        if(zero){
            profile(t,[[.038,.023,.068,pewter,0,s*.158,.107],[.128,.056,.136,silver,0,s*.185,.022],
                [.21,.051,.123,silver,0,s*.218,-.023],[.315,.022,.072,silver,0,s*.277,-.125],
                [.385,.001,.004,silver,0,s*.321,-.196]],8);
            line(t,pewter,.012,[s*.158,.114,.152],[s*.215,.227,.083],[s*.276,.306,-.049]);
        }else if(galaxy||trigger){
            line(t,edge,.018,[s*.045,.054,.223],[s*.14,.152,.151],[s*.171,.221,.042]);
        }
    }
    oval(t,pewter,0,-.072,.216,.03,.076,.022);
    oval(t,ink,0,-.147,.205,.084,.025,.011);
    oval(t,silver,0,-.157,.212,.066,.013,.009);
    oval(t,pewter,0,-.221,.177,.052,.022,.013);
}
function torso(t,k){
    const zero=k===1,galaxy=k===2,trigger=k===3;
    const suit=zero?blue:galaxy?red:purple;
    profile(t,[
        [.744,.122,.112,red],[.863,.178,.139,zero?red:suit],
        [.95,.17,.119,zero?blue:galaxy?red:suit,.082],
        [1.054,.194,.129,zero?pewter:silver,.123],
        [1.129,.217,.146,zero?blue:red,.111],
        [1.217,.227,.157,silver,.104],[1.275,.23,.156,galaxy?ice:zero?pewter:gold,.114],
        [1.313,.207,.15,silver,.095],[1.342,.188,.131,trigger?gold:galaxy?ice:zero?silver:gold,.083],
        [1.369,.162,.124,suit,.063],[1.431,.109,.087,suit],[1.543,.09,.085]
    ],20);
    for(const s of sides){
        line(t,zero?silver:red,.021,[s*.173,.927,.033],[s*.087,1.043,.113],[s*.053,1.114,.14]);
        if(zero||galaxy)line(t,galaxy?ice:silver,.017,[s*.072,1.248,.149],[s*.178,1.309,.121],[s*.205,1.39,.061]);
        if(zero)for(let i=0;i<3;i++)line(t,pewter,.009,[s*.063,1.32+i*.033,.155],[s*.143,1.362+i*.02,.111]);
    }
    if(k===0||trigger){
        for(const s of sides){
            const stripe=trigger?gold:silver;
            line(t,stripe,.013,[s*.049,1.258,.155],[s*.156,1.326,.126],[s*.222,1.409,.039]);
            line(t,stripe,.015,[s*.067,1.343,.148],[s*.145,1.388,.104],[s*.176,1.426,.012]);
        }
    }
    const y=1.303;
    oval(t,ink,0,y,.154,.062,.079,.026);
    oval(t,trigger?gold:silver,0,y,.168,.057,.073,.033);
    oval(t,0x0889dc,0,y,.19,.043,.054,.029);
    oval(t,ice,0,y+.008,.211,.03,.036,.014);
    bead(t,white,-.009,y+.021,.222,.014);
}
function heroArm(t,k,s){
    const color=k===1?blue:k===2?red:purple;
    profile(t,[[-.515,.058,.064,k===1?blue:silver,0,s*.024,.112],[-.418,.077,.081,k===3?gold:color,0,s*.036,.059],
        [-.36,.085,.087,silver,.019,s*.035,.026],[-.293,.076,.078,color,0,s*.036],
        [-.218,.082,.088,k===1?blue:red,.034,s*.03],[-.078,.098,.101,silver,.021,s*.018],
        [.005,.108,.113,k===1?silver:color],[.078,.079,.084,silver],[.104,.023,.03]],12);
    if(k===1)for(let i=0;i<3;i++)oval(t,silver,s*.083,.057-i*.045,0,.042,.037,.103);
    if(k===2)oval(t,ice,s*.097,-.405,.067,.022,.109,.057);
    oval(t,k===1?blue:silver,s*.019,-.552,.137,.072,.093,.077);
    bead(t,k===1?blue:silver,-s*.04,-.54,.17,.032,.048,.04);
}
function upperLeg(t,k,s){
    profile(t,[[-.419,.072,.084,k===1||k===3?red:silver],
        [-.31,.089,.092,k===1?blue:red,.035*s],[-.137,.111,.106,k===0?purple:k===3?purple:red,.057],
        [.01,.107,.125,k===2?red:k===3?purple:red],[.084,.047,.063]],12);
}
function boot(t,k){
    const base=k===1?red:k===3?purple:silver;
    profile(t,[[-.34,.068,.089,base,0,0,.012],[-.253,.076,.081,k===2?ice:base],
        [-.146,.088,.097,k===3?gold:k===2?ice:base,.052],[-.095,.086,.09,k===2?red:k===3?silver:base,.041],
        [-.028,.079,.088,k===3?red:base],[.039,.074,.077]],12);
    oval(t,base,0,-.303,.012,.068,.074,.079);
}
const stem=0x489f25,leaf=0x77cb28,pea=0xa7e324,brown=0x693017;
function eyes(t,z,y,d,w=1){
    for(const s of sides){
        oval(t,ink,s*d,y,z,.032*w,.065*w,.022*w);
        bead(t,white,s*d-.008*w,y+.027*w,z+.019*w,.01*w,.015*w,.007*w);
    }
}
function foliage(t){
    for(const s of sides)for(const b of sides){
        const l=oval(t,b>0?leaf:stem,s*.155,.078,b*.116,.221,.06,.116,s*.12,-s*b*.52);
        l.rotation.x=b*.13;
        line(t,stem,.01,[0,.109,0],[s*.164,.138,b*.12],[s*.291,.117,b*.173]);
    }
}
function bloom(t){
    for(let i=0;i<17;i++){
        const a=i*2*PI/17;
        oval(t,i%2?0xffb70e:0xffd334,.331*sin(a),.331*cos(a),-.022,.075,.115,.067,-a);
    }
    oval(t,0x8f460e,0,0,0,.333,.322,.136);
    oval(t,0xe38a25,0,0,.021,.319,.304,.139);
    eyes(t,.149,.064,.12);
    for(const s of sides)bead(t,0xff9d54,s*.189,-.025,.129,.053,.027,.015);
    line(t,brown,.012,[-.169,-.063,.135],[-.092,-.106,.15],[0,-.123,.152],[.092,-.106,.15],[.169,-.063,.135]);
}
function shooter(t,cold=false){
    const body=cold?0x8ee8ff:pea, leafColor=cold?0x59b86b:leaf, stemColor=cold?0x3c8f4b:stem;
    oval(t,body,0,.025,-.034,.294,.286,.284);
    line(t,stemColor,.035,[0,.127,-.264],[0,.166,-.353],[0,.1,-.413]);
    oval(t,leafColor,0,.097,-.388,.062,.098,.034).rotation.x=.52;
    for(const s of sides){
        oval(t,ink,s*.151,.114,.171,.038,.062,.028,0,s*.57);
        bead(t,white,s*.151,.138,.197,.012);
    }
    // A flared tube with a recessed mouth, facing the direction of travel.
    const snout=profile(t,[[.092,.151,.151,leaf],[.236,.111,.111,pea],[.315,.18,.18,pea],
        [.354,.189,.189,leaf],[.381,.159,.159,stem],[.371,.127,.127,ink],[.282,.085,.085]],16);
    snout.rotation.x=PI/2;
    oval(t,0x112508,0,0,.351,.123,.123,.018);
}
function cherry(t){
    oval(t,0xd92f45,-.16,.08,0,.18,.2,.18);
    oval(t,0xf04a55,.16,.08,0,.18,.2,.18);
    line(t,stem,.025,[0,.2,0],[-.06,.38,.01],[-.02,.53,.07]);
    line(t,stem,.025,[0,.2,0],[.08,.37,-.01],[.03,.53,.07]);
    oval(t,leaf,-.08,.47,.04,.13,.04,.07,-.25);
    oval(t,leaf,.08,.47,.04,.13,.04,.07,.25);
    eyes(t,.17,.1,.09,.72);
}
function walnut(t){
    profile(t,[[0,.244,.193,0x9d5b1f],[.046,.326,.264,0xbb7525],[.23,.38,.318,0xdd9127],
        [.426,.366,.307,0xe3a534],[.588,.312,.266,0xf2b63a],[.733,.199,.174,0xf3c34f],[.79,.074,.068,gold],[.8,0,0]],20);
    for(const s of sides){
        oval(t,brown,s*.144,.482,.266,.105,.103,.056,0,s*.38);
        oval(t,0xfff4c5,s*.144,.484,.278,.097,.096,.061,0,s*.38);
        bead(t,ink,s*.14,.476,.338,.023);
        line(t,brown,.011,[s*.244,.637,.132],[s*.266,.575,.173],[s*.25,.547,.206],[s*.28,.491,.199]);
        line(t,0xb66d23,.016,[s*.312,.116,.169],[s*.323,.173,.164],[s*.319,.27,.186]);
    }
    oval(t,ink,0,.354,.314,.064,.018,.014);
    line(t,0xab6522,.011,[-.115,.77,.072],[-.058,.72,.174],[-.087,.689,.184],[-.067,.661,.212]);
}
function maw(t,top){
    const s=top?1:-1;
    // Two hinged halves with their own lip, palate and staggered teeth.
    const jaw=profile(t,[[0,.319,.339,0x9738ba],[.115,.309,.308,0x8d30b7],
        [.212,.238,.247,0xb14ad6],[.282,.127,.135,0xb950dc],[.308,0,0]],18);
    if(!top)jaw.rotation.x=PI;
    oval(t,stem,0,0,0,.353,.048,.369);
    oval(t,0x461451,0,-s*.025,0,.307,.04,.318);
    for(let i=-4;i<=4;i++){
        const a=(i+(top?0:.46))*.355;
        const tooth=cone(t,0xfff6d4,.287*sin(a),-s*.076,.305*cos(a),.042,.132);
        if(top)tooth.rotation.x=PI;
    }
    if(top)for(let i=-2;i<=2;i++){
        const spike=cone(t,leaf,.15*sin(i*.74),.257,-.135*cos(i*.74),.055,.148);
        spike.rotation.x=-.38*cos(i*.74);spike.rotation.z=-.58*sin(i*.74);
    }
}
function plant(parent,k){
    const g=group(parent);
    const variant=k>=50&&k<100?(k-50)%4:null;
    const baseKind=variant===0?5:variant===1?4:variant===2?6:variant===3?7:4;
    const base=piece(g,"root"+k,t=>{
        if(baseKind===6)return walnut(t);
        foliage(t);
        line(t,stem,.047,[0,.073,0],[.014,.36,-.022],[0,baseKind===7?.445:.711,0]);
        for(const s of sides)oval(t,leaf,s*.097,.294,0,.112,.047,.061,s*.52);
    });
    const top=group(g,0,baseKind===4?.801:baseKind===7?.783:.727,0);
    if(k===15)piece(top,"cherry",cherry);
    else if(k===14)piece(top,"icepea",t=>shooter(t,true));
    else if(baseKind===4||baseKind===5)piece(top,"bloom"+k,baseKind===4?bloom:shooter);
    let jaws;
    if(baseKind===7){
        top.rotation.y=.59;
        jaws=sides.map(s=>piece(top,"jaw"+s,t=>maw(t,s>0)));
    }
    return {g,update(step,idle){
        const bounce=abs(sin(step)),roll=.112*sin(step)+.035*sin(idle);
        g.position.y=bounce*(baseKind===6?.077:.046);
        if(baseKind===6){
            base.rotation.z=roll;base.position.y=abs(roll)*.263;
        }else{
            top.rotation.z=roll;top.rotation.x=.063*sin(step*2+idle);
            top.position.x=.04*sin(step);
            if(jaws){
                const a=.36+.18*sin(idle*1.76+step*.24);
                for(let i=0;i<2;i++){
                    const sign=sides[i];
                    jaws[i].rotation.x=-sign*a;
                    jaws[i].position.y=sign*(.06+.23*sin(a));
                }
            }
        }
    }};
}
const skin=0x899772,jacket=0x794529,jeans=0x354365;
function zombieBody(t){
    profile(t,[[.651,.171,.123,jacket],[.69,.218,.148,jacket],[.999,.176,.139,jacket,0,0,.054],
        [1.202,.207,.137,jacket,0,0,.122],[1.293,.137,.123,jacket,0,0,.183],
        [1.332,.082,.094]],12);
    oval(t,cream,0,1.026,.209,.09,.241,.027).rotation.x=.32;
    line(t,red,.034,[0,1.24,.277],[0,1.052,.249],[.029,.87,.192]);
    for(let i=0;i<4;i++)line(t,white,.009,[-.022,1.164-i*.068,.296-i*.014],[.029,1.143-i*.068,.292-i*.014]);
    for(const s of sides)line(t,0xaf7141,.023,[s*.113,1.243,.228],[s*.077,1.094,.239],[s*.117,1.026,.18]);
}
function zombieFace(t,k){
    oval(t,skin,0,.025,0,.297,.328,.277);
    oval(t,skin,0,-.133,.123,.248,.172,.177);
    for(const s of sides){
        const r=s>0?.113:.094;
        oval(t,0x50543e,s*.14,.068,.223,r+.017,r+.021,.066);
        oval(t,0xfff7d4,s*.14,.068,.241,r,r,.069);
        bead(t,ink,s*.129,.06,.309,.023);
        bead(t,0x435238,s*.029,-.023,.301,.013,.02,.008);
        oval(t,skin,s*.274,-.035,.002,.047,.071,.042);
    }
    oval(t,0x52212b,-.008,-.147,.294,.164,.086,.032,-.1);
    for(const [x,y] of [[-.088,-.107],[-.017,-.097],[.084,-.177],[-.029,-.192]])
        box(t,0xfff8cf,x,y,.327,.042,.04,.021);
    if(k===9){
        const hat=group(t,.032,.251,0);
        hat.rotation.z=-.239;
        box(hat,0xf07012,0,0,0,.558,.053,.528);
        profile(hat,[[0,.239,.239,0xe15b0b],[.046,.222,.222,0xff8212],[.339,.11,.11,0xff8e1e],[.474,.056,.056,0xf47a0e],[.476,0,0]],12);
    }else for(let i=-2;i<=2;i++)
        line(t,ink,.011,[i*.077,.278-abs(i)*.022,0],[i*.092,.368-abs(i)*.027,-.04],[i*.097+.036,.352-abs(i)*.03,-.045]);
}
function biped(parent,k,type=k){
    const g=group(parent),zombie=k>=8;
    const body=piece(g,"body"+k,t=>zombie?zombieBody(t):torso(t,k));
    const face=piece(body,"helmet"+k,t=>zombie?zombieFace(t,k):helmet(t,k));
    face.position.set(0,zombie?1.477:1.741,zombie?.166:0);
    const joints=[];
    for(const s of sides){
        const arm=piece(body,"arm"+k+s,t=>{
            if(!zombie)return heroArm(t,k,s);
            rod(t,jacket,[0,0,0],[s*.028,-.424,.086],.09);
            ball(t,jacket,0,0,0,.095);
            rod(t,skin,[s*.028,-.424,.086],[s*.016,-.566,.126],.057);
            oval(t,skin,s*.016,-.578,.131,.073,.098,.076);
            for(let i=-1;i<=1;i++)bead(t,skin,i*.04,-.653,.143,.022,.047,.021);
        });
        arm.position.set(s*(zombie?.22:.261),zombie?1.198:1.339,zombie?.114:0);
        const thigh=piece(g,"thigh"+k+s,t=>{
            if(!zombie)return upperLeg(t,k,s);
            rod(t,jeans,[0,0,0],[0,-.269,0],.101);
            rod(t,skin,[0,-.21,0],[0,-.39,0],.071);
        });
        thigh.position.set(s*.106,zombie?.75:.806,0);
        const calf=piece(thigh,"calf"+k,t=>{
            if(!zombie)return boot(t,k);
            rod(t,jeans,[0,0,0],[0,-.287,0],.084);
            ball(t,jeans,0,-.222,0,.106,.081,.109);

        });
        calf.position.y=-.38;
        const foot=piece(calf,"foot"+k,t=>{
            const c=zombie?0x502e1f:k===1?red:k===3?purple:silver;
            oval(t,c,0,-.009,.059,.094,.081,.159);
            oval(t,zombie?ink:pewter,0,-.064,.065,.097,.027,.168);
        });
        foot.position.y=zombie?-.29:-.34;
        joints.push({s,arm,thigh,calf,foot});
    }
    if(type<50){
        const accent=[0xff7b2f,0x39d9ff,0x88f4ff,0xffa52e,0xd842ff,0x38f4ba,0xff5b52,0x6f7cff][type%8];
        oval(g,accent,0,1.312,.205,.035,.046,.018);
        line(g,accent,.009,[-.105,1.28,.173],[0,1.37,.199],[.105,1.28,.173]);
    }else if(type>=100){
        const accent=[0x6d7885,0xf4e6c8,0xc52a3a,0xffc21c,0x3b83f6,0x7c4dff][type%6];
        oval(g,accent,0,1.32,.205,.045,.052,.018);
        if(type===100)oval(g,0x4d5561,0,1.63,.03,.22,.035,.18);
        if(type===101)box(g,0xfff6d3,0,1.31,.23,.13,.02,.015);
        if(type===102)for(let i=-2;i<=2;i++)line(g,0xd1323d,.012,[i*.055,1.65,.02],[i*.075,1.78,-.02]);
        if(type===103)for(const side of sides)bead(g,0xff4d67,side*.17,1.57,.13,.04,.06,.03);
    }
    return {g,update(step,idle){
        const pace=step===0?0:1,up=-.022*sin(step)**2;
        const pelvis=zombie?.747:.790;
        body.position.y=up;body.rotation.y=.11*sin(step);
        face.rotation.y=.138*sin(idle*.8)-body.rotation.y*.66;
        face.rotation.x=(zombie?.137:0)+.04*sin(step*2+idle);
        for(const {s,arm,thigh,calf,foot} of joints){
            const f=s*sin(step),swing=pace*max(0,s*cos(step));
            const lift=(zombie?.081:.116)*swing;
            const reach=(zombie?.184:.203)*f;
            // Solve both segments to the ankle. Keep the supporting sole
            // level even while the opposite knee is lifted.
            const upper=.38,lower=-foot.position.y,drop=pelvis+up-.091-lift;
            const dist=hypot(drop,reach);
            const bend=acos(Math.min(1,(dist*dist+upper*upper-lower*lower)/(2*upper*dist)));
            thigh.position.y=pelvis+up;
            thigh.rotation.x=-atan2(reach,drop)-bend;
            calf.rotation.x=acos(Math.min(1,(dist*dist-upper*upper-lower*lower)/(2*upper*lower)));
            foot.rotation.x=-thigh.rotation.x-calf.rotation.x;
            arm.rotation.x=(zombie?-.24:-.055)+(zombie?.2:.48)*f;
        }
    }};
}
export function guest(parent,k){
    const g=group(parent);
    g.name=names[k];
    const flowers=k>=50&&k<100;
    const heroBase=k<50 ? k%4 : 0;
    const zombieBase=k>=100 ? 8+(k%2) : heroBase;
    const person=flowers?plant(g,k):biped(g,zombieBase,k);
    if(flowers){
        g.scale.setScalar(.914);
        return {g,update:person.update};
    }
    // Distant walkers share a single pre-posed mesh per character. Keep
    // full articulation and ankle IK only within normal viewing distance.
    const far=part(g,"far"+k,t=>{
        person.update(0,0);
        t.add(person.g);
    });
    g.add(person.g);
    let distant=false;
    return {g,update(step,idle,distance=0){
        distant=distance>(distant?20:23);
        far.visible=distant;
        person.g.visible=!distant;
        if(distant){
            far.rotation.z=sin(step)*.035;
            far.position.y=abs(sin(step))*.028;
        }else person.update(step,idle);
    }};
}
