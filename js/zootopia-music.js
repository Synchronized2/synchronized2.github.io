// Lazy-loaded background music for the children's park.
// Tracks are local static files with attribution in media/music/README.md.
const tracks = {
    carefree: { file: "carefree.mp3", title: "Carefree" },
    merryGo: { file: "merry-go.mp3", title: "Merry Go" },
    monkeys: { file: "monkeys-spinning-monkeys.mp3", title: "Monkeys Spinning Monkeys" },
    airport: { file: "airport-lounge.mp3", title: "Airport Lounge" },
    riley: { file: "life-of-riley.mp3", title: "Life of Riley" },
    elevator: { file: "local-forecast-elevator.mp3", title: "Local Forecast - Elevator" },
    builder: { file: "the-builder.mp3", title: "The Builder" },
    moonlight: { file: "mining-by-moonlight.mp3", title: "Mining by Moonlight" },
    winter: { file: "winter-reflections.mp3", title: "Winter Reflections" }
};

const seasonal = ["carefree", "riley", "monkeys", "winter"];
const rideTracks = {
    wheel: ["elevator", 1], carousel: ["merryGo", 1], flight: ["airport", 1.04],
    boat: ["moonlight", .92], fishing: ["moonlight", .76], dive: ["moonlight", .64],
    tower: ["elevator", .82], coaster: ["monkeys", 1.14], cups: ["merryGo", .84],
    rocket: ["airport", 1.12], pirate: ["builder", .94], balloon: ["riley", 1.08],
    jungle: ["carefree", 1.12]
};

export function createZootopiaMusic() {
    const enabledKey = "zootopia-music-enabled-v1";
    let enabled = localStorage.getItem(enabledKey) !== "0";
    let unlocked = false;
    let selected = { id: seasonal[0], rate: 1 };
    let current = null;
    let fadeToken = 0;
    let masterVolume = .22;

    function sourceFor(id, rate) {
        const definition = tracks[id] || tracks.carefree;
        const audio = new Audio();
        audio.preload = "none";
        audio.loop = true;
        audio.volume = 0;
        audio.playbackRate = rate || 1;
        audio.setAttribute("aria-hidden", "true");
        audio.src = new URL("../media/music/" + definition.file, import.meta.url).href;
        return { audio, id, rate, title: definition.title };
    }

    function fade(audio, from, to, token, done) {
        const start = performance.now();
        const safeFrom = Math.max(0, Math.min(1, Number(from) || 0));
        const safeTo = Math.max(0, Math.min(1, Number(to) || 0));
        const step = now => {
            if (token !== fadeToken) return;
            const progress = Math.max(0, Math.min(1, (now - start) / 520));
            audio.volume = safeFrom + (safeTo - safeFrom) * (progress * (2 - progress));
            if (progress < 1) requestAnimationFrame(step);
            else done?.();
        };
        requestAnimationFrame(step);
    }

    function fadeTo(next) {
        const previous = current;
        current = next;
        const token = ++fadeToken;
        if (!next) {
            if (previous) fade(previous.audio, previous.audio.volume, 0, token, () => previous.audio.pause());
            return;
        }
        next.audio.volume = 0;
        next.audio.play().catch(() => {});
        fade(next.audio, 0, masterVolume, token);
        if (previous && previous !== next) fade(previous.audio, previous.audio.volume, 0, token, () => previous.audio.pause());
    }

    function playSelected() {
        if (!enabled || !unlocked) return;
        if (current?.id === selected.id && Math.abs(current.rate - selected.rate) < .01 && !current.audio.paused) return;
        fadeTo(sourceFor(selected.id, selected.rate));
    }

    function setContext(mode, seasonIndex = 0, rideId = null) {
        const entry = rideId && rideTracks[rideId] ? rideTracks[rideId] :
            rideTracks[mode] || [seasonal[seasonIndex % seasonal.length], 1];
        selected = { id: entry[0], rate: entry[1] };
        playSelected();
    }

    function unlock() {
        unlocked = true;
        if (current?.audio.paused) current.audio.play().catch(() => {});
        playSelected();
    }

    function toggle() {
        enabled = !enabled;
        localStorage.setItem(enabledKey, enabled ? "1" : "0");
        if (enabled) playSelected();
        else fadeTo(null);
        return enabled;
    }

    document.addEventListener("visibilitychange", () => {
        if (!current || !unlocked || !enabled) return;
        if (document.hidden) current.audio.pause();
        else current.audio.play().catch(() => {});
    });

    return {
        setContext, unlock, toggle,
        get enabled() { return enabled; },
        get title() { return current?.title || tracks[selected.id]?.title || "游园音乐"; }
    };
}
