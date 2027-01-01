// Only walking and camera checks need the runtime tree registry.
import {aisle,crossing,townGround} from "./zootopia-drive.js?v=1";
export {coast,mainland,forestRoad,east,linkZ,home,towerBay,highway,crossing,aisle,navigate} from "./zootopia-drive.js?v=1";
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
const treesInTown=[
    [-19,-12],[-14,-14],[2,-13],[18,-8],[26,-2],[-10.8,10.9],[-19.5,11.3],[-22,15],
    [33,5],[28,29],[14,27],[36,11],[-10.55,-3.7],[3.25,-3.5],[5.2,-7],[-19,-1],[20,1],[7.3,24.4],
    [-1.9,11.7],[1.9,4.4],[-3.3,-1.4],[-7.6,-1.4],[-11.2,4.1],[-14.1,6.1],[5.2,4.2],[9.3,4.8],
    [6.18,14.18],[1.8,15.85],[-7.42,16.97],[2.68,12.73],[4.25,12.76],[5.83,12.54]
];
for(const [x,z] of treesInTown)trunk(x,z,.59);
export function townClear(x,z,r) {
    if(aisle(x,z))r=Math.min(2.1,r);
    return townGround(x,z,r)&&(crossing(x,z,r)||treeClear(x,z,r));
}
