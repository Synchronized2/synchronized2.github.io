// Dimensions in each CharacterKit skeleton's bind space. Bake the trim into
// two rigid pieces per child, so the hood follows head turns independently.
const T=window.THREE;
function piece(parent,build){
    const positions=[],colors=[],normals=[],indices=[];
    function add(shape,color,x,y,z,w,h,d,tilt=0){
        const offset=positions.length/3,c=new T.Color(color);
        shape.scale(w,h,d).rotateZ(tilt).translate(x,y,z);
        const {position,normal}=shape.attributes;
        positions.push(...position.array);normals.push(...normal.array);
        for(let i=0;i<position.count;i++)colors.push(c.r,c.g,c.b);
        for(const k of shape.index.array)indices.push(offset+k);
        shape.dispose();
    }
    const ball=(...args)=>add(new T.SphereGeometry(1,14,9),...args);
    build(add,ball);
    const g=new T.BufferGeometry();
    for(const [key,data] of Object.entries({position:positions,color:colors,normal:normals}))
        g.setAttribute(key,new T.Float32BufferAttribute(data,3));
    g.setIndex(indices);
    const mesh=new T.Mesh(g,new T.MeshStandardMaterial({roughness:.42,vertexColors:true,side:T.DoubleSide}));
    parent.add(mesh);
    return mesh;
}
function make(root,girl){
    const head=root.getObjectByName("Head"),spine=root.getObjectByName("Spine");
    if(!head||!spine)return [];
    const coat=girl?0xff638c:0xffc113,trim=girl?0xffc2cc:0xff8215,cream=0xfff4d7,ink=0x382636;
    const y=girl?.25:.216,r=girl?.342:.284,h=girl?.322:.296,z=girl?-.036:-.016;
    const hood=piece(head,(add,ball)=>{
        const shell=new T.SphereGeometry(1,32,19,0,Math.PI*2,.79,Math.PI-.79);
        shell.rotateX(Math.PI/2);
        // Extra crown space over the curls, while retaining the face opening.
        const points=shell.attributes.position;
        for(let i=0;i<points.count;i++){
            const lift=Math.max(0,points.getY(i))*.12*Math.min(1,Math.max(0,(.702-points.getZ(i))*5));
            points.setY(i,points.getY(i)+lift);
        }
        shell.computeVertexNormals();
        add(shell,coat,.01,y,z,r,h,r);
        add(new T.TorusGeometry(.712,.037,7,32),cream,.01,y,z+.702*r,r,h,r);
        ball(girl?trim:0xff7c13,.016,y+.68*h,z+.68*r,.159,.031,.104);
        for(const s of [-1,1]){
            const x=.01+s*.115;
            if(girl){
                ball(coat,x,y+h+.022,.006,.062,.137,.047,-s*.23);
                ball(cream,x,y+h+.032,.044,.034,.098,.016,-s*.23);
            }
            ball(ink,x,y+.78*h,z+r*.44,.022,.029,.021);
            ball(cream,x-.004,y+.78*h+.009,z+r*.44+.018,.007,.007,.005);
            ball(0xff977e,.01+s*.165,y+.62*h,z+r*.492,.025,.013,.016);
        }
        if(!girl)for(let i=-1;i<=1;i++)ball(trim,.01+i*.037,y+h+.029,.01,.018,.047,.024,-i*.47);
    });
    hood.name=girl?"草莓兔雨帽":"小黄鸭雨帽";
    const jacket=piece(spine,(add,ball)=>{
        const band=(a,b,top,bottom,c)=>add(new T.CylinderGeometry(top,bottom,b-a,24),c,.015,(a+b)/2,0,1,1,.78);
        band(-.052,.239,.165,.206,coat);
        band(.239,.342,.086,.165,coat);
        band(-.052,-.029,.204,.209,trim);
        band(-.019,-.007,.202,.204,cream);
        band(.286,.337,.113,.157,trim);
        for(const s of [-1,1]){
            ball(trim,.015+s*.114,.059,.117,.048,.039,.018);
            ball(cream,.015+s*.114,.085,.119,.049,.009,.016);
        }
        for(let i=0;i<3;i++)ball(cream,.015,.062+i*.077,.154-i*.009,.014,.014,.012);
        ball(cream,.015,.138,-.135,.084,.072,.015);
        for(const s of [-1,1]){
            if(girl)ball(cream,.015+s*.037,.202,-.131,.019,.046,.013,-s*.25);
            ball(ink,.015+s*.032,.148,-.151,.009,.012,.007);
        }
        ball(trim,.015,.12,-.152,.027,.012,.008);
    });
    jacket.name=girl?"草莓兔雨衣":"小黄鸭雨衣";
    // Keep the animated sleeves and cuffs on the original skin.
    const sleeves=[];
    root.traverse(mesh=>{
        if(!mesh.isSkinnedMesh||!mesh.parent.name.startsWith("Arm-1 - ")||mesh.parent.name.endsWith("Apricot"))return;
        const {position,color}=mesh.geometry.attributes;
        if(!color)return;
        const rain=color.clone(),base=new T.Color(coat),edge=new T.Color(trim);
        for(let i=0;i<position.count;i++){
            const py=position.getY(i);
            if(py<(girl?.54:.696))continue;
            const c=Math.abs(position.getX(i))>(girl?.232:.298)?edge:base;
            rain.setXYZ(i,c.r,c.g,c.b);
        }
        sleeves.push({geometry:mesh.geometry,color,rain});
    });
    return [hood,jacket,{set visible(on){
        for(const {geometry,color,rain} of sleeves)geometry.setAttribute("color",on?rain:color);
    }}];
}
function winterMake(root,girl){
    const head=root.getObjectByName("Head");
    const left=root.getObjectByName("Hand.L"),right=root.getObjectByName("Hand.R");
    if(!head||!left||!right)return [];
    const color=girl?0xff76a9:0x4e8ed1,trim=girl?0xffe8f4:0xffd8a8;
    // Use compact ear pads instead of a torus. The CharacterKit head bone is
    // already rotated into face space, so a large ring would surround the body.
    const earmuff=piece(head,(add,ball)=>{
        ball(color,-.14,.015,.11,.062,.082,.045);
        ball(color,.14,.015,.11,.062,.082,.045);
        add(new T.CylinderGeometry(.018,.018,.25,8),color,0,.055,.05,1,1,1,.0);
        ball(trim,-.14,.015,.112,.026,.032,.018);
        ball(trim,.14,.015,.112,.026,.032,.018);
    });
    earmuff.name=girl?"粉色暖耳套":"蓝色暖耳套";
    const gloves=[];
    for(const [hand,side] of [[left,-1],[right,1]]){
        const glove=piece(hand,(add,ball)=>{
            ball(color,0,0,.015,.062,.071,.052);
            ball(trim,side*.032,.004,.042,.026,.018,.02);
        });
        glove.name=girl?"粉色暖手套":"蓝色暖手套";
        gloves.push(glove);
    }
    return [earmuff,...gloves];
}
export function rainwear(){
    const suits=new Map();
    return (wet,boy,residents,winter=false)=>{
        const children=[{root:boy,girl:false},{root:residents.find(r=>r.id==="sister")?.actor.root,girl:true}];
        for(const child of children){
            if(!child.root)continue;
            let entry=suits.get(child.root);
            if(!entry){
                entry={rain:make(child.root,child.girl),winter:winterMake(child.root,child.girl),wet:null,cold:null};
                suits.set(child.root,entry);
            }
            if(entry.wet!==wet){for(const part of entry.rain)part.visible=wet;entry.wet=wet;}
            if(entry.cold!==winter){for(const part of entry.winter)part.visible=winter;entry.cold=winter;}
        }
    };
}
