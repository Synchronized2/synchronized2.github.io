// An attraction has two independent coordinates: its visible footprint and
// a surveyed, walkable station. Enlarging the first never moves the second.
const {hypot,abs,max,min,sin,cos}=Math;
const distance=(p,q)=>hypot(p.x-q.x,p.z-q.z);
export function townSites(places,airfield){
    const sites=[];
    const add=(id,x,z,r,reach,w=0,d=0)=>sites.push({id,x,z,r,w,d,reach,gate:places[id]});
    for(const [id,p] of Object.entries(places)){
        if(!p.ride)continue;
        if(id==="coaster"||id==="jungle")add(id,p.cx,p.cz,0,4,id==="coaster"?21.2:22,17.16);
        else add(id,p.cx,p.cz,p.radius*.78,4);
    }
    add("castle",-5,-8,0,3,5,4.7);
    add("treehouse",-16,2.25,3.9,3);
    add("wheel",12,-.62,0,4,7.2,2.14);
    add("carousel",-5.88,13.54,2.98,3);
    add("tower",0,33.4,0,3,9.2,4.6);
    add("dock",9.5,15.45,0,2.6,3.16,2.9);
    add("airfield",airfield.parkX,airfield.runwayZ,0,3,2.18,2.55);
    return sites;
}
// Local offsets account for larger props extending behind their marker.
const shapes={
    chop:[.62],fish:[4.86,-4.4],cook:[1.04],tent:[2.92],cabin:[2.92],plant:[.75],
    feed:[3.95,-5.6],dig:[1.45],hatch:[1.45],raft:[1.8],
    city:[2.67,-1],moon:[2.67,-1],safari:[6,-3.6],ice:[4.4,-1],
    kart:[2.42,-.64],bump:[2.42,-.64],sub:[1.88],splash:[5,-6],hunt:[1.3]
};
export function trailSites(trails,pads,spots){
    return Object.entries(trails).map(([id,[area,,u,v]])=>{
        const [r,dz=0]=shapes[id]||[2];
        return {id,...pads[area].pos(u,v+dz),r,w:0,d:0,reach:3,gate:spots[id]};
    });
}
export function edge(p,s){
    return max(0,hypot(max(0,abs(s.x-p.x)-s.w),max(0,abs(s.z-p.z)-s.d))-s.r);
}
export function selection(sites){
    let selected=null,pinned=null,options=[];
    return {
        update(p,yaw){
            options=[];
            const dx=-sin(yaw),dz=-cos(yaw);
            for(const s of sites){
                const gap=edge(p,s),gate=distance(p,s.gate);
                const limit=s.reach+(selected===s.id ? .72 : 0);
                if(gap>limit&&gate>limit)continue;
                const facing=((s.x-p.x)*dx+(s.z-p.z)*dz)/max(.1,distance(p,s));
                const score=(gate<.55?gate-10:min(gap,gate)-.76*facing)-Number(selected===s.id)*.28;
                options.push({id:s.id,score});
            }
            options.sort((a,b)=>a.score-b.score);
            if(!options.some(o=>o.id===pinned))pinned=null;
            return selected=pinned||options[0]?.id||null;
        },
        cycle(){
            const i=options.findIndex(o=>o.id===selected);
            if(options.length)pinned=selected=options[(i+1)%options.length].id;
        },
        reset(){pinned=selected=null;options=[];},
        get multiple(){return options.length>1;},
        get current(){return sites.find(s=>s.id===selected);}
    };
}

// Raycast only on a short tap, never per frame. Use the actual first surface
// rather than projecting a touch through the wheel or a hill onto the lawn.
export function pickSurface(scene,camera,ndc,sites){
    const T=window.THREE,ray=new T.Raycaster();
    ray.far=90;
    ray.setFromCamera(ndc,camera);
    const hits=[],sphere=new T.Sphere(),matrix=new T.Matrix4(),proxy=new T.Mesh();
    // Geometry bounds on a batched mesh cover the entire set. For a tap,
    // reject distant batches, then test individual transforms with the
    // primitive bounds. Do not alter the bounds used by the renderer.
    const proxies=new Map();
    scene.traverseVisible(o=>{
        if(!o.isMesh||o.isSkinnedMesh||o.material?.depthWrite===false)return;
        if(!o.isInstancedMesh){o.raycast(ray,hits);return;}
        const geo=o.geometry;
        if(geo.boundingSphere&&!ray.ray.intersectsSphere(sphere.copy(geo.boundingSphere).applyMatrix4(o.matrixWorld)))return;
        if(!proxies.has(geo.attributes.position)){
            const shape=new T.BufferGeometry();
            shape.attributes=geo.attributes;shape.index=geo.index;shape.groups=geo.groups;
            shape.computeBoundingSphere();
            proxies.set(geo.attributes.position,shape);
        }
        proxy.geometry=proxies.get(geo.attributes.position);
        proxy.material=o.material;
        for(let i=0;i<o.count;i++){
            o.getMatrixAt(i,matrix);
            proxy.matrixWorld.multiplyMatrices(o.matrixWorld,matrix);
            sphere.copy(proxy.geometry.boundingSphere).applyMatrix4(proxy.matrixWorld);
            if(ray.ray.intersectsSphere(sphere))proxy.raycast(ray,hits);
        }
    });
    let best;
    for(const h of hits)if(!best||h.distance<best.distance)best=h;
    if(!best)return null;
    const p=best.point;
    let site=null,score=Infinity;
    if(p.y>.22)for(const s of sites){
        const gap=edge(p,s);
        if(gap>1)continue;
        const weight=gap+distance(p,s)/max(1,s.r+s.w)*.12;
        if(weight<score){site=s;score=weight;}
    }
    return site?{id:site.id}:p.y<.72?{x:p.x,z:p.z}:null;
}
export function halo(parent){
    const T=window.THREE;
    const mesh=new T.Mesh(new T.RingGeometry(.94,1,56).rotateX(-Math.PI/2),
        new T.MeshBasicMaterial({color:0xffcd42,transparent:true,opacity:.84,depthWrite:false,side:T.DoubleSide}));
    mesh.visible=false;parent.add(mesh);
    return (site,goal)=>{
        const p=goal||site;
        mesh.visible=!!p;
        if(!p)return;
        mesh.position.set(p.x,.11,p.z);
        mesh.scale.set(goal ? .5 : site.w+site.r+.22,1,goal ? .5 : site.d+site.r+.22);
    };
}

