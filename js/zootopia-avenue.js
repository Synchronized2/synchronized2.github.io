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
