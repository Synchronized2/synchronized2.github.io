import {box,drum,rod,ball,cone} from "./zootopia-isles.js?v=6";
const T=window.THREE;
const cream=0xffedcd,red=0xe84c3c,teal=0x128576,gold=0xffb233,ink=0x26415a,wood=0x8d4c37;
const colors=[red,gold,teal,0x457ccc,0xa35285];
const schemes={
    market:[0xcbe8bc,0xe0dec0,"鲜果市集","苹果   ·   蜜橘   ·   青梨"],
    cafe:[0xe99e79,0xbf8157,"月亮餐厅","今日招牌   水果拼盘"],
    bread:[0xefc692,0xc48d62,"麦香烘焙坊","手作面包   每日新鲜"],
    fire:[0xaac9d4,0x9babb5,"消防训练场","穿戴装备   ·   接通水带   ·   瞄准火苗"],
    clinic:[0xb8e6df,0xd2eadf,"小熊诊室","听一听心跳吧"],
    school:[0xf5d58b,0xd4a16c,"彩虹小课堂","红   黄   绿   蓝"],
    fuel:[0xa6d4d9,0x99adb9,"风铃能源站","停稳熄火   ·   加油   ·   出发"],
    toys:[0xe3bdde,0xeaba86,"玩具工坊","小火车   ·   小熊   ·   小飞机"]
};
const hex=c=>"#"+c.toString(16).padStart(6,"0");
function print(parent,w,h,x,y,z,paint,floor=false){
    const canvas=globalThis.document?.createElement?.("canvas");
    if(!canvas?.getContext)return;
    canvas.width=1024;canvas.height=floor?832:192;
    const ctx=canvas.getContext("2d");
    paint(ctx);
    const map=new T.CanvasTexture(canvas);map.encoding=T.sRGBEncoding;
    const obj=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
    obj.position.set(x,y,z);if(floor)obj.rotation.x=-Math.PI/2;
    obj.userData.printed=true;parent.add(obj);
}
export function decorate(g,id,accent){
    const [wall,floor,name,caption]=schemes[id],industrial=id==="fire"||id==="fuel";
    const classRoom=id==="school",food=id==="cafe",bakery=id==="bread";
    const timber=food||bakery||classRoom||id==="toys";
    box(g,floor,0,-.082,0,11.04,.145,9);
    print(g,11,9,0,-.002,0,c=>{
        const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
        rect(0,0,1024,832,hex(floor));
        for(let j=0;j< (timber?26:9);j++)for(let k=-1;k<11;k++){
            const x=timber?k*244+j%3*81:k*103,y=timber?j*32:j*93;
            rect(x,y,timber?243:102,timber?31:92,(k+j)%2?"#fff1d344":"#ffffff25");
            if(timber)for(let u=0;u<4;u++)rect(x+55+42*Math.sin(j+k+u),y+4+u*7,101+32*Math.cos(j*k+u),1,"#783d201b");
        }
        if(industrial){
            for(let x=16;x<1024;x+=48)rect(x,234,32,7,"#ffe38a");
            for(const x of [195,829])rect(x,240,5,604,"#f9eac7");
        }else{
            const rug=food||classRoom;
            const x=rug?216:64,y=rug?172:587,w=1024-2*x,h=rug?546:173;
            rect(x,y,w,h,hex(accent));rect(x+5,y+5,w-10,h-10,"#fff2ce");
            rect(x+9,y+9,w-18,h-18,hex(accent));rect(x+13,y+13,w-26,h-26,"#fff1cf2c");
            for(let i=22;i<w-8;i+=24)for(const z of [y+21,y+h-21]){
                c.save();c.translate(x+i,z);c.rotate(.785);rect(-4,-4,8,8,"#fff3ce");c.restore();
            }
            if(!rug)for(let j=-4;j<=4;j++){
                c.beginPath();c.arc(512+86*j,y+h/2,j?13:25,0,6.29);c.fillStyle="#fff1ca89";c.fill();
            }
        }
        const grad=c.createLinearGradient(0,0,0,832);
        grad.addColorStop(0,"#44240ca6");grad.addColorStop(.23,"#49281114");grad.addColorStop(1,"#fff4c42a");
        rect(0,0,1024,832,grad);
        for(let i=0;i<2;i++){
            const fade=c.createLinearGradient(1024*i,0,1024*i+(i?-118:118),0);
            fade.addColorStop(0,"#41253155");fade.addColorStop(1,"#41253100");rect(0,0,1024,832,fade);
        }
    },true);
    box(g,wall,0,2.12,-4.54,11.28,4.26,.13);
    for(let j=-12;j<=12;j++)box(g,industrial?ink:cream,j*.447,1.99,-4.467,.029,3.97,.022);
    box(g,accent,0,3.931,-4.394,11.06,.41,.18);
    box(g,wood,0,3.59,-4.299,5.74,1.099,.177);
    box(g,cream,0,3.59,-4.205,5.565,1.007,.04);
    print(g,5.48,.95,0,3.59,-4.179,c=>{
        c.fillStyle=hex(industrial?ink:accent);c.fillRect(0,0,1024,192);
        c.textAlign="center";c.textBaseline="middle";c.fillStyle="#fff4da";
        const font='px "Noto Sans CJK SC","Microsoft YaHei","PingFang SC",sans-serif';
        c.font="bold 93"+font;c.fillText(name,512,63);
        c.font="bold 41"+font;c.fillText(caption,512,146);
        for(const x of [102,922])for(let j=-1;j<=1;j++){
            c.save();c.translate(x+43*j,96);c.rotate(.785);
            const r=j?8:18;c.fillStyle=j?"#fff4da":"#ffcd53";c.fillRect(-r,-r,2*r,2*r);c.restore();
        }
    });
    for(const s of [-1,1]){
        for(let j=-7;j<=7;j++)box(g,cream,s*5.329,.669,j*.594,.064,.423,.524);
        box(g,cream,s*5.427,3.81,0,.21,.108,9.04);
        for(const z of [-2,1.69]){
            for(const u of [-1,1]){
                box(g,cream,s*5.242,2.103,z+u*1.226,.208,2.292,.127);
                box(g,cream,s*5.291,2.186,z+u*.411,.049,2.022,.041);
            }
            for(const j of [-1,0,1]){
                const u=z+j*.6;
                drum(g,wood,s*5.231,1.113,u,.121,.228);
                for(let k=-1;k<=1;k++)ball(g,k?teal:0x8aaf41,s*5.21,1.315,u+k*.091,.092,.161,.073);
                ball(g,j?gold:red,s*5.202,1.454,u,.094);
            }
        }
        for(const x of [3.37,4.684]){
            drum(g,ink,x*s,3.837,-3.46,.022,.736);
            cone(g,industrial?ink:accent,x*s,3.536,-3.46,.265,.299);
            ball(g,0xffe397,x*s,3.346,-3.46,.128);
        }
        if(industrial){
            box(g,ink,3.31*s,1.563,-4.417,3.13,3.14,.11);
            for(let j=0;j<12;j++)box(g,0x7794a3,3.31*s,.123+j*.251,-4.329,2.965,.222,.07);
            for(const k of [-1,1])for(let j=0;j<6;j++)box(g,j%2?gold:ink,3.31*s+1.456*k,.204+j*.36,-4.25,.148,.359,.134);
        }
        if(bakery){
            for(let j=0;j<5;j++){
                const x=s*(2.416+j*.47);
                ball(g,0xd58031,x,1.139,-2.694,.184,.143,.36);
                for(let u=-1;u<=1;u++)box(g,0xffc875,x,1.276,-2.695+u*.13,.173,.016,.029).rotation.y=.417;
            }
        }
        if(food){
            for(let j=0;j<4;j++){
                const x=s*(.74+.294*j);
                rod(g,ink,[x,2.6,-4.18],[x,2.42,-4.18],.019);
                ball(g,gold,x,2.321,-4.18,.113,.111,.043);
            }
        }
    }
    if(food){
        ball(g,gold,.737,1.973,-4.172,.497,.496,.046);
        ball(g,0x5c392e,.926,2.114,-4.133,.418,.417,.045);
        for(let i=0;i<9;i++)box(g,cream,1.453+.669*Math.cos(i*3),1.611+.301*Math.sin(i*5),-4.161,.084,.084,.051).rotation.z=.785;
    }
    if(id==="fire"){
        for(const s of [-1,1]){
            box(g,ink,s*1.399,.045,-2.88,.433,.085,.457);
            cone(g,red,s*1.399,.344,-2.88,.204,.637);
            drum(g,cream,s*1.399,.344,-2.88,.114,.117);
        }
        box(g,wood,0,.081,-3.16,1.87,.18,.93);
    }
    if(id==="fuel")for(const x of [0,3.35]){
        box(g,ink,x,.112,-3.31,1.57,.226,1.096);
        box(g,cream,x,2.321,-3.31,1.49,.231,1.01);
        for(let i=-1;i<=1;i++)drum(g,i===0?red:gold,x+i*.27,1.073,-2.848,.087,.067).rotation.x=Math.PI/2;
        for(let i=0;i<13;i++){
            const a=i*Math.PI/12;
            ball(g,ink,x+.674+.489*Math.sin(a),1.09-.64*Math.cos(a),-3.232,.061,.107,.072);
        }
    }
}
