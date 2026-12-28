// One familiar animal per species. Trust and the choice of where to live
// outlast any particular rendering of the transient woodland population.
import {treeClear} from "./zootopia-roads.js?v=2";
const T=window.THREE;
const {sin,cos,hypot,PI}=Math;
const key="zoo-animal-friends-v1";
const kinds=[
    {kind:"兔子",name:"棉花",food:"喂胡萝卜",reach:.39,size:.76,x:3.42,z:12.63,y:.064},
    {kind:"小鹿",name:"点点",food:"喂青草",reach:.67,size:.59,x:1.04,z:12.57,y:.064},
    {kind:"麻雀",name:"啾啾",food:"撒谷子",reach:.23,size:.96,x:1.79,z:12.77,y:.905}
];
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z);
export function createFriends(walk,height){
    let save={},writable=true;
    try{save=JSON.parse(localStorage.getItem(key)||"{}")||{};}catch{}
    const pets=kinds.map((k,i)=>{
        const data=save[k.kind]||{};
        const hearts=Number.isInteger(data.hearts)&&data.hearts>=0&&data.hearts<=3?data.hearts:0;
        return {...k,i,hearts,stay:hearts===3&&data.stay===true,meals:Number.isSafeInteger(data.meals)&&data.meals>=0?data.meals:0,
            seed:Number.isFinite(data.seed)?data.seed:[1.3,2.1,4.8][i],pos:null,eat:0,pat:0,blocked:0};
    });
    function persist(){
        try{
            localStorage.setItem(key,JSON.stringify(Object.fromEntries(pets.map(({kind,hearts,stay,meals,seed})=>
                [kind,{hearts,stay,meals,seed}]))));
            writable=true;
        }catch{writable=false;}
    }
    function feed(pet,inside=false){
        if(pet.eat>0||inside&&pet.hearts<3||!inside&&pet.stay)return false;
        pet.hearts=Math.min(3,pet.hearts+1);
        pet.meals++;pet.eat=1.22;
        persist();return true;
    }
    function stay(pet,value) {
        if(pet.hearts<3)return;
        pet.stay=value;pet.pos=null;persist();
    }
    function advance(dt){
        for(const pet of pets){
            pet.eat=Math.max(0,pet.eat-dt);
            pet.pat=Math.max(0,pet.pat-dt);
        }
    }
    // Ground and clearance are checked against the park, island, parked
    // vehicle, other pets and all present people. Never cut a corner across water.
    function clear(pet,x,z,env){
        const r=pet.reach;
        if(hypot(x-env.p.x,z-env.p.z)<r+.39)return false;
        for(const q of env.others)if(hypot(q.x-x,q.z-z)<r+.43)return false;
        for(const other of pets)if(other!==pet&&other.pos&&hypot(other.pos.x-x,other.pos.z-z)<r+other.reach+.11)return false;
        const pad=r*.74;
        for(const [dx,dz] of [[0,0],[pad,0],[-pad,0],[0,pad],[0,-pad]]){
            const u=x+dx,v=z+dz;
            if(env.away?!env.trip.pass(u,v):!walk(u,v)||env.trip?.aroundCar(u,v))return false;
            if(u<152&&!treeClear(u,v,.16))return false;
        }
        return true;
    }
    function spot(pet,env,feedView=false){
        const {p,yaw}=env;
        const heading=yaw+(feedView?0:[1.08,-1.12,2.83][pet.i]);
        const ranges=feedView?[2.15,2.7,1.74,3.2]:[1.76,2.46,3.18,1.31,3.88];
        for(const radius of ranges)for(let j=0;j<16;j++){
            const a=heading+Math.ceil(j/2)*(j%2?1:-1)*PI/8;
            const x=p.x+radius*sin(a),z=p.z+radius*cos(a);
            if(!clear(pet,x,z,env))continue;
            if(feedView){
                let sight=true;
                for(let d=.38;d<radius-.11;d+=.21){
                    const u=p.x+d*sin(a),v=p.z+d*cos(a);
                    if((env.away?!env.trip.pass(u,v):!walk(u,v)||env.trip?.aroundCar(u,v))||
                        env.others.some(q=>hypot(q.x-u,q.z-v)<.51)){sight=false;break;}
                }
                if(!sight)continue;
            }
            return {x,z,dir:a+PI};
        }
        return null;
    }
    function follow(pet,env,dt){
        const to=spot(pet,env);
        if(!to){pet.pos=null;return;}
        let q=pet.pos;
        if(!q||distance(q,env.p)>6.2||pet.blocked>.8||!clear(pet,q.x,q.z,env)){
            pet.pos=to;pet.blocked=0;return;
        }
        const gap=distance(q,to);
        q.moving=false;
        if(gap<.18){
            pet.blocked=0;q.dir=Math.atan2(env.p.x-q.x,env.p.z-q.z);return;
        }
        const angle=Math.atan2(to.x-q.x,to.z-q.z);
        const step=Math.min(gap,dt*Math.min(8,1.3+gap*3));
        for(const turn of [0,.6,-.6,1.13,-1.13]){
            const dx=step*sin(angle+turn),dz=step*cos(angle+turn);
            const count=Math.max(1,Math.ceil(step/.15));
            let valid=true;
            for(let j=1;j<=count;j++)if(!clear(pet,q.x+dx*j/count,q.z+dz*j/count,env)){valid=false;break;}
            if(valid){
                q.x+=dx;q.z+=dz;q.dir=angle+turn;q.moving=true;
                pet.blocked=turn?pet.blocked+dt*.5:0;return;
            }
        }
        pet.blocked+=dt;
    }
    function ground(x,z){return x<152?height(x,z):.043;}
    return {pets,feed,stay,spot,advance,follow,ground,get writable(){return writable;}};
}

