// Reuse a small ring of stamps. Nothing remains attached to a family rig.
const T=window.THREE,{sin,cos,hypot}=Math;
export function groundEffects(scene,canWalk,ground){
    const marker=new T.Object3D();
    function batch(geo,color,n,opacity){
        const mat=new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false});
        const mesh=new T.InstancedMesh(geo,mat,n);
        mesh.count=0;mesh.frustumCulled=false;scene.add(mesh);return mesh;
    }
    const disc=new T.CircleGeometry(1,16),prints=batch(disc,0x7ea6bb,56,.52);
    const pools=batch(disc,0xbce8f6,26,.66),rings=batch(new T.RingGeometry(.93,1,22),0xffffff,26,.85);
    const dust=batch(new T.IcosahedronGeometry(1,0),0xebc690,14,.28);
    const tracks=[],last=new WeakMap(),plumes=[];
    let mark=0,spray=0,old=-1;
    function stamp(set,x,y,z,w,d,angle=0,h=.001){
        marker.position.set(x,y,z);marker.rotation.set(-Math.PI/2,angle,0,"YXZ");
        marker.scale.set(w,d,h);marker.updateMatrix();set.setMatrixAt(set.count++,marker.matrix);
    }
    return (time,season,p,people,car)=>{
        if(old!==season||!p){tracks.length=plumes.length=0;old=season;}
        for(const m of [pools,rings,dust,prints])m.count=0;
        if(!p)return;
        if(season===1){
            for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
                const u=Math.floor(p.x/4)+i,v=Math.floor(p.z/4)+j;
                const k=u*52.7+v*7.3,x=u*4+1.8+sin(k),z=v*4+2+cos(k);
                if(!canWalk(x,z)||Math.abs(ground(x,z))>.15)continue;
                const y=ground(x,z)+.039;
                stamp(pools,x,y,z,.68+.31*sin(k),.43+.13*cos(k),k);
                const r=.03+.235*((time*1.57+10+sin(k))%1);
                stamp(rings,x,y+.005,z,r,r);
            }
        }else if(season===3&&people){
            for(const actor of people){
                const pos=actor.position,a=actor.rotation.y,prev=last.get(actor);
                if(prev&&hypot(prev.x-pos.x,prev.z-pos.z)<.354)continue;
                const side=prev?-prev.side:.108;
                last.set(actor,{x:pos.x,z:pos.z,side});
                if(pos.y>.18)continue;
                tracks[mark++%56]={x:pos.x+cos(a)*side,z:pos.z-sin(a)*side,a,time};
            }
            for(const q of tracks)if(time-q.time<8&&hypot(q.x-p.x,q.z-p.z)<22)
                stamp(prints,q.x,ground(q.x,q.z)+.041,q.z,.066,.123,q.a);
        }else if(car){
            const a=car.rotation.y,prev=last.get(car);
            if(!prev||hypot(prev.x-p.x,prev.z-p.z)>.46){
                last.set(car,{x:p.x,z:p.z});
                for(const s of [-.9,.9])plumes[spray++%14]={x:p.x+s*cos(a)-1.61*sin(a),z:p.z-s*sin(a)-1.61*cos(a),time};
            }
            for(const q of plumes){
                const t=time-q.time;
                if(t<.66){
                    const r=.21*sin(t*4.74);
                    stamp(dust,q.x,.18+t*.64,q.z,r,r,0,r);
                }
            }
        }
        for(const m of [pools,rings,dust,prints])if(m.count)m.instanceMatrix.needsUpdate=true;
    };
}
