// Distances from the sole pivot to the sitting surface in the final GLB Sit
// pose, in town units. These offsets move the pelvis, never resize a rider.
const hips = {
    boy: [.200, .198], father: [.404, .245],
    mother: [.358, .298], sister: [.115, .166]
};

export function seatBody(root, id, parent, x=0, y=0, z=0, yaw=0) {
    const [drop, front] = hips[id] ?? [0,0];
    parent.add(root);
    root.rotation.set(0,yaw,0);
    root.position.set(x+Math.sin(yaw)*front,y-drop,z+Math.cos(yaw)*front);
}

export function sit(actor,id,parent,x,y,z,yaw) {
    seatBody(actor.root,id,parent,x,y,z,yaw);
}

// Resize the empty shell at build time. A seat's origin follows its bench,
// but its coordinate system stays in metres, including through rotations.
export function sizeCabin(shell, seats, factor) {
    shell.scale.setScalar(factor);
    for(const seat of seats) seat.scale.setScalar(1/factor);
}

// Children's folding footboards are reused across rides. They follow the
// socket, not the animated skeleton, and fold away on any reparenting.
const steps=new WeakMap();
export function footboard(root,id,seat) {
    if (id!=="boy" && id!=="sister") return;
    let step=steps.get(root);
    if(!step) {
        const T=window.THREE;
        step=new T.Mesh(new T.BoxGeometry(.454,.044,.234),
            new T.MeshStandardMaterial({color:0x385265,roughness:.75}));
        const bracket=new T.Mesh(new T.BoxGeometry(.32,1,.056),step.material);
        bracket.scale.y=id==="boy"?.218:.13;
        bracket.position.set(0,bracket.scale.y/2,-.133);
        step.add(bracket);
        root.addEventListener("removed",()=>step.removeFromParent());
        steps.set(root,step);
    }
    step.position.set(0,id==="boy"?-.224:-.136,id==="boy"?.218:.184);
    seat.add(step);
}
