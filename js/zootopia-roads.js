// One horizontal coordinate system for the original town and both islands.
export const east=350, linkZ=-19.5;
export const home={x:-28.6,z:2.5,yaw:Math.PI}, towerBay={x:-6,z:25.5,yaw:-Math.PI/2};
export const highway=(x,z)=>x>=-32&&x<=232&&Math.abs(z-linkZ)<4.85 ||
    x>=-32.5&&x<=-24.8&&z>=linkZ&&z<=28 ||
    z>=21.5&&z<=27.5&&x>=-29&&x<=.4;
export const crossing=(x,z,pad=0)=>x>89&&x<161&&Math.abs(z-linkZ)<4.47-pad;
// The strip between the tower and the parked plane is a straight aisle.
export const aisle=(x,z)=>x>=-16&&x<=-5.9&&Math.abs(z-25.5)<.16;
const trees=new Map();
const cell=(i,j)=>i*100+j;
export function trunk(x,z,r){
    for(let i=Math.floor((x-r-4)/9);i<=Math.floor((x+r+4)/9);i++)
        for(let j=Math.floor((z-r-4)/9);j<=Math.floor((z+r+4)/9);j++){
            const key=cell(i,j);
            if(!trees.has(key))trees.set(key,[]);
            trees.get(key).push({x,z,r});
        }
}
export function treeClear(x,z,r){
    const items=trees.get(cell(Math.floor(x/9),Math.floor(z/9)));
    if(items)for(const o of items)if((x-o.x)**2+(z-o.z)**2<(r+o.r)**2)return false;
    return true;
}
const boxes=[
    [-25.1,13,5.91,10.1],[-10,.15,-13.7,-3.3],[-9.5,9.5,28.45,38.3],
    [-12.55,-10,18.25,23.21],[-17.1,-10.1,12.6,18.15],[-13.45,-9.2,19.68,21.8],[4.6,19.4,-3.6,2.8],
    [-72.5,-29.55,-53.4,-22.65],[-16,28,49.4,78.5],[1.35,9.4,23.55,25.1],
    [6.1,12,10,19.5],[-1.85,1.85,26.49,28.65],
    [-14.5,-10.1,-11.2,-6.6],[-22.2,-17.8,-7,-2.7],[0,4,-10,-5.8],[18.7,23.3,-11,-6.9]
];
const fixed=[
    [-16,2.25,4.15],[-5.88,13.54,3.45],[0,-52,13],[53,-43,13],[65,17,16],[-62,41,14],[6,64,18],
    [-19,-12],[-14,-14],[2,-13],[18,-8],[26,-2],[-10.8,10.9],[-19.5,11.3],[-22,15],
    [33,5],[28,29],[14,27],[36,11],[-10.55,-3.7],[3.25,-3.5],[5.2,-7],[-19,-1],[20,1],[7.3,24.4],
    [-1.9,11.7],[1.9,4.4],[-3.3,-1.4],[-7.6,-1.4],[-11.2,4.1],[-14.1,6.1],[5.2,4.2],[9.3,4.8],
    [6.18,14.18],[1.8,15.85],[-7.42,16.97],[2.68,12.73],[4.25,12.76],[5.83,12.54]
];
for(const [x,z,r=.59] of fixed){
    if(r<1)trunk(x,z,r);
}
export function townClear(x,z,r) {
    if(aisle(x,z))r=Math.min(2.1,r);
    if(crossing(x,z,r))return true;
    if((x/(103-r))**2+(z/(91-r))**2>=1 || !treeClear(x,z,r))return false;
    if(((x-22)/(14.6+r))**2+((z-16)/(13+r))**2<1)return false;
    for(const [l,h,a,b] of boxes){
        const dx=Math.max(0,x-h,l-x), dz=Math.max(0,z-b,a-z);
        if(dx*dx+dz*dz<r*r)return false;
    }
    for(const [u,v,s] of fixed)if(s>=1&&(x-u)**2+(z-v)**2<(s+r)**2)return false;
    return true;
}

// A* is only run on a destination tap. All edges, including the short
// connectors to the grid and smoothed bends, use the manual driver's hull.
export function navigate(start,end,valid) {
    const length=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
    const step=1.5;
    const cache=new Map(),heap=[];
    const cost=(x,z)=>{
        if(highway(x,z))return 1+Math.min(Math.abs(z-linkZ),Math.abs(x+28.65),Math.abs(z-25.4))*.1;
        const ring=Math.abs(Math.hypot((x-east)/122,z/83)-1);
        return ring<.05?1+ring*9:2.65;
    };
    function open(n) {
        let i=heap.length;
        while(i>0){
            const j=(i-1)>>1;
            if(heap[j].f<=n.f)break;
            heap[i]=heap[j];i=j;
        }
        heap[i]=n;
    }
    function pop(){
        const top=heap[0],n=heap.pop();
        if(heap.length) {
            let i=0;
            while(i*2+1<heap.length){
                let j=i*2+1;
                if(j+1<heap.length&&heap[j+1].f<heap[j].f)j++;
                if(n.f<=heap[j].f)break;
                heap[i]=heap[j];i=j;
            }
            heap[i]=n;
        }
        return top;
    }
    function line(a,b){
        const n=Math.ceil(length(a,b)/.32);
        for(let i=1;i<n;i++)if(!valid(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;
        return true;
    }
    if(!valid(end.x,end.z))return null;
    open({...start,g:0,f:0});
    let count=0;
    while(heap.length && count++<18000){
        const p=pop();
        if(p.key!==undefined && cache.get(p.key)!==p.g)continue;
        if(length(p,end)<3.55&&line(p,end)){
            const path=[end];
            for(let q=p;q;q=q.prev)path.push(q);
            const result=[];
            for(let i=path.length-1;i>0;){
                let j=Math.max(0,i-6);
                while(j<i-1 && !line(path[i],path[j]))j++;
                result.push(path[j]);i=j;
            }
            return result;
        }
        const u=Math.round(p.x/step),v=Math.round(p.z/step);
        for(let i=u-1;i<=u+1;i++)for(let j=v-1;j<=v+1;j++){
            const x=i*step,z=j*step,key=i*1000+j,old=cache.get(key);
            if(old===-1||old<=p.g)continue;
            const g=p.g+Math.hypot(x-p.x,z-p.z)*cost(x,z);
            if(g>=old)continue;
            if(old===undefined&&!valid(x,z)){cache.set(key,-1);continue;}
            const next={x,z,key,g,f:g+1.32*Math.hypot(x-end.x,z-end.z),prev:p};
            if(!line(p,next))continue;
            cache.set(key,g);open(next);
        }
    }
    return null;
}