function line(a,b,pass){
    const count=Math.ceil(distance(a,b)/.12);
    for(let i=1;i<=count;i++){
        const t=i/count;
        const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
        if(!pass(x,z))return false;
        if(i<count&&(!pass(x-.045,z)||!pass(x+.045,z)||!pass(x,z-.045)||!pass(x,z+.045)))return false;
    }
    return true;
}
// Time-sliced pedestrian A*. The road solver uses a coarser vehicle grid
// which cannot fit the piers, entrance rails or the narrow castle bridge.
export function* search(from,goal,pass){
    const start={x:from.x,z:from.z,g:0,f:0},heap=[start],costs=new Map();
    if(!pass(goal.x,goal.z))return null;
    if(line(start,goal,pass))return [goal];
    const step=.52;
    function push(n){
        let i=heap.length;
        while(i){
            const j=(i-1)>>1;
            if(heap[j].f<=n.f)break;
            heap[i]=heap[j];i=j;
        }
        heap[i]=n;
    }
    function pop(){
        const first=heap[0],tail=heap.pop();
        if(heap.length){
            let i=0;
            while(i*2+1<heap.length){
                let j=i*2+1;
                if(j+1<heap.length&&heap[j+1].f<heap[j].f)j++;
                if(heap[j].f>=tail.f)break;
                heap[i]=heap[j];i=j;
            }
            heap[i]=tail;
        }
        return first;
    }
    let deadline=performance.now()+3;
    for(let n=0;heap.length&&n<18000;n++){
        if(n%32===31&&performance.now()>deadline){yield;deadline=performance.now()+3;}
        const p=pop();
        if(p.key!==undefined&&costs.get(p.key)!==p.g)continue;
        if(distance(p,goal)<1.6&&line(p,goal,pass)){
            const path=[goal];
            for(let a=p;a;a=a.prev)path.push(a);
            const result=[];
            for(let i=path.length-1;i>0;){
                let j=max(0,i-12);
                while(j<i-1&&!line(path[i],path[j],pass))j++;
                result.push(path[j]);i=j;
            }
            return result;
        }
        const u=Math.round(p.x/step),v=Math.round(p.z/step);
        for(let i=u-1;i<=u+1;i++)for(let j=v-1;j<=v+1;j++){
            const key=i*4096+j,x=i*step,z=j*step,g=p.g+hypot(x-p.x,z-p.z);
            if(costs.get(key)<=g)continue;
            if(!pass(x,z)){costs.set(key,-1);continue;}
            const a={x,z,g,key,prev:p,f:g+1.16*hypot(goal.x-x,goal.z-z)};
            if(!line(p,a,pass))continue;
            costs.set(key,g);push(a);
        }
    }
    return null;
}
export function guide(pass,live,notice){
    let goal=null,route=null,plan=null,seconds=0,retries=0;
    function stop(){goal=route=plan=null;}
    function start(p,q,id){
        stop();seconds=retries=0;
        if(!pass(q.x,q.z)){notice("这里走不到，换一块空地试试。");return;}
        goal={x:q.x,z:q.z,id};
        plan=search(p,goal,pass);
    }
    function advance(p,dt,party=[]){
        if(!goal)return;
        if(plan){
            const result=plan.next();
            if(!result.done)return;
            route=result.value;plan=null;
            if(!route){stop();notice("路被挡住了，可以从地图直达。");return;}
        }
        // Reserve space ahead before committing a step. Let the family
        // close the gap in bends and wait for someone to step aside.
        const far=party.reduce((d,r)=>max(d,distance(p,r.actor.root.position)),0);
        let budget=dt*(far>4.2?2.45:4.8),yaw;
        while(budget>0&&route.length){
            const b=route[0],d=distance(p,b),step=min(budget,.12,d);
            if(d<.0001){route.shift();continue;}
            const x=p.x+(b.x-p.x)*step/d,z=p.z+(b.z-p.z)*step/d;
            const occupied=party.some(r=>{
                const v=r.actor.root.position;
                const after=hypot(v.x-x,v.z-z);
                return after<.66&&after<distance(p,v);
            });
            if(occupied&&seconds<.64){
                seconds+=dt;
                return {yaw:Math.atan2(b.x-p.x,b.z-p.z)};
            }
            if(!live(x,z)){
                seconds+=dt;
                if(seconds>1.1){
                    if(++retries>3){stop();notice("前面有点挤，稍后再试。");return;}
                    plan=search(p,goal,live);seconds=0;
                }
                return {yaw};
            }
            seconds=0;yaw=Math.atan2(b.x-p.x,b.z-p.z);
            p.x=x;p.z=z;budget-=step;
            if(step===d)route.shift();
        }
        if(route.length)return {yaw};
        const arrived=goal;
        stop();return {yaw,arrived};
    }
    return {start,advance,stop,get goal(){return goal;}};
}
