const smooth = t => Math.max(0,Math.min(1,t)) ** 2 * (3 - 2 * Math.max(0,Math.min(1,t)));

export function createPopUp(THREE, parent, surface, chapters, heroes) {
    const mount = new THREE.Group();
    mount.position.set(1.9,surface+.014,0);
    parent.add(mount);
    const box = new THREE.BoxGeometry(1,1,1);
    const sphere = new THREE.SphereGeometry(1,16,12);
    const gem = new THREE.OctahedronGeometry(1);
    const ring = new THREE.TorusGeometry(1,.028,7,48);
    const materials = new Map();
    function material(color, glow = false) {
        const id = color + String(glow);
        if (!materials.has(id)) materials.set(id,new THREE.MeshStandardMaterial({
            color, roughness:glow?.35:.66, metalness:glow?.24:.17,
            emissive:glow?color:0x000000, emissiveIntensity:glow?.58:0
        }));
        return materials.get(id);
    }
    function mesh(parent, geometry, color, x,y,z, w,h,d) {
        const item = new THREE.Mesh(geometry,typeof color==="object"?color:material(color));
        item.position.set(x,y,z);
        item.scale.set(w,h,d);
        item.castShadow = item.receiveShadow = true;
        parent.add(item);
        return item;
    }
    function group(parent,x=0,y=0,z=0) {
        const value = new THREE.Group();
        value.position.set(x,y,z);
        parent.add(value);
        return value;
    }
    function figure(parent, data, index, x=0, scale=1) {
        const pivot = group(parent,x,.13,.40);
        pivot.scale.setScalar(scale);
        const solid = group(pivot);
        const silver = material("#c6d2df");
        const pale = material("#f0e7e0",true);
        const graphite = material("#303b56");
        const colored = material(data.color).clone();
        const trim = material(data.secondary).clone();
        const core = material(data.color,true).clone();
        const body = group(solid,0,1.08,0);
        mesh(body,sphere,colored,0,.39,0,.32,.49,.21);
        mesh(body,sphere,trim,0,.21,.148,.245,.36,.072);
        for(const side of [-1,1]){
            const chest = mesh(body,box,silver,side*.152,.50,.158,.23,.085,.094);
            chest.rotation.z = side*.45;
            mesh(body,box,graphite,side*.175,.31,-.16,.095,.38,.052);
        }
        mesh(body,gem,core,0,.43,.251,.12,.142,.056);
        mesh(body,sphere,silver,0,.79,0,.109,.133,.12);
        const head = group(body,0,.98,.005);
        mesh(head,sphere,silver,0,0,0,.208,.246,.192);
        mesh(head,box,graphite,0,-.045,.139,.245,.126,.081);
        for(const side of [-1,1]){
            const eye = mesh(head,sphere,pale,side*.082,-.016,.173,.071,.035,.037);
            eye.rotation.z = side*.14;
            mesh(head,sphere,trim,side*.18,-.024,.018,.062,.098,.07);
        }
        mesh(head,box,silver,0,-.122,.134,.183,.07,.082);
        if(index===1) {
            for(const side of [-1,1]){
                const fin=mesh(head,gem,silver,side*.132,.178,-.026,.061,.177,.102);
                fin.rotation.z=side*.38;
            }
        } else {
            mesh(head,gem,index===2?core:silver,0,.192,-.013,.071,.154,.123);
        }
        const marker = mesh(index===1?head:body,ring,material("#95e9ff",true),
            index===1?.135:0,index===1?.23:.43,index===1?.15:.32,.165,.165,.165);
        marker.castShadow = false;
        marker.userData.heroHotspot = true;
        const arms = [];
        const legs = [];
        for(const side of [-1,1]){
            const upper=group(body,side*.327,.595,0);
            const lower=group(upper,0,-.33,0);
            mesh(upper,sphere,silver,0,-.025,0,.147,.143,.143);
            mesh(upper,sphere,trim,0,-.176,0,.107,.21,.096);
            mesh(lower,sphere,colored,0,-.11,0,.095,.178,.093);
            mesh(lower,sphere,silver,0,-.249,.015,.09,.102,.093);
            if(index===2) mesh(lower,gem,core,0,-.102,.084,.071,.145,.044);
            arms.push({upper,lower,side});
            const leg=group(solid,side*.143,1.13,0);
            const lowerLeg=group(leg,0,-.52,0);
            mesh(leg,sphere,colored,0,-.226,0,.122,.329,.12);
            mesh(lowerLeg,sphere,trim,0,-.236,.012,.101,.319,.104);
            mesh(lowerLeg,sphere,silver,0,-.01,.04,.108,.115,.104);
            mesh(lowerLeg,sphere,graphite,0,-.515,.087,.11,.093,.182);
            legs.push({leg,lowerLeg,side});
        }
        return {
            pivot, solid, colored, trim, core,
            dispose(){ colored.dispose(); trim.dispose(); core.dispose(); },
            update(time,pose,phase,paused) {
                const beat=paused?0:Math.sin(time*2.4);
                const flying=pose===3;
                const combat=pose===2 || phase>=0;
                body.position.y=1.08+(pose===0?0:beat*.018);
                head.rotation.y=pose===0?0:beat*.066;
                solid.position.y=flying?.24 + beat*.047:0;
                solid.rotation.x=flying ? -.19:0;
                arms.forEach(({upper,lower,side})=>{
                    upper.rotation.set(flying?-2.2:combat?-.42:beat*.06,0,side*(combat?.79:.19));
                    lower.rotation.set(combat?-1.12:pose===4?-1.6:-.12,0,0);
                    if(pose===4) upper.rotation.z=side*1.54;
                    if(phase>=0){
                        const extend=smooth(phase*3);
                        upper.rotation.x=-1.25*extend;
                        upper.rotation.z=side*(.58-.44*extend);
                    }
                });
                legs.forEach(({leg,lowerLeg,side})=>{
                    leg.rotation.x=flying?side*.25:combat?side*.18:0;
                    leg.rotation.z=side*(combat?.27:.14);
                    lowerLeg.rotation.x=flying?.33:combat?-.15:0;
                });
                core.emissiveIntensity=phase>=0?1.9+beat*.3:.64;
                marker.scale.setScalar(.151+.014*Math.sin(time*3));
            }
        };
    }

    let current;
    function build(index) {
        if (current) {
            current.root.removeFromParent();
            current.figures.forEach(item=>item.dispose());
            current.fxMaterial.dispose();
        }
        const chapter=chapters[index];
        const hero=heroes[chapter.hero];
        const accent=hero?.color || "#80aaf3";
        const root=group(mount);
        const hinges=[];
        const ornaments=[];
        const headings=Object.values(heroes);
        const figures=hero?[figure(root,hero,Object.keys(heroes).indexOf(chapter.hero))]:
            chapter.theme==="compare"?headings.map((data,i)=>figure(root,data,i,(i-1)*.99,.60)):[];
        const tiles=material("#384968");
        mesh(root,box,tiles,0,.05,.40,2.95,.105,2.13);
        mesh(root,box,material(accent,true),0,.053,1.46,2.85,.033,.023);
        const disc=mesh(root,ring,material(accent,true),0,.116,.40,1.11,1.11,1.11);
        disc.rotation.x=-Math.PI/2;
        function hinged(x,z) {
            const pivot=group(root,x,.09,z);
            const brace=mesh(pivot,box,tiles,0,.18,-.11,.23,.51,.034);
            brace.rotation.x=-.55;
            hinges.push(pivot);
            return pivot;
        }
        if(chapter.theme==="ruins" || chapter.theme==="city") {
            const isCity = chapter.theme === "city";
            for(let i=0;i<9;i++){
                const x=-1.48 + i*.365;
                const height=.25 + ((i*13)%17)*(isCity?.087:.064);
                const prop=hinged(x,-1.34+Math.sin(i*1.99)*.26);
                mesh(prop,box,isCity?"#576c9f":i%2?"#8f759d":"#64638c",0,height*.5,0,.29,height,.32);
                const rows = isCity ? Math.ceil(height*7) : 1;
                for (let row=1;row<=rows;row++) {
                    mesh(prop,box,material(accent,true),0,height*(isCity?row/(rows+1):.67),.164,.17,.022,.022);
                }
                if(!isCity && (i===2 || i===7)) mesh(prop,box,tiles,0,height+.09,0,.35,.19,.35);
            }
            for(const side of [-1,1]){
                const prop=hinged(side*1.29,1.32);
                mesh(prop,gem,"#a591b5",0,.26,0,.24,.31,.25);
            }
        } else if(chapter.theme==="station" || chapter.theme==="orbit") {
            const prop=hinged(0,-1.40);
            mesh(prop,box,"#62748f",0,.25,0,3.03,.49,.25);
            mesh(prop,box,material(accent,true),0,.52,.12,2.87,.022,.047);
            for(let i=0;i<4;i++) mesh(prop,box,"#a2b7c6",(i-1.5)*.72,.72,-.07,.32,.93,.28);
            const planet=mesh(prop,sphere,"#50658c",.87,1.53,-.32,.68,.68,.68);
            const orbit=mesh(prop,ring,material("#accbff",true),.87,1.53,-.32,.97,.97,.97);
            orbit.rotation.set(.77,.30,.16);
            ornaments.push(planet);
            const rail=mesh(root,ring,material(accent,true),0,.17,.40,1.45,1.45,1.45);
            rail.rotation.x=-Math.PI/2;
        } else if(chapter.theme==="crystal" || chapter.theme==="nebula") {
            for(let i=0;i<11;i++){
                const side=i%2===0?-1:1;
                const pivot=hinged(side*(.8+(i%4)*.23),-1.53+((i*11)%17)*.16);
                const spike=mesh(pivot,gem,material(i%3===0?"#9576ed":accent,true),0,.43+(i%3)*.15,0,.16,.55+(i%3)*.17,.23);
                spike.rotation.z=side*(.09+(i%4)*.095);
            }
            const halo=mesh(hinged(0,-1.56),ring,material("#8deeff",true),0,1.18,0,.91,.91,.91);
            ornaments.push(halo);
        } else {
            for(let i=0;i<3;i++){
                const pedestal=hinged((i-1)*1.02,-1.33);
                mesh(pedestal,box,"#7796bb",0,.30,0,.62,.59,.37);
                const emblem=mesh(pedestal,gem,material(headings[i].color,true),0,.73,0,.29,.42,.14);
                ornaments.push(emblem);
            }
        }
        const drift=group(root);
        for(let i=0;i<18;i++){
            const orbit=i*2.39996;
            const object=mesh(drift,gem,material(i%3?accent:"#c9dcff",true),Math.cos(orbit)*1.48,.18+(i%7)*.29,-.24+Math.sin(orbit)*1.62,.032,.052,.031);
            object.castShadow=false;
        }
        const fxMaterial=new THREE.MeshBasicMaterial({color:accent,transparent:true,opacity:.9,depthWrite:false,blending:THREE.AdditiveBlending});
        const fx=group(root,0,1.68,.72);
        const charge=mesh(fx,sphere,fxMaterial,0,0,.21,.25,.25,.25);
        const beams=chapter.hero==="zero"
            ? [-.135,.135].map(x=>mesh(fx,box,fxMaterial,x,0,.9,.071,.071,1.8))
            : [mesh(fx,box,fxMaterial,0,0,.9,.16,.16,1.8)];
        const flare=mesh(fx,ring,fxMaterial,0,0,.9,.30,.30,.30);
        if(chapter.hero==="ginga") {
            const crossA=mesh(fx,box,fxMaterial,0,0,.71,.62,.04,.04);
            const crossB=mesh(fx,box,fxMaterial,0,0,.71,.04,.62,.04);
            crossA.rotation.z=crossB.rotation.z=Math.PI/4;
        }
        fx.traverse(item=>{if(item.isMesh) item.castShadow=false;});
        fx.visible=false;
        current={root,hinges,ornaments,drift,figures,fx,fxMaterial,charge,beams,flare,hero};
        return current;
    }
    function animate(time,reveal,state) {
        if(!current) return;
        const {root,hinges,ornaments,drift,figures,fx,fxMaterial,charge,beams,flare}=current;
        root.visible=reveal>.001;
        root.scale.y=.025+.975*smooth(reveal*3.5);
        hinges.forEach((item,i)=>{
            const amount=smooth((reveal-.034*(i%7))/.68);
            item.rotation.x=-(1-amount)*Math.PI/2;
        });
        const growth=smooth((reveal-.26)/.74);
        figures.forEach(({pivot,update},i)=>{
            pivot.visible=growth>.01;
            pivot.scale.setScalar(Math.max(.001,growth*(figures.length>1?.60:state.scale)));
            pivot.rotation.y=state.yaw+(state.paused?0:Math.sin(time*.52+i*.5)*.14);
            update(time,state.pose,state.special,state.paused);
        });
        ornaments.forEach((item,i)=>{item.rotation.y=time*.38+i;});
        drift.rotation.y=time*.16;
        fx.visible=figures.length===1&&state.special>=0&&reveal>.98;
        if(fx.visible){
            const phase=state.special;
            const energy=Math.min(1,phase/.42);
            charge.scale.setScalar(.09+.39*energy);
            const length=1.73*smooth((phase-.42)/.22);
            for(const beam of beams){
                beam.visible=phase>.42;
                beam.scale.z=length;
                beam.position.z=length*.5;
            }
            flare.position.z=length*.94;
            flare.visible=phase>.42;
            fx.rotation.y=state.yaw;
            fxMaterial.opacity=phase>.78 ? Math.max(0,(1-phase)/.22):.82;
        }
    }
    function form(index){
        if(!current?.hero?.forms) return;
        const [,first,second]=current.hero.forms[index];
        const [item]=current.figures;
        item.colored.color.set(first);
        item.trim.color.set(second);
        item.core.color.set(first);
        item.core.emissive.set(first);
    }
    return {build,animate,form,targets:()=>current?.figures.map(f=>f.pivot)||[]};
}
