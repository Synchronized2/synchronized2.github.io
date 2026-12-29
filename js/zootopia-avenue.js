export const placesToVisit=[
    ["market","水果超市",0x22946f],["cafe","月亮餐厅",0xe06644],
    ["bread","麦香面包店",0xd78a32],["fire","消防站",0xc53e36],
    ["clinic","小熊医院",0x309cab],["school","彩虹学校",0x5665ab],
    ["fuel","加油站",0x297387],["toys","玩具店",0xb65386]
].map(([id,name,color],i)=>({id,name,color,x:39+i*4.52,z:-10.86}));
export const fields=[["sand","沙滩挖沙"],["kite","放风筝"],["horse","草原骑马"],["ski","雪山滑雪"]];
export const onAvenue=(x,z)=>x>35.8&&x<74.1&&z>-10.1&&z<-5.4;
export function atDoor(p){
    if(Math.abs(p.z+10.7)>1.81)return null;
    return placesToVisit.find(m=>Math.abs(m.x-p.x)<2.26);
}
export function buildAvenue(land,kit,trunk,glowing){
    const {batch}=kit,g=kit.group(land),T=window.THREE;
    if(!g?.isObject3D)return;
    g.name="风铃商街";
    const cream=0xffedcd,ink=0x254965;
    if(!glowing||typeof globalThis.document?.createElement!=="function")return;
    const page=document.createElement("canvas");
    if(!page.getContext)return;
    page.width=512;page.height=768;
    const ctx=page.getContext("2d",{willReadFrequently:true});
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.font='bold 56px "Noto Sans CJK SC","Microsoft YaHei","PingFang SC","Droid Sans Fallback",sans-serif';
    const atlas=new T.CanvasTexture(page);atlas.encoding=T.sRGBEncoding;
    const sign=new T.MeshBasicMaterial({map:atlas});
    const glass=[0,1,2].map(()=>new T.MeshStandardMaterial({color:0x86d1db,emissive:0xffad51}));
    const panel=(color,x,y,z,w,h,d)=>batch(g,"box",color,x,y,z,w,h,d);
    panel(0xe2c69d,54.82,-.051,-11.85,36.72,.115,5.02);
    placesToVisit.forEach(({x,name,color},i)=>{
        const top=4.62+(i%3)*.31;
        for(let u=-1.92;u<=1.92;u+=.64)for(let v=-8.96;v<=-5.95;v+=.7)trunk(x+u,v,.46);
        panel(cream,x,top/2,-7.55,4.34,top,3.47);
        panel(color,x,top,-7.55,4.47,.28,3.72);
        panel(ink,x,top+.19,-7.55,4.31,.13,3.61);
        // Each roof has a distinct skyline and a large three-dimensional shop emblem.
        const y=top+.28,facade=[0xffe3a5,0xffceaf,0xf4cd93,0xf5aa83,0xd8f1ec,0xf6e0b0,0xc1e2e5,0xffcee2][i];
        panel(facade,x,top-1.34,-9.293,4.29,2.66,.044);
        const bead=(c,u,h,z,w,b=w,d=w)=>batch(g,"tuft",c,x+u,y+h,z,w,b,d);
        for(const s of [-1,1]){
            panel(cream,x+s*2.034,top*.5,-9.364,.15,top,.155);
            panel(ink,x+s*1.33,1.464,-9.606,1.186,.034,.038);
            panel(cream,x+s*1.33,.466,-9.706,1.371,.09,.39);
            for(let j=-2;j<=2;j++){
                const u=s*1.33+.231*j;
                bead(j%2?0x579050:0x84bb47,u,.579-y,-9.779,.144,.14,.113);
                bead(j%2?0xff8265:0xffdc5c,u,.683-y,-9.825,.076);
            }
            panel(cream,x+s*1.35,top-.85,-9.456,.052,.98,.05);
            panel(cream,x+s*1.35,top-.85,-9.454,.836,.06,.05);
            panel(ink,x+s*1.35,top-1.134,-9.582,1.067,.05,.056);
            for(let k=-2;k<=2;k++)panel(ink,x+s*1.35+k*.229,top-1.278,-9.58,.032,.32,.032);
            for(let k=0;k<5;k++)panel(cream,x+s*1.894,3.23+.28*k,-9.39,k%2?.194:.282,.105,.06);
        }
        if(i===1||i===2||i===5||i===7){
            for(let j=0;j<6;j++)panel(j%2?color:ink,x,y+j*.143,-7.53,4.43-j*.18,.152,3.86-j*.58);
            panel(cream,x+1.344,y+.714,-7.49,.45,1.326,.454);
            panel(color,x+1.344,y+1.39,-7.49,.585,.198,.57);
        }else{
            panel(cream,x,y+.135,-7.52,4.25,.269,3.53);
            for(let j=-4;j<=4;j++)panel(color,x+j*.466,y+.298,-9.21,.212,.174,.199);
        }
        const a=-9.276;
        if(i===0){
            bead(0xef5238,0,.697,a,.546,.548,.429);
            bead(0x508847,.237,1.219,a,.291,.132,.131);
            panel(ink,x,1.238+y,a,.089,.36,.078);
        }else if(i===1){
            bead(0xffbf40,0,.715,a,.614,.615,.163);
            bead(ink,-.175,.861,a-.089,.47,.474,.13);
            for(const s of [-1,1])bead(glowing,s*.85,.774,a,.098);
        }else if(i===2){
            for(let j=-2;j<=2;j++){
                bead(0xdb8849,j*.287,.585,a,.39,.446-.033*Math.abs(j),.372);
                bead(cream,j*.287,.764,a-.32,.044,.171,.065);
            }
        }else if(i===3||i===4){
            if(i===4){
                panel(0xd73f41,x,y+.738,a,.31,1.239,.266);
                panel(0xd73f41,x,y+.74,a,1.24,.308,.276);
            }else{
                panel(ink,x,y+.428,a,1.726,.145,.567);
                for(const s of [-1,1])bead(s===1?color:0x3685ef,s*.465,.679,a,.339,.318,.295);
                panel(ink,x+1.53,y+1,-7.61,.078,2.2,.08);
                panel(color,x+1.036,y+1.86,-7.61,.959,.452,.062);
            }
        }else if(i===5){
            bead(ink,0,.82,a,.618,.617,.17);
            bead(cream,0,.82,a-.112,.532,.534,.118);
            panel(ink,x,y+.983,a-.231,.07,.391,.02);
            panel(ink,x+.143,y+.824,a-.234,.331,.056,.02);
        }else if(i===6){
            bead(0xfaaa31,0,.655,a,.419,.418,.383);
            batch(g,"cone",0xfaaa31,x,y+1.088,a,.393,.78,.395);
            for(const s of [-1,1])for(let j=0;j<3;j++)panel(cream,x+s*(.816+.094*j),y+.488+.203*j,a,.668,.102,.13);
        }else{
            for(const s of [-1,1])bead(0xbc7745,.465*s,1.158,a,.24);
            bead(0xe2a059,0,.774,a,.603,.536,.422);
            for(const s of [-1,1])bead(ink,s*.22,.816,a-.39,.064);
            bead(cream,0,.596,a-.398,.22,.16,.114);bead(ink,0,.655,a-.509,.081);
        }
        panel(color,x,1.21,-9.31,4.24,2.42,.18);
        panel(ink,x,1.03,-9.43,1.05,2.06,.13);
        panel(0x659799,x,1.21,-9.51,.82,1.49,.08);
        panel(0xffc03e,x+.32,1,-9.58,.08,.32,.08);
        for(const s of [-1,1]){
            panel(cream,x+s*1.33,1.2,-9.46,1.3,1.49,.15);
            panel(glass[i%3],x+s*1.33,1.2,-9.55,1.12,1.29,.05);
            panel(cream,x+s*1.33,1.2,-9.6,.057,1.32,.05);
            panel(color,x+s*1.33,.41,-9.67,1.36,.17,.34);
        }
        for(let j=-1;j<=1;j++){
            const u=x+j*1.35;
            panel(ink,u,top-.85,-9.31,.98,1.16,.11);
            panel(glass[(i+j+3)%3],u,top-.85,-9.39,.82,1,.08);
            panel(color,u,top-1.47,-9.44,1.08,.117,.25);
        }
        for(let j=-5;j<=5;j++){
            panel(j%2?color:cream,x+.38*j,2.29,-9.77,.38,.119,.89);
            panel(j%2?color:cream,x+.38*j,2.19,-10.18,.38,.22,.09);
            batch(g,"bud",glowing,x+.38*j,2.07,-10.235,.061,.062,.061);
        }
        ctx.fillStyle="#"+color.toString(16).padStart(6,"0");ctx.fillRect(0,i*96,512,96);
        ctx.fillStyle="#fff8dc";ctx.fillText(name,256,i*96+50);
        for(const side of [-1,1]){
            ctx.beginPath();ctx.arc(256+side*226,i*96+48,9,0,2*Math.PI);ctx.fill();
        }
        const geo=new T.PlaneGeometry(3.17,.61);
        const uv=geo.attributes.uv;
        for(let j=0;j<uv.count;j++)uv.setY(j,(7-i+.03+.94*uv.getY(j))/8);
        const label=new T.Mesh(geo,sign);label.rotation.y=Math.PI;label.position.set(x,2.74,-9.51);g.add(label);
    });
    atlas.needsUpdate=true;
    g.userData.lamps=(night,time,p)=>{
        g.visible=Math.abs(p.x-55)<84&&Math.abs(p.z+8)<65;
        if(g.visible)glass.forEach((m,i)=>m.emissiveIntensity=night*(.24+1.6*T.MathUtils.smoothstep(sinPhase(time,i),-.6,.5)));
    };
    function sinPhase(time,i){return Math.sin(time*.21+i*2.7);}
}
