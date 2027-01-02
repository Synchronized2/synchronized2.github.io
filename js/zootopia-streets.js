import {road,group,tau,stops,box} from "./zootopia-isles.js?v=6";
import {linkZ} from "./zootopia-roads.js?v=2";
import {instanceParts} from "./zootopia-art.js?v=5";
import {atPerson} from "./zootopia-traffic.js?v=2";
import {motor,light,aspect,stopSign} from "./zootopia-street-art.js?v=3";
import {guest,names,guestRadius} from "./zootopia-guests.js?v=3";
const {abs,sin,cos,hypot,PI,min,max,sqrt}=Math;
const clamp=window.THREE.MathUtils.clamp;
const near=(a,b,d)=>abs(a.x-b.x)<d&&abs(a.z-b.z)<d;
const within=(a,b,d)=>near(a,b,d)&&(a.x-b.x)**2+(a.z-b.z)**2<d*d;

// Both the cars and the player have forward +Z in local space.
export function overlap(a,b,gap=0){
    if(!near(a,b,8+gap))return false;
    const x=a.x-b.x,z=a.z-b.z;
    const u=abs(a.c*b.c+a.s*b.s),v=abs(a.s*b.c-a.c*b.s);
    return abs(x*a.c-z*a.s)<a.width+gap+b.width*u+b.length*v&&
        abs(x*a.s+z*a.c)<a.length+gap+b.width*v+b.length*u&&
        abs(x*b.c-z*b.s)<b.width+gap+a.width*u+a.length*v&&
        abs(x*b.s+z*b.c)<b.length+gap+a.width*v+a.length*u;
}

