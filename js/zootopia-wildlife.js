import {createFriends,companionPanel} from "./zootopia-pets.js?v=1";
import {east,highway,townClear} from "./zootopia-roads.js?v=1";
const T=window.THREE;
const {random,cos,sin,hypot,PI}=Math;
const between=(a,b)=>a+random()*(b-a);
const tau=2*PI, cream=0xffefd0, ink=0x28232b, chestnut=0x8b472b, amber=0xffae27;

// All eleven animals share one low-poly draw call. Move the pool with
// the visitors, retiring distant animals instead of growing the scene.
export function createWildlife(scene,walkable,height,api) {
    const friends=createFriends(walkable,height);
    const ui=api?companionPanel(friends,api):null;
    const hits=[];
    const flock=new T.InstancedMesh(new T.SphereGeometry(1,9,7),new T.MeshStandardMaterial({roughness:.87}),320);
    flock.name="林间小动物";
    flock.frustumCulled=false;
    flock.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(flock);
    const set=["兔子","麻雀","小鹿","兔子","麻雀","老鹰","小鹿","麻雀","兔子","麻雀","老鹰"].map((kind,i)=>({
        kind,life:0,seed:random()*tau,scale:between(.84,1.1),high:i===10
    }));
    const part=new T.Object3D(),pose=new T.Object3D(),color=new T.Color(),matrix=new T.Matrix4();
    let n=0,t=0;
    function oval(c,x,y,z,w,h,d,roll=0,pitch=0){
        part.position.set(x,y,z);part.scale.set(w,h,d);part.rotation.set(pitch,0,roll);part.updateMatrix();
        flock.setMatrixAt(n,matrix.multiplyMatrices(pose.matrix,part.matrix));
        flock.setColorAt(n++,color.setHex(c));
    }
    function draw(a,pace){
        const deer=a.kind==="小鹿",rabbit=a.kind==="兔子",eagle=a.kind==="老鹰";
        const coat=deer?0xc7773d:rabbit?(a.seed<3?0xfff4df:0xd7bc9e):eagle?0x522f25:0x94634b;
        const s=t*10+a.seed,hop=Math.max(0,sin(s))*pace;
        pose.position.set(a.x,a.y+(rabbit?.26:deer?.07:0)*hop,a.z);
        pose.rotation.y=a.dir;pose.scale.setScalar(a.scale*(eagle?3.45:1));pose.updateMatrix();
        if(deer||rabbit){
            const y=deer?.83:.31,h=deer?1.4:.56,d=deer?.59:.264;
            const nod=deer&&!pace?a.pet?(a.pet.eat>0?.49:.057)*(1+cos(t*5))*.5:.27*(1+cos(t*2+a.seed)):0;
            oval(coat,0,y,0,deer?.316:.23,deer?.36:.24,d);
            oval(cream,0,y+.06,-d,.113,.122,.12);
            if(deer)oval(coat,0,1.1-nod*.5,.395,.191,.39,.185,0,.32+nod);
            oval(coat,0,h-nod,d,.244,.236,.231);
            oval(cream,0,h-.079-nod,d+.15,.15,.113,.145);
            oval(ink,0,h-.034-nod,d+.282,.052,.038,.037);
            for(const b of [-1,1]){
                oval(ink,b*.148,h+.036-nod,d+.17,.041,.054,.038);
                oval(0xffffff,b*.15,h+.058-nod,d+.2,.011,.014,.011);
                oval(coat,b*.15,h+.245-nod,d-.04,.083,deer?.16:.26,.076,-b*(deer?.94:.27));
                oval(deer?cream:0xffacb7,b*.16,h+.26-nod,d+.002,.047,deer?.103:.196,.041,-b*(deer?.94:.27));
                if(deer){
                    for(let i=0;i<4;i++)oval(cream,b*.29,y+.04+(i%2)*.092,.2-i*.146,.026,.036,.043);
                    for(const k of [-1,1]){
                        const tilt=.48*pace*sin(s)*k*b;
                        oval(coat,b*.164,.39,k*.348-tilt*.31,.074,.39,.08,0,tilt);
                        oval(chestnut,b*.164,.08,k*.348-tilt*.64,.082,.084,.105);
                    }
                }else{
                    oval(coat,b*.16,.197,-.132,.14,.18,.17);
                    oval(cream,b*.144,.076,.139,.081,.075,.144);
                }
            }
        }else{
            oval(coat,0,.15,0,.131,.126,.224);
            oval(cream,0,.134,.073,.115,.103,.154);
            oval(eagle?cream:chestnut,0,.249,.149,.125,.116,.12);
            oval(amber,0,.23,.278,.052,.037,.071);
            oval(eagle?cream:coat,0,.15,-.242,.116,.042,.136);
            for(const b of [-1,1]){
                oval(ink,b*.081,.275,.234,.021,.025,.023);
                const flap=eagle?.16+.23*sin(t*2+a.seed):.8*sin(t*19+a.seed);
                if(a.lift>.05||eagle){
                    oval(coat,b*.297*cos(flap),.179+.25*sin(flap),0,.301,.05,.139,b*flap);
                    oval(eagle?ink:chestnut,b*.637*cos(flap),.195+.632*sin(flap),-.043,.211,.033,.1,b*flap);
                }else oval(coat,b*.118,.17,-.014,.052,.097,.176);
            }
        }
    }
    function renderFriend(f,indoor=false){
        const q=indoor?{x:f.x,z:f.z,dir:PI+(f.x-2.1)*.36}:f.pos;
        if(!q)return;
        const active=Math.max(f.eat,f.pat),pulse=sin(PI*Math.min(1,active/1.22));
        const y=indoor?f.y:friends.ground(q.x,q.z);
        const bird=f.i===2,s=f.size*(indoor?1:f.i===1?1.5:1.2);
        const flap=bird&&(q.moving||f.pat>0);
        draw({kind:f.kind,pet:f,scale:s,seed:f.seed,x:q.x,z:q.z,dir:q.dir,
            y:y+(flap?(q.moving?.56:.18*pulse):0)+(f.pat>0&&f.i===0?.22*pulse:0)+(bird&&f.eat>0?.04*sin(18*t):0),
            lift:flap?1:0},q.moving?1:0);
        if(f.eat>0){
            const z=[.56,.87,.34][f.i],bite=.52+.48*f.eat/1.22;
            if(f.i===0){
                oval(0xff782c,0,.393,z,.082,.08,.244*bite,0,.31);
                for(let i=-1;i<=1;i++)oval(0x61ac43,i*.051,.392,z+.18*bite,.038,.116,.041,-i*.53);
            }else if(f.i===1){
                for(let i=-3;i<=3;i++)oval(i%2?0x68bd40:0x35883f,.041*i,.53+.09*bite,z,.037,.38*bite,.031,i*.15);
            }else for(let i=0;i<13*bite;i++)oval(0xf6b92e,.195*sin(5*i),.023,z+.11*cos(i*3),.03,.026,.024);
        }
        if(active>0){
            // Draw the two lobes of a rising heart in the same instance batch.
            const h=[1.14,1.75,.48][f.i]+.31*(1-active/1.25);
            for(const side of [-1,1])oval(0xf05760,side*.055,h,0,.081,.152,.073,-side*.61);
        }
    }
    function finish(){
        flock.count=n;
        flock.instanceMatrix.needsUpdate=true;
        if(flock.instanceColor)flock.instanceColor.needsUpdate=true;
    }
    function begin(parent,dt){
        if(flock.parent!==parent)parent.add(flock);
        flock.visible=true;
        n=0;t+=dt;
    }
    function update(visible,dt,p,driving,trip){
        flock.visible=visible;
        if(!visible)return;
        begin(scene,dt);hits.length=0;
        friends.advance(dt);
        const env=api?.environment();
        for(const f of friends.pets){
            if(f.hearts===3&&!f.stay&&env?.allowed)friends.follow(f,env,dt);
            else f.pos=null;
        }
        const safe=(x,z,r)=>x<152?townClear(x,z,r)&&walkable(x,z)&&!highway(x,z)&&!trip?.aroundCar(x,z):
            trip?.pass(x,z)&&trip.drivable(x,z,r)&&Math.abs(hypot((x-east)/122,z/83)-1)>.077;
        for(const a of set){
            const friend=friends.pets.find(f=>f.kind===a.kind);
            if(friend?.hearts===3 && set.find(o=>o.kind===a.kind)===a)continue;
            const eagle=a.kind==="老鹰",bird=a.kind==="麻雀",deer=a.kind==="小鹿";
            const r=deer?1.03:bird?.33:.57;
            let dist=hypot(p.x-a.x,p.z-a.z);
            a.life-=dt;
            if(a.life<=0||dist>(eagle?80:42)){
                let found=false;
                for(let j=0;j<12;j++){
                    const u=between(0,tau),d=between(driving||eagle?12:4.5,driving||eagle?35:deer?22:13);
                    const x=p.x+d*sin(u),z=p.z+d*cos(u);
                    if(!eagle&&(!safe(x,z,r)||set.some(o=>o!==a&&o.life>0&&hypot(x-o.x,z-o.z)<1.58)))continue;
                    Object.assign(a,{x,z,cx:x,cz:z,dir:u,life:between(19,53),change:0,lift:0});
                    dist=d;found=true;break;
                }
                if(!found){a.life=0;continue;}
            }
            if(eagle){
                const u=t*.26+a.seed;
                a.x=a.cx+cos(u)*12;a.z=a.cz+sin(u)*12;a.dir=-u;
                a.y=(a.high?33:22)+1.5*sin(u*2);
                if(hypot(a.x,a.z-33)<14)a.y+=Math.max(0,15-hypot(a.x,a.z-33)) * 3.5;
                draw(a,1);continue;
            }
            const alarm=dist<(driving?12:bird?3.5:deer?5.2:2.7);
            a.change-=dt;
            if(alarm){
                a.dir=Math.atan2(a.x-p.x,a.z-p.z);a.go=true;a.change=.64;
            }else if(a.change<=0){
                a.change=between(.64,2.1);a.go=random()<.55;a.dir+=between(-1.5,1.5);
            }
            if(bird)a.lift=T.MathUtils.damp(a.lift,alarm||a.lift>.1&&a.go?1:0,5,dt);
            if(a.go){
                const d=dt*(alarm?(driving?11:4.2):bird&&a.lift>.15?3.7:1.08);
                const x=a.x+d*sin(a.dir),z=a.z+d*cos(a.dir);
                if(safe(x,z,r)){a.x=x;a.z=z;}
                else{a.change=0;a.go=false;a.dir+=2.2;}
            }
            if(dist<(driving?3.7:1.08)){a.life=0;continue;}
            a.y=(a.x<152?height(a.x,a.z):0)+a.lift*3.8;
            if(friends.pets.some(f=>f.pos&&distanceTo(f.pos,a)<f.reach+r))continue;
            draw(a,a.go?1:0);
            if(dist<15&&friend)hits.push({a,f:friend});
        }
        for(const f of friends.pets)if(f.pos){
            renderFriend(f);
            hits.push({a:{...f.pos,y:friends.ground(f.pos.x,f.pos.z)},f});
        }
        finish();
    }
    function distanceTo(p,q){return hypot(p.x-q.x,p.z-q.z);}
    if(api){
        const button=document.getElementById("zoo-pets");
        button.onclick=()=>ui.open(false);
        // A short tap on the animal opens the corresponding food, while
        // orbit gestures stay entirely with the normal park controls.
        let start;
        const v=new T.Vector3();
        api.canvas.addEventListener("pointerdown",e=>{start={x:e.clientX,y:e.clientY};});
        api.canvas.addEventListener("pointerup",e=>{
            if(!start||!api.environment().allowed||hypot(e.clientX-start.x,e.clientY-start.y)>7)return;
            const box=api.canvas.getBoundingClientRect();
            let best=null,range=38;
            for(const {a,f} of hits){
                v.set(a.x,a.y+[.4,.81,.19][f.i],a.z).project(api.camera);
                if(v.z<0||v.z>1)continue;
                const d=hypot((v.x+1)*box.width/2+box.left-e.clientX,(1-v.y)*box.height/2+box.top-e.clientY);
                if(d<range){best={a,f};range=d;}
            }
            if(!best)return;
            if(!best.f.hearts)best.f.seed=best.a.seed??best.f.seed;
            ui.open(false,best.f.i);
        });
    }
    update.friends=friends;
    update.ui=ui;
    update.room=(room,dt)=>{
        if(!ui?.selected)friends.advance(dt);
        begin(room,dt);
        for(const f of friends.pets)if(f.hearts===3)renderFriend(f,true);
        finish();
    };
    update.focus=(dt)=>{
        const view=ui.camera(dt);
        begin(scene,dt);
        if(!ui.selected.stay)renderFriend(ui.selected);
        finish();
        return view;
    };
    return update;
}
