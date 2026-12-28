import {east,highway,townClear} from "./zootopia-roads.js?v=1";
const T=window.THREE;
const {random,cos,sin,hypot,PI}=Math;
const between=(a,b)=>a+random()*(b-a);
const tau=2*PI, cream=0xffefd0, ink=0x28232b, chestnut=0x8b472b, amber=0xffae27;

// All eleven animals share one low-poly draw call. Move the pool with
// the visitors, retiring distant animals instead of growing the scene.
export function createWildlife(scene,walkable,height) {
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
            const nod=deer&&!pace?.27*(1+cos(t*2+a.seed)):0;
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
    return function update(visible,dt,p,driving,trip){
        flock.visible=visible;
        if(!visible)return;
        n=0;t+=dt;
        const safe=(x,z,r)=>x<152?townClear(x,z,r)&&walkable(x,z)&&!highway(x,z)&&!trip?.aroundCar(x,z):
            trip?.pass(x,z)&&trip.drivable(x,z,r)&&Math.abs(hypot((x-east)/122,z/83)-1)>.077;
        for(const a of set){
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
            draw(a,a.go?1:0);
        }
        flock.count=n;
        flock.instanceMatrix.needsUpdate=true;
        if(flock.instanceColor)flock.instanceColor.needsUpdate=true;
    };
}