// Shared controls for the outdoor encounter and the balcony camera.
export function companionPanel(friends,api){
    const get=id=>document.getElementById("pet-"+id);
    const panel=get("panel"),tabs=[...panel.querySelectorAll("[data-pet]")];
    let chosen=null,inside=false,env;
    const view=new T.PerspectiveCamera(57,1,.025,500);
    const tip=s=>{get("tip").textContent=s;};
    function paint(){
        const f=chosen,full=f.hearts===3;
        for(const [i,b] of tabs.entries()){
            b.setAttribute("aria-pressed",String(f===friends.pets[i]));
            b.disabled=inside&&friends.pets[i].hearts!==3;
        }
        get("title").textContent=f.kind+" · "+f.name;
        get("hearts").textContent="♥".repeat(f.hearts)+"♡".repeat(3-f.hearts);
        get("hearts").setAttribute("aria-label","亲近度 "+f.hearts+"/3");
        get("feed").textContent=f.food;
        get("feed").hidden=!inside&&f.stay;
        get("feed").disabled=f.eat>0;
        get("pat").hidden=!full||!inside&&f.stay;
        get("reside").hidden=!full;
        get("reside").textContent=inside?(f.stay?"带出门":"留在树屋"):
            env.away?"开回树屋":f.stay?"去树屋看它":"带回树屋";
        get("place").textContent=inside?"风铃树屋 · 阳台":f.stay?"住在树屋":full?"跟随六一":"林间相遇";
        tip(!full?"再喂 "+(3-f.hearts)+" 次，"+f.name+"就愿意跟你走啦":
            f.stay?"在树屋安家啦 · 已喂 "+f.meals+" 次":inside?"出门会跟随六一，也可以留在这里。":"已经是好朋友啦 · 已喂 "+f.meals+" 次");
        if(!friends.writable)tip("浏览器无法保存，本次游玩仍可继续。");
    }
    function choose(f){
        if(!inside&&!f.stay){
            const q=friends.spot(f,env,true);
            if(!q){api.notice("走到旁边宽敞的地方，再叫小动物过来吧。");return false;}
            f.pos=q;
        }
        if(chosen&&chosen!==f&&chosen.hearts<3)chosen.pos=null;
        chosen=f;paint();return true;
    }
    function open(home,index){
        if(chosen)return;
        inside=home;env=api.environment();
        if(!inside&&!env.allowed)return;
        const f=friends.pets[index]||friends.pets.find(k=>home?k.hearts===3:!k.stay)||(!home?friends.pets[0]:null);
        if(!f||!choose(f))return;
        api.clear();
        if(document.pointerLockElement)document.exitPointerLock();
        panel.hidden=false;api.park.classList.add("pets-open");
        get("close").focus({preventScroll:true});
    }
    function close(){
        if(!chosen)return;
        if(chosen.hearts<3)chosen.pos=null;
        chosen=null;panel.hidden=true;api.park.classList.remove("pets-open");api.clear();
        api.canvas.focus({preventScroll:true});
    }
    tabs.forEach((b,i)=>b.onclick=()=>choose(friends.pets[i]));
    get("close").onclick=close;
    get("feed").onclick=()=>{
        const f=chosen;
        if(!f||!friends.feed(f,inside))return;
        paint();
        if(friends.writable)tip(f.hearts===3&&f.meals===3?"三颗心！"+f.name+"要跟着六一走啦！":
            [f.name+"咔嚓咔嚓吃起了胡萝卜",f.name+"低头嚼着嫩草",f.name+"啄起了金黄的谷子"][f.i]);
    };
    get("pat").onclick=()=>{
        if(!chosen)return;
        chosen.pat=1.25;tip(chosen.name+["开心地蹦了一下！","亲昵地点点头！","扑扑翅膀和你打招呼！"][chosen.i]);
    };
    get("reside").onclick=()=>{
        if(!chosen||chosen.hearts!==3)return;
        if(inside){
            friends.stay(chosen,!chosen.stay);paint();
        }else{
            const index=chosen.i,away=env.away;
            close();api.goHome(away,index);
        }
    };
    window.addEventListener("keydown",e=>{
        if(!chosen)return;
        e.stopImmediatePropagation();
        if(e.key==="Escape"){e.preventDefault();close();}
    },true);
    function camera(dt){
        const f=chosen;
        friends.advance(dt);
        get("feed").disabled=f.eat>0;
        const aspect=api.canvas.clientWidth/Math.max(1,api.canvas.clientHeight);
        view.aspect=aspect;
        if(inside){
            const x=aspect<1?f.x:2.15;
            view.position.set(2.10,1.32,10.68);
            view.lookAt(x,aspect<1?f.y+[.38,.49,.19][f.i]:.46,12.64);
            view.fov=aspect<1?65:Math.max(49,2*Math.atan(1.12/aspect)*180/PI);
        }else if(!f.stay){
            const q=f.pos,y=friends.ground(q.x,q.z),d=Math.min(distance(q,env.p)-.33,[1.48,1.97,1.1][f.i]);
            view.position.set(q.x+d*sin(q.dir),y+[.91,1.56,.62][f.i],q.z+d*cos(q.dir));
            view.lookAt(q.x,y+[.31,.61,.16][f.i],q.z);
            view.fov=aspect<1?77:[70,84,67][f.i];
        }
        view.updateProjectionMatrix();view.updateMatrixWorld();
        return !inside&&f.stay?api.camera:view;
    }
    return {open,close,camera,get selected(){return chosen;},get inside(){return inside;}};
}
