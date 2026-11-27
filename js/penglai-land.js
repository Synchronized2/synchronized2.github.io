(function () {
    "use strict";
    window.PenglaiLand = function ({ THREE, world, feature, mesh, box, sphere, beam, mat, rand, lowPower, riverWidth, riverCenter }) {
        const grass = mat("#6d855a");
        const grassDark = mat("#455c48");
        const soil = mat("#73513d");
        const bank = mat("#43514b");
        const stone = ["#2e4849", "#42584f", "#536258", "#65716a"].map(mat);
        const path = mat("#9b9278");
        const frost = mat("#eaefe4");
        const trunk = mat("#57432e");
        const vines = mat("#486238");
        const pine = ["#244f45", "#386a4e", "#517e55"].map(mat);
        const cherry = mat("#c7958b");
        const greens = ["#416d4d","#69884a","#94a94e","#c3a54a","#e3b651"].map(mat);
        const petals = ["#f6d36d", "#f1e3c8", "#df9eab"].map(mat);
        const snow = [];
        const boughs = [];
        const cloudPatches = [];
        const lowPolyShape = new THREE.IcosahedronGeometry(1, 0);
        const dummy = new THREE.Object3D();

        function group(parent, x, y, z) {
            const item = new THREE.Group();
            parent.add(item);
            item.position.set(x, y, z);
            return item;
        }

        function rock(parent, material, x, y, z, sx, sy, sz) {
            const chunk = mesh(parent, lowPolyShape, material, x, y, z);
            chunk.scale.set(sx, sy, sz);
            chunk.rotation.y = rand() * 6.28;
            return chunk;
        }

        function bankMesh(side) {
            const vertices = [];
            const top = [];
            const indices = [];
            const sections = 30;
            for (let j = 0; j <= sections; j++) {
                const z = -8 + 16*j/sections;
                const edge = riverCenter(z) + riverWidth(z)*side;
                const shoulder = Math.sqrt(Math.max(0, 1 - (z / 8.17)**2));
                const width = shoulder * (6.33 + Math.sin(z*1.8)*.25 + .15 * Math.sin(z*4));
                const outer = edge + side*width;
                vertices.push(edge,.16,z, edge+side*.24,.35,z, outer,.34,z, outer*.89,-.64,z, outer*.77,-2.12,z, outer*.43,-4.2,z*.76, edge*.65,-3.2,z*.77);
                top.push(edge+side*.24,.354,z, outer,.346,z);
            }
            const g = new THREE.BufferGeometry();
            for (let lane=0; lane<6; lane++) {
                const start = indices.length;
                for (let j=0;j<sections;j++) {
                    const i=j*7+lane;
                    const face = [i,i+1,i+7,i+1,i+8,i+7];
                    indices.push(...(side===1 ? face.reverse() : face));
                }
                g.addGroup(start,indices.length-start,lane);
            }
            const shellMaterials = [bank,grass,soil,stone[1],stone[0],stone[0]];
            shellMaterials.forEach(m => { m.side=THREE.DoubleSide; });
            g.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
            g.setIndex(indices);
            g.computeVertexNormals();
            const islandBank = mesh(world,g,shellMaterials);
            feature(islandBank, "云上山岩", "泥脉夹在山石之间，松根沿裂隙入土。");
            const snowGeometry = new THREE.BufferGeometry();
            const snowIndices = [];
            for (let j=0;j<sections;j++){
                const i=j*2;
                snowIndices.push(i,i+1,i+2,i+1,i+3,i+2);
            }
            snowGeometry.setAttribute("position",new THREE.Float32BufferAttribute(top,3));
            snowGeometry.setIndex(snowIndices);
            snowGeometry.computeVertexNormals();
            frost.side=THREE.DoubleSide;
            snow.push(mesh(world,snowGeometry,frost));
        }
        bankMesh(-1);
        bankMesh(1);
        for (const side of [-1,1]) {
            for (let i=0; i<34; i++) {
                const z = -7.35 + 14.7*i/33;
                const x = riverCenter(z) + side*(riverWidth(z)+6.18*Math.sqrt(1-(z/8.17)**2));
                const chunk = rock(world,stone[i%4],x + (rand()-.5)*.55,-.65-rand()*.98,z,.65+rand()*.85,1.0+rand()*1.7,.53+rand()*.55);
                chunk.rotation.z=(rand()-.5)*.6;
                if (i%2===0) for(let n=0;n<3;n++){
                    const xx = x+side*.22 + (rand()-.5)*.6;
                    const yy = -.1-rand()*.43;
                    const zz = z+(rand()-.5)*.7;
                    const end = -1.5-rand()*2.5;
                    beam(world, n===0 ? trunk : vines,[xx,yy,zz],[xx+side*.26,end*.45,zz+.22],.025+rand()*.019);
                    beam(world,vines,[xx+side*.26,end*.45,zz+.22],[xx+side*.04,end,zz+.39],.017);
                    if (n!==0) rock(world,grassDark,xx+side*.25,end*.53,zz+.24,.16,.28,.14);
                }
                if(i%3===0) snow.push(rock(world,frost,x-side*.33,-.02,z,.58,.17,.54));
            }
            for (let i=0;i<16;i++){
                const z = -5.9+i*.73;
                const x = riverCenter(z)+side*(riverWidth(z)+.53+.13*Math.sin(z*1.1));
                const slab=box(world,path,x,.367,z,.51,.041,.47);
                slab.rotation.y=rand()*.66;
            }
        }
        for (let i=0;i<6;i++) {
            box(world,path,-2.2-i*.29,.37,3.6+i*.21,.30,.043,.45);
            box(world,path,2.28+i*.31,.37,3.45-i*.14,.35,.043,.49);
        }

        function oldTree(x,z,scale,flowering) {
            const tree=group(world,x,.34,z);
            tree.scale.setScalar(scale);
            const points=[[0,0,0],[-.24,.79,.1],[.04,1.48,.02],[.35,2.37,-.18],[.45,2.92,-.24]];
            points.slice(1).forEach((p,i)=>beam(tree,trunk,points[i],p,.19-i*.034));
            for(let root=0;root<5;root++){
                const a=root*1.26;
                beam(tree,trunk,[0,.23,0],[Math.cos(a)*.72,.008,Math.sin(a)*.69],.065);
            }
            for(let i=0;i<7;i++){
                const a=i*2.39;
                const end=[.27+Math.cos(a)*(1.4-i*.11),1.42+i*.22,Math.sin(a)*(1.27-i*.095)];
                beam(tree,trunk,points[i>3?3:2],end,.068-i*.004);
                const crown=group(tree,...end);
                boughs.push(crown);
                for(let j=0;j<4;j++){
                    const aa=j*1.57+a;
                    rock(crown,flowering?cherry:pine[j%3],Math.cos(aa)*.36,j*.049,Math.sin(aa)*.33,.66,.32+rand()*.13,.58);
                }
            }
            tree.userData.labelHeight=3.15*scale;
            feature(tree,flowering?"河岸樱树":"长生松",flowering?"风过溪桥，花落一船。":"松根抱着山石，风来时，先听见它摇动。");
        }
        oldTree(-5.65,1.26,1.14,false);
        oldTree(5.75,-4.1,.88,false);
        oldTree(3.4,5.05,.72,true);
        oldTree(-4.2,-5.19,.71,true);

        for(const side of [-1,1]){
            const grove=group(world,side*5.15,.36,side===1?-.1:-3.65);
            for(let i=0;i<9;i++){
                const x=(rand()-.5)*1.57;
                const z=(rand()-.5)*1.15;
                const height=1.14+rand()*1.54;
                beam(grove,pine[1],[x,0,z],[x+.16,height,z+.07],.027);
                for(let j=1;j<=3;j++){
                    const a=i*1.3+j*2.6;
                    const y=j*height/4;
                    const leaf=rock(grove,pine[j%3],x+Math.cos(a)*.18,y+.1,z+Math.sin(a)*.17,.30,.067,.145);
                    leaf.rotation.y=a;
                    leaf.rotation.z=.25;
                }
            }
            feature(grove,"河边竹林","竹叶先闻雨，之后才是瓦声。");
        }
        for (let type=0;type<3;type++){
            const flowers = new THREE.InstancedMesh(lowPolyShape,petals[type],lowPower?28:48);
            for(let i=0;i<flowers.count;i++){
                const z=-6.4+rand()*12.8;
                const side=rand()<.5?-1:1;
                const x=riverCenter(z)+side*(riverWidth(z)+.34+rand()*.67);
                dummy.position.set(x,.42+rand()*.14,z);
                dummy.scale.set(.038+rand()*.043,.055,.034+rand()*.04);
                dummy.rotation.set(.3,rand()*6.28,.4);
                dummy.updateMatrix();
                flowers.setMatrixAt(i,dummy.matrix);
            }
            world.add(flowers);
        }

        const cloudMaterial = new THREE.MeshStandardMaterial({color:0xa0bbad,emissive:0x2b4649,emissiveIntensity:.3,roughness:1,transparent:true,opacity:.32,depthWrite:false,flatShading:true});
        const cloudGeometry = new THREE.IcosahedronGeometry(1,1);
        for(let i=0;i<(lowPower?11:16);i++){
            const angle=i*2.399;
            const radius=9.3+rand()*5;
            const cloud=group(world,Math.cos(angle)*radius,-2-rand()*3.4,Math.sin(angle)*radius);
            if (i%4===0) cloud.position.y=5.9+rand()*3.2;
            for(let j=0;j<5;j++){
                const part=mesh(cloud,cloudGeometry,cloudMaterial,(j-2)*.74,j%2*.13,(rand()-.5)*1.0);
                part.scale.set(.9+rand(),.35+rand()*.3,.65+rand()*.6);
            }
            cloudPatches.push({cloud,x:cloud.position.x,z:cloud.position.z,angle});
        }
        const scattered = new THREE.InstancedMesh(lowPolyShape, greens[4], 58);
        for(let i=0;i<scattered.count;i++){
            const z=-6.2+rand()*12.4;
            const side=i%2 ? 1:-1;
            dummy.position.set(riverCenter(z)+side*(riverWidth(z)+.31+rand()*3.0),.392,z);
            dummy.scale.set(.074,.015,.036);
            dummy.rotation.set(0,rand()*6.28,0);
            dummy.updateMatrix();
            scattered.setMatrixAt(i,dummy.matrix);
        }
        world.add(scattered);
        const fallingMaterial = new THREE.MeshBasicMaterial({ color:0xf5aabe, side:THREE.DoubleSide });
        const falling=new THREE.InstancedMesh(new THREE.CircleGeometry(.063,5),fallingMaterial,lowPower?62:105);
        falling.frustumCulled=false;
        world.add(falling);
        const seeds=Array.from({length:falling.count},()=>[rand(),rand(),rand()]);
        let season="summer";

        function setSeason(name) {
            season=name;
            snow.forEach(item => { item.visible=name==="winter"; });
            scattered.visible=name==="autumn";
            falling.visible=name==="spring"||name==="autumn";
            grass.color.set(name==="autumn"?"#9b8b55":name==="spring"?"#789358":"#657f54");
            cherry.color.set(name==="spring"?"#efa7b5":name==="autumn"?"#d4aa55":name==="winter"?"#dbe4d9":"#739650");
            pine[2].color.set(name==="autumn"?"#929052":"#517e55");
            fallingMaterial.color.set(name==="spring"?"#f8b4c7":"#e7bb5b");
        }
        return {
            setSeason,
            setDay(day){
                cloudMaterial.color.set(day?"#e2e6cc":"#96b9b4");
                cloudMaterial.opacity=day?.48:.32;
            },
            update(time){
                boughs.forEach((item,i)=>{item.rotation.z=Math.sin(time*1.41+i*.9)*.075;});
                cloudPatches.forEach(({cloud,x,z,angle})=>{
                    cloud.position.x=x+Math.sin(time*.09+angle)*1.82;
                    cloud.position.z=z+Math.cos(time*.075+angle)*1.1;
                });
                if (!falling.visible) return;
                seeds.forEach(([a,b,c],i)=>{
                    const t=(c+time*(season==="spring"?.09:.14))%1;
                    const side=i%2?1:-1;
                    dummy.position.set(side*(2.52+a*3.72)+t*.95+Math.sin(t*6+i)*.28,3.7*(1-t)+.39,(b-.5)*12.5);
                    dummy.rotation.set(t*7,b*7+t*2,c*18+t*8);
                    dummy.scale.set(1.2,.69,1);
                    dummy.updateMatrix();
                    falling.setMatrixAt(i,dummy.matrix);
                });
                falling.instanceMatrix.needsUpdate=true;
            }
        };
    };
})();