// Compile the lane once. Arc length keeps speed independent of bend radius.
function circuit(points){
    let total=0;
    const pieces=[];
    for(let i=0;i<points.length;i++){
        const [x,z]=points[i],[u,v]=points[(i+1)%points.length];
        const len=hypot(u-x,v-z);
        if(len<.001)continue;
        pieces.push({x,z,start:total,end:total+len,s:(u-x)/len,c:(v-z)/len});
        total+=len;
    }
    function sample(h,d){
        let i=h.segment||0;
        if(d<pieces[i].start)i=0;
        while(d>=pieces[i].end&&i<pieces.length-1)i++;
        const q=pieces[i];
        h.segment=i;h.s=q.s;h.c=q.c;
        h.x=q.x+(d-q.start)*q.s;h.z=q.z+(d-q.start)*q.c;
    }
    return {total,sample};
}
function loop(lane){
    const p=[];
    function arc(x,z,r,a,b,n=28){
        for(let i=0;i<=n;i++){
            const ang=a+(b-a)*i/n;
            p.push([x+r*cos(ang),z+r*sin(ang)]);
        }
    }
    if(lane===0){
        arc(46,linkZ,3.08,-PI/2,-1.5*PI);
        arc(194,linkZ,3.08,PI/2,-PI/2);
    }else if(lane===1){
        arc(89,-3,2.96,0,-PI);
        arc(95,26,8.96,PI,PI/2);
        arc(441,32,2.96,PI/2,-PI/2);
        arc(95,26,3.04,PI/2,PI);
    }else if(lane===2){
        arc(-28.65,-5,2.66,0,-PI);
        arc(-28.65,14,2.66,PI,0);
    }else{
        const dir=lane===3?1:-1;
        for(let i=0;i<480;i++){
            const q=road(dir*i*tau/480,-3.05*dir);
            p.push([q.x,q.z]);
        }
    }
    return circuit(p);
}
function ground(x,z,lane){
    if(lane===2)return .09;
    if(x<232&&abs(z-linkZ)<5)return .103;
    if(abs(z-32)<5&&x<464||lane===1)return .085;
    return .055;
}
const period=24;
function state(t,vertical){
    t%=period;
    if(vertical)return t<13?0:t<21?2:t<23?1:0;
    return t<10?2:t<12?1:0;
}
// Only approaching vehicles obey a stop line. Once the front crosses it,
// finish clearing the junction, including on amber and all-red intervals.
function signal(q,h,dir,hold=false){
    const vertical=h.lane!=null?h.lane>=3:abs(h.c)>(q.x>210?.5:.707);
    const sign=Math.sign(dir*(vertical?h.c:h.s));
    const front=sign*(vertical?q.z-h.z:q.x-h.x)-h.length;
    const line=q.x===89?7.5:13;
    if(front<line||front>line+1.65||abs(vertical?h.x-q.x:h.z-q.z)>(vertical?19:6.4))return false;
    return hold||(vertical?q.ns:q.ew)!==2;
}
export function streets(scene,parade,rng=Math.random){
    const root=group(scene);root.name="风铃镇交通";
    const cars=[],walkers=[],posts=[],lights=[],stopsAt=[],nearCars=[],nearFeet=[],nearSigns=[],nearLights=[];
    const rnd=(a,b)=>a+rng()*(b-a);
    let clock=rnd(0,period);
    function head(x,z,a,vertical){
        const item=light(root,x,z,a);
        posts.push({x,z,g:item.g,r:.23});
        return {...item,vertical};
    }
    for(const [x,z,offset] of [[89,linkZ,0],[231.4,linkZ,7],[237.4,32,14],[462.6,32,2]]){
        const heads=[];
        for(const s of [-1,1]){
            const line=x===89?7.5:13;
            heads.push(head(x-line*s,z+5.38*s,-s*PI/2,false));
            if(x!==89||s<0){
                const u=z-line*s;
                const center=x===89?89:350+Math.sign(x-350)*122*sqrt(1-(u/83)**2);
                heads.push(head(center-6.82*s,u,s>0?PI:0,true));
            }
        }
        lights.push({x,z,offset,heads});
    }
    const crossingLights=[-1,1].map(s=>head(6.7-3.6*s,linkZ+5.04*s,-s*PI/2,false));
    for(const [x,z,sign] of [[59,linkZ+5.74,1],[171,linkZ-5.74,-1],[166,37.7,1],[381,26.35,-1]]){
        posts.push({x,z,g:stopSign(root,x,z,sign>0?PI:0),r:.2});
        stopsAt.push({x,z,sign,name:["风铃商街","松林桥东","森林大道","星光东站"][stopsAt.length]});
    }
    // 13 ambient vehicles across the bridge, forest road, town shuttle
    // and the two ring-road directions. Family cars and floats are separate.
    const vehiclesPerLoop=[2,4,1,3,3];
    for(const [i,n] of vehiclesPerLoop.entries()){
        const lane=loop(i),phase=rnd(.12,.85);
        for(let j=0;j<n;j++){
            const bus=i!==2&&j%4===0;
            const kind=bus?2:i===2||rng()<.34?0:1;
            const car=motor(root,kind,bus?(j?2:0):Math.floor(rnd(0,6)));
            car.lane=lane;car.i=i;car.bus=bus;
            car.d=(j+phase+rnd(-.1,.1))*lane.total/n;
            car.max=i===2?3.4:bus?rnd(7.8,9.4):rnd(9.8,13.5);
            car.v=car.max;car.wait=0;car.last=null;
            lane.sample(car,car.d);
            // Do not seed crossing traffic inside a junction.
            if(i>=3&&lights.some(q=>near(car,q,15))){
                const initial=car.d;
                // A junction and a passing bus can fill the first 38 m.
                // Search within this car's share of the loop before skipping it.
                for(let k=1;2.1*k<lane.total/n;k++){
                    car.d=(initial+2.1*k)%lane.total;lane.sample(car,car.d);
                    if(!lights.some(q=>near(car,q,15))&&!cars.some(o=>near(o,car,8)))break;
                }
                if(lights.some(q=>near(car,q,15))||cars.some(o=>near(o,car,8))){root.remove(car.g);continue;}
            }
            cars.push(car);
        }
    }
    function stroll(x,z,u,v,k,y=.01){
        const len=hypot(u-x,v-z);
        const g=group(root);
        g.name=names[k];g.visible=false;
        const w={g,k,r:guestRadius(k),x,z,ax:x,az:z,dx:(u-x)/len,dz:(v-z)/len,len,y,
            d:rnd(0,len),dir:rng()<.5?1:-1,speed:rnd(.82,1.52),pause:0,step:0};
        w.x+=w.dx*w.d;w.z+=w.dz*w.d;
        w.facing=Math.atan2(w.dx*w.dir,w.dz*w.dir);
        walkers.push(w);
    }
    // Short, surveyed pavements clear of the aircraft wings, tree trunks,
    // the castle doors and the family boarding spots.
    // Both sides of town get the four heroes. Alternate taller silhouettes
    // with low plants so the family remains visible on the footpaths.
    // The full 150-character pool is sampled per pedestrian. Models remain lazy
    // and are built only when a walker enters the player's nearby streaming ring.
    const roster=Array.from({length:names.length},(_,i)=>i);
    for(const [i,p] of [
        [-11,1.2,-2,1.2],[6.9,-7,16,-7],[-20,29,-11,29],[-17,11.3,-12.7,11.3],
        [-23.6,-11,-23.6,4],[-33.14,-4,-33.14,19],[-23.6,11.5,-23.6,16],
        [5,26,10,26],[11,38,15.5,38],[-16,38,-11,38],[38,15,45,15],
        [35,-13.53,50,-13.53],[55,-13.53,71,-13.53],[44,-25.55,79,-25.55],
        [82,1,82,21],[100,37.6,130,37.6],[172,26.3,204,26.3],
        [260,37.6,299,37.6],[362,37.6,395,37.6],[163,-25.3,205,-25.3]
    ].entries())stroll(...p,roster[Math.floor(rng()*roster.length)]);
    for(const [j,a] of Object.values(stops).entries()){
        const p=road(a-.067,5.8),q=road(a+.067,5.8);
        if(abs(p.z-32)<10||abs(p.z-linkZ)<8&&p.x<245)continue;
        stroll(p.x,p.z,q.x,q.z,[4,5,2,7,3,8,6][j],.03);
    }
    // The crossing walker waits for east-west traffic to stop at the fork.
    const crossing=group(root,83.7,.112,linkZ);
    for(let j=-5;j<=5;j++)box(crossing,0xfff2cc,0,0,j*.796,2.12,.016,.434);
    for(const s of [-1,1])box(crossing,0xfff2cc,-2.5*s,0,2.38*s,.23,.018,4.07);
    instanceParts(crossing);
    stroll(83.7,linkZ-5.74,83.7,linkZ+5.74,1);
    const scout=walkers.at(-1);
    scout.d=0;scout.z=scout.az;scout.dir=1;scout.facing=0;scout.step=0;
    let crossingNow=false,cycle=-1;
    function cross(dt,h,people){
        const tick=clock%period;
        if(!crossingNow){
            if(tick<13||tick>15.75||cycle===Math.floor(clock/period))return;
            if(h&&near(scout,h,8)&&abs(h.x-scout.x)<4.6||
                cars.some(a=>abs(a.x-scout.x)<a.length+1.32&&abs(a.z-linkZ)<5.4))return;
            cycle=Math.floor(clock/period);crossingNow=true;
        }
        const d=clamp(scout.d+dt*1.73*scout.dir,0,scout.len);
        const p={x:scout.x,z:scout.az+d};
        if(h&&!h.familyCar&&atPerson(h,p,.59)||people.some(a=>within(a,p,.96))||
            cars.some(a=>near(p,a,6)&&atPerson(a,p,.62)))return;
        scout.d=d;scout.z=p.z;scout.y=abs(p.z-linkZ)<4.94?.111:.016;scout.step+=dt*9;
        if(d===0||d===scout.len){scout.dir*=-1;crossingNow=false;scout.step=0;}
    }
    const zebra=parade.zebra,trial={};
    // Cache local participants once per frame, including the longest
    // braking distance plus travel during a slow frame.
    function local(out,list,p,r){
        out.length=0;
        for(const a of list)if(near(a,p,r))out.push(a);
    }
    function focus(p){
        local(nearCars,cars,p,65);local(nearFeet,walkers,p,49);
        local(nearSigns,posts,p,49);local(nearLights,lights,p,54);
    }
    function blocked(x,z,r=.43){
        const p={x,z};
        for(const a of cars)if(!a.knocked&&near(a,p,5)&&atPerson(a,p,r))return true;
        for(const w of walkers)if(within(w,p,r+w.r))return true;
        for(const s of posts)if(within(s,p,r+s.r))return true;
        return false;
    }
    // Priority at the ends of shuttle routes. Once a vehicle is in the
    // turn, the other stops outside its swept envelope.
    const ends=[[0,46,linkZ,-1,0],[0,194,linkZ,1,0],[1,441,32,1,0],[1,89,-3,0,-1],[2,-28.65,-5,0,-1],[2,-28.65,14,0,1]];
    function hazard(h,dir,pad,global=false){
        if(dir&&near(h,{x:89,z:32},18)){
            const d=max(h.x-89,32-h.z);
            if(d>12&&d<14&&((h.x>100&&dir*h.s<-.5)||(h.z<21&&dir*h.c>.5))&&
                nearCars.some(a=>a.i===1&&a.x<99&&a.z>22))return "路口礼让";
        }
        if(dir)for(const [lane,x,z,s,c] of ends){
            const gap=(h.x-x)*s+(h.z-z)*c;
            const stop=lane===2?6.45:9.4;
            if(gap<stop||gap>stop+1.35||abs((h.x-x)*c-(h.z-z)*s)>4||dir*(h.s*s+h.c*c)>-.45)continue;
            for(const v of nearCars)if(!v.knocked&&v.i===lane&&near(v,{x,z},7)&&
                ((v.x-x)*s+(v.z-z)*c)>(v.s*s+v.c*c>0?-4.78:-.36))return "车辆转弯";
        }
        if(dir)for(const q of nearLights){
            if(signal(q,h,dir))return "红灯停车";
            if(q.occupied&&signal(q,h,dir,true))return "路口礼让";
            // The safari bay joins the ring inside the upstream stop line.
            // A vehicle setting off there must still check for cross traffic.
            if(q.occupied&&q.z===32&&abs(h.c)>.5&&abs(h.x-q.x)<15&&
                (q.z-h.z)*dir*h.c>0&&abs(q.z-h.z)>9.5&&abs(q.z-h.z)<13.5&&
                nearCars.some(a=>a.i===1&&abs(a.x-q.x)<13.5))return "路口礼让";
        }
        if(!h.familyCar){
            for(const w of global?walkers:nearFeet)if(atPerson(h,w,w.r+pad))return "礼让行人";
            for(const s of global?posts:nearSigns)if(atPerson(h,s,s.r+pad))return "注意路灯";
        }
        for(const a of global?cars:nearCars)if(overlap(h,a,pad))return a.bus?"礼让公交":"礼让汽车";
        return "";
    }
    function moveWalker(w,dt,people,h){
        if((w.pause-=dt)>0)return;
        const d=clamp(w.d+dt*w.speed*w.dir,0,w.len);
        const x=w.ax+w.dx*d,z=w.az+w.dz*d;
        const p={x,z};
        if(h&&atPerson(h,p,w.r+.06)||people.some(o=>within(p,o,w.r+.49))||
            posts.some(o=>within(p,o,w.r+o.r))||cars.some(o=>near(p,o,5)&&atPerson(o,p,w.r+.05))){
            w.pause=.6;w.step=0;w.dir*=-1;return;
        }
        w.d=d;w.x=x;w.z=z;w.step+=dt*w.speed*6.3;
        if(d===0||d===w.len){
            w.pause=rnd(.65,3.6);w.dir*=-1;w.speed=rnd(.86,1.55);w.step=0;
        }
    }
    let pivotTime=0;
    function pivot(p){
        pivotTime=1;
        return !nearCars.some(a=>within(a,p,6.65));
    }
    function occupied(v,p,people,h){
        if(h&&overlap(h,p,h.familyCar ? .02 : .09))return true;
        if(h?.turn&&within(p,h.turn,7.1)&&!within(v,h.turn,7.1)&&
            (h.turn.x-v.x)*v.s+(h.turn.z-v.z)*v.c>0)return true;
        if(h&&!h.parked&&!(h.waiting&&within(v,h,7.4))){
            const closing=(h.x-v.x)*v.s+(h.z-v.z)*v.c>0;
            if(pivotTime>0&&closing&&within(h,p,8.8)&&!within(h,v,7.4))return true;
            if(v.i===1&&abs(h.x-89)<23&&abs(h.z-32)<23&&
                (p.x>=100&&p.x<102&&p.s<-.9||p.z>19&&p.z<=21&&p.c>.9))return true;
            for(const [lane,x,z,s,c] of ends){
                if(v.i!==lane||abs(v.x-x)>10||abs(v.z-z)>10)continue;
                const gap=(p.x-x)*s+(p.z-z)*c;
                if(gap> -6.3&&gap< -4.8&&p.s*s+p.c*c>.9&&near(h,{x,z},lane===2?8.4:12.7))return true;
            }
        }
        for(const a of cars){
            if(a===v||a.knocked||!near(a,p,10))continue;
            // Let the leading car pull away from a close follower, even
            // when its rear swings slightly as it leaves a curved queue.
            const ahead=a.lane===v.lane?(a.d-v.d+v.lane.total)%v.lane.total:0;
            if(ahead>0&&ahead-(hypot(v.x-p.x,v.z-p.z))<a.length+v.length+2.3)return true;
            if(overlap(a,p,ahead>v.lane.total*.5?.025:.46))return true;
        }
        for(const w of people)if(near(w,p,6)&&atPerson(p,w,.74))return true;
        for(const w of walkers)if(near(w,p,6)&&atPerson(p,w,w.r+.04))return true;
        for(const q of lights)if(signal(q,p,1,q.reserved))return true;
        return false;
    }
    // A stalled merge needs room to turn, including behind the front
    // bumper. A queue can ease back along its own lane; never move a bus
    // across a footpath, into the player or into the next vehicle.
    function giveRoom(v,dt,h,people){
        const d=(v.d+v.lane.total-2.6*dt)%v.lane.total;
        const q={length:v.length,width:v.width};
        v.lane.sample(q,d);
        if(overlap(h,q,.01)||walkers.some(w=>atPerson(q,w,w.r))||
            people.some(p=>atPerson(q,p,.54)))return false;
        for(const b of cars){
            if(v===b)continue;
            // Keep the same following distance in reverse as in progress().
            // On hairpins, screen distance alone can pack both sides of a bend.
            if(b.lane===v.lane){
                const behind=(d-b.d+v.lane.total)%v.lane.total;
                if(behind<v.length+b.length+2.65)return false;
            }
            if(overlap(b,q,.48))return false;
        }
        v.d=d;v.v=0;v.lane.sample(v,d);v.wait=.3;
        return true;
    }
    // Last resort for a stationary queue with no reversing room. Reuse
    // one ambient vehicle at a clear, distant point on its own circuit.
    // Called only while the player is driving, never during a bus ride.
    function releaseQueue(h,people){
        const stopped=cars.filter(v=>within(h,v,10)&&v.v<.2&&v.wait<=.4);
        stopped.sort((a,b)=>hypot(a.x-h.x,a.z-h.z)-hypot(b.x-h.x,b.z-h.z));
        for(const v of stopped){
            if(v.knocked)continue;
            const {lane}=v;
            const q={length:v.length,width:v.width};
            for(let i=0;i<64;i++){
                const d=(v.d+lane.total*(.5+i/64))%lane.total;
                lane.sample(q,d);
                if(within(h,q,v.i===2?14:v.i===0?48:86)||lights.some(a=>near(a,q,16)))continue;
                if(cars.some(b=>v!==b&&within(b,q,10))||posts.some(a=>atPerson(q,a,.45))||
                    walkers.some(a=>atPerson(q,a,a.r+.35))||people.some(a=>atPerson(q,a,.74)))continue;
                v.d=d;v.wait=0;v.last=null;lane.sample(v,d);
                return true;
            }
        }
        return false;
    }
    function progress(v,dt,people,h){
        if(h?.waiting&&within(h,v,8.5)&&v.v<1&&
            (h.x-v.x)*v.s+(h.z-v.z)*v.c>-.1&&giveRoom(v,dt,h,people))return;
        v.wait-=dt;
        if(v.wait>0)return;
        let goal=v.max;
        const {lane,d}=v;
        trial.lane=v.i;trial.width=v.width;trial.length=v.length;
        trial.segment=v.segment;
        // Sample the curved path, not the tangent: a bus can see a queue
        // around a bend. The first sample is always its actual swept step.
        let advance=min(goal,v.v+dt*4.6)*dt;
        for(let offset=advance;offset<1.65+v.v*v.v/14;offset+=1.04){
            lane.sample(trial,(d+offset)%lane.total);
            if(abs(v.s*trial.c-v.c*trial.s)>.22)goal=min(goal,4.1);
            if(occupied(v,trial,people,h)){
                goal=min(goal,sqrt(13*max(0,offset-.99)));
                if(offset===advance)goal=0;
                break;
            }
        }
        if(v.bus)for(const s of stopsAt){
            if(abs(s.z-v.z)>4||s.sign*v.s<.95)continue;
            const dist=s.sign*(s.x-v.x);
            if(dist>12||dist<0)continue;
            if(v.last===s)continue;
            if(dist<.24){v.wait=rnd(2.2,4.2);v.last=s;goal=0;}
            else goal=min(goal,sqrt(12*dist));
        }
        if(v.last&&abs(v.last.x-v.x)>15)v.last=null;
        v.v=min(goal,v.v+dt*4.6);
        if(v.v>0){
            v.d=(d+dt*v.v)%lane.total;
            lane.sample(v,v.d);
        }
    }
    // Nitro impacts temporarily lift an ambient vehicle above the road,
    // spin it, then return it to a distant point on its own lane. Buildings
    // never enter this path and remain protected by the road collider.
    function knockout(v,dx,dz,power=11.5){
        if(!v||v.knocked)return false;
        const n=Math.hypot(dx,dz)||1;
        v.knocked={t:0,vx:dx/n*power,vz:dz/n*power,vy:5.4,lift:0};
        v.v=0;v.wait=1.15;v.last=null;
        return true;
    }
    function animateKnockout(v,dt){
        const k=v.knocked;
        if(!k)return false;
        k.t+=dt;k.vy-=15.2*dt;k.lift=Math.max(0,k.lift+k.vy*dt);
        v.x+=k.vx*dt;v.z+=k.vz*dt;
        v.g.rotation.x+=dt*8.4;v.g.rotation.z+=dt*6.1;
        if(k.t>=1.08){
            const d=(v.d+v.lane.total*.37)%v.lane.total;
            v.lane.sample(v,d);v.knocked=null;v.lift=0;v.g.rotation.x=0;v.g.rotation.z=0;
        }
        return true;
    }
    function tick(dt,people,h){
        clock+=dt;pivotTime=max(0,pivotTime-dt);
        cross(dt,h,people);
        for(const q of lights){
            q.ew=state(clock+q.offset,false);
            q.ns=state(clock+q.offset,true);
            if(q.x===89&&crossingNow)q.ew=0;
            // Reserve the approach before a long vehicle swings across an
            // opposing lane. Traffic already past the line must clear it.
            q.reserved=h&&!h.parked&&near(h,q,pivotTime>0?16:q.x===89?20:25);
            q.occupied=q.reserved&&cars.some(v=>near(v,q,q.x===89?7.2:13.6));
        }
        for(const w of walkers){
            if(w!==scout)moveWalker(w,dt,people,h);
            const yaw=Math.atan2(w.dx*w.dir,w.dz*w.dir);
            const delta=Math.atan2(sin(yaw-w.facing),cos(yaw-w.facing));
            w.facing+=clamp(delta,-dt*6,dt*6);
        }
        for(const a of cars){
            if(!animateKnockout(a,dt))progress(a,dt,people,h);
        }
    }
    const beams=new window.THREE.InstancedMesh(new window.THREE.BoxGeometry(.34,.15,.055),new window.THREE.MeshBasicMaterial({color:0xffefac}),cars.length*2);
    beams.frustumCulled=false;beams.visible=false;root.add(beams);
    const beacon=new window.THREE.Matrix4();
    function paint(p,night=false){
        let count=0;
        crossing.visible=abs(p.x-83.7)<80&&abs(p.z-linkZ)<80;
        for(const a of cars){
            a.g.visible=within(a,p,83);
            if(!a.g.visible)continue;
            a.g.position.set(a.x,ground(a.x,a.z,a.i)+(a.knocked?.lift||0),a.z);
            if(!a.knocked){a.g.rotation.x=0;a.g.rotation.z=0;}
            a.g.rotation.y=Math.atan2(a.s,a.c);
            if(night)for(const side of [-1,1]){
                const d=a.length-.05,w=side*a.width*.63;
                beacon.makeRotationY(a.g.rotation.y).setPosition(a.x+d*a.s+w*a.c,a.g.position.y+.79,a.z+d*a.c-w*a.s);
                beams.setMatrixAt(count++,beacon);
            }
            a.brake.visible=a.v<a.max-.8;
        }
        beams.visible=count>0;
        if(count){beams.count=count;beams.instanceMatrix.needsUpdate=true;}
        // No character work on initial load. Spread first-time model
        // construction over frames and prioritise the nearest pedestrian.
        let next=null,closest=53;
        for(const w of walkers){
            const distance=hypot(w.x-p.x,w.z-p.z);
            if(!w.model&&distance<closest){next=w;closest=distance;}
        }
        if(next)next.model=guest(next.g,next.k);
        for(const w of walkers){
            w.g.visible=!!w.model&&within(w,p,53);
            if(!w.g.visible)continue;
            w.g.position.set(w.x,w.y,w.z);
            w.g.rotation.y=w.facing;
            w.model.update(w.step,clock*1.83+w.ax,hypot(w.x-p.x,w.z-p.z));
        }
        for(const s of posts)s.g.visible=within(p,s,78);
        for(const q of lights)for(const a of q.heads)aspect(a,a.vertical?q.ns:q.ew);
        for(const a of crossingLights)aspect(a,zebra.active?0:2);
    }
    root.visible=false;
    return {root,cars,walkers,lights,posts,stopsAt,blocked,focus,hazard,tick,paint,pivot,releaseQueue,knockout};
}
