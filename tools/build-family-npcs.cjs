// Build the three family NPCs with the same local, dependency-free GLB
// generator used by the player. No reference image is sent anywhere.
const { spawnSync } = require("node:child_process");
const path = require("node:path");
for (const variant of ["father", "mother", "sister"]) {
    const result = spawnSync(process.execPath, [path.join(__dirname, "build-zootopia-boy.cjs"), variant], { stdio: "inherit" });
    if (result.status !== 0) process.exit(result.status || 1);
}
