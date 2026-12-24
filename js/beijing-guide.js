import {areas, roads, sites, lake} from "./beijing-park.js";

const get = id => document.getElementById(id);
const storageKey = "beijing-passport-v1";
const stops = sites.filter(s=>s.type!=="gate");
const point = (x,z)=>[(x+92)*5,(z+76)*4.72];

function drawPlan(canvas, player, yaw) {
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#c2dcb0";
    ctx.fillRect(0,0,900,828);
    function disc(x,z,r,c) {
        ctx.fillStyle=c;
        ctx.beginPath();
        ctx.arc(...point(x,z),r,0,2*Math.PI);
        ctx.fill();
    }
    const colors=["#f1ddad","#efd19e","#abbee0","#ffbf9d","#9ed0da","#c5bbd6","#97c59d","#ffe594","#8ed4d9"];
    for (let i=0;i<450;i++) disc(Math.sin(i*2.37)*90,Math.cos(i*6.9)*93+10,5+i%6,"#79a97455");
    for (const {x,z,area} of sites) disc(x,z-7,area===0 ? 68 : 86,colors[area]);
    ctx.lineJoin = ctx.lineCap = "round";
    for(const road of roads) {
        ctx.beginPath();
        for(const [x,z] of road) ctx.lineTo(...point(x,z));
        ctx.strokeStyle = "#fff8dd";
        ctx.lineWidth = 21;
        ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(...point(lake.x,lake.z),5*lake.rx,4.72*lake.rz,.1,0,Math.PI*2);
    ctx.fillStyle="#6cb9ca";
    ctx.fill();
    for (const {x,z,area} of sites) {
        disc(x,z,8,"#fdf8e8");
        disc(x,z,5,areas[area][4]);
    }
    ctx.fillStyle="#496659";ctx.font="bold 23px sans-serif";ctx.fillText("↑ 北",809,60);
    ctx.save();
    ctx.translate(...point(player.x,player.z));ctx.rotate(yaw);
    ctx.beginPath();ctx.moveTo(0,-24);ctx.lineTo(16,16);ctx.lineTo(0,10);ctx.lineTo(-16,16);ctx.closePath();
    ctx.lineWidth=6;ctx.strokeStyle="white";ctx.stroke();
    ctx.fillStyle="#ed3f35";ctx.fill();ctx.restore();
}

export function createGuide(visit) {
    const dialog = get("guide"), stamps = new Set();
    try {
        const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
        for (const item of stops) if(saved.includes(item.id)) stamps.add(item.id);
    } catch { /* Keep session progress when storage is blocked. */ }
    function button(text, onClick) {
        const b=document.createElement("button");
        b.textContent=text;
        b.onclick=onClick;
        return b;
    }
    function destination(site) {
        const b=button(site.name,()=>{dialog.close();visit(site);});
        b.classList.toggle("earned",stamps.has(site.id));
        b.title="前往"+site.name;
        return b;
    }
    function select(index) {
        for(const b of dialog.querySelectorAll("[data-area]")) {
            b.classList.toggle("selected", Number(b.dataset.area)===index);
            b.setAttribute("aria-pressed",String(Number(b.dataset.area)===index));
        }
        get("area-name").textContent=areas[index][0]+" · 选择目的地";
        get("places").replaceChildren(...sites.filter(s=>s.area===index).map(destination));
    }
    areas.forEach(([,name,x,z,color],i)=>{
        const label=button(name,()=>select(i));
        const tab=button(name,()=>select(i));
        const [u,v]=point(x,z-6);
        label.dataset.area=tab.dataset.area=i;
        Object.assign(label.style,{left:u/9+"%",top:v/8.28+"%",background:color});
        get("plan").append(label);get("area-tabs").append(tab);
    });
    function count(){get("score").textContent=stamps.size+" / "+stops.length;}
    count();
    get("close").onclick=()=>dialog.close();
    dialog.addEventListener("click",e=>{
        const r=dialog.getBoundingClientRect();
        if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dialog.close();
    });
    return {
        get open(){return dialog.open;},
        show(map,area,player,yaw) {
            get("atlas").hidden=!map;get("passport").hidden=map;
            get("heading").textContent=map ? "园区地图" : "游园护照 · "+get("score").textContent;
            if(map) {
                drawPlan(get("plan").querySelector("canvas"),player,yaw);
                select(area);
            } else get("passport").replaceChildren(...stops.map(destination));
            dialog.showModal();
            dialog.scrollTop=0;
        },
        stamp(site) {
            stamps.add(site.id);count();
            try {localStorage.setItem(storageKey,JSON.stringify([...stamps]));} catch {}
            return stamps.size===stops.length;
        }
    };
}
