(function () {
    "use strict";
    window.PenglaiSound = function (onNote) {
        let context, noise, environment, song, timer;
        let samplePromise;
        let samples = [];
        let note = 0;
        let active = false;
        let ambienceOn = false;
        let weather = "rain";
        const melody = [62, 69, 71, 74, 76, 74, 69, 67, 69, 62, 64, 67, 71, 69, 64, 62];
        const durations = [.61,.39,.48,.75,.42,.46,.7,.88,.51,.45,.46,.65,.53,.38,.65,1.23];
        const sampleNotes = [50, 55, 60, 62, 67, 72, 74];

        async function loadSamples() {
            const available = await Promise.all(sampleNotes.map(async pitch => {
                try {
                    const response = await fetch(`audio/guzheng-${pitch}-v1-rr1.flac`);
                    if (!response.ok) return null;
                    const buffer = await context.decodeAudioData(await response.arrayBuffer());
                    return { pitch, buffer };
                } catch {
                    return null;
                }
            }));
            samples = available.filter(Boolean);
        }
        async function start() {
            if (!context) {
                const Audio = window.AudioContext || window.webkitAudioContext;
                if (!Audio) return false;
                context = new Audio();
                noise = context.createBuffer(1,context.sampleRate*3,context.sampleRate);
                const data = noise.getChannelData(0);
                for (let i=0;i<data.length;i++) data[i] = Math.random()*2-1;
            }
            if (context.state !== "running") await context.resume();
            return context.state === "running";
        }
        function updateEnvironment() {
            if (!context || !environment) return;
            const rain = weather === "rain" || weather === "drizzle";
            environment.filter.type = rain ? "bandpass" : "lowpass";
            environment.filter.frequency.value = weather === "rain" ? 1600 : rain ? 2200 : weather === "snow" ? 430 : 590;
            const gain = weather === "rain" ? .13 : rain ? .07 : weather === "snow" ? .09 : .055;
            environment.volume.gain.setTargetAtTime(ambienceOn ? gain : 0,context.currentTime,.19);
        }
        function pluck(pitch, strength) {
            const at = context.currentTime;
            if (samples.length) {
                const sample = samples.reduce((nearest, option) =>
                    Math.abs(option.pitch - pitch) < Math.abs(nearest.pitch - pitch) ? option : nearest);
                const player = context.createBufferSource();
                const volume = context.createGain();
                player.buffer = sample.buffer;
                player.playbackRate.value = 2 ** ((pitch - sample.pitch) / 12);
                volume.gain.value = strength * 2.8;
                player.connect(volume).connect(song);
                player.start(at);
                return;
            }
            const frequency = 440 * 2**((pitch-69)/12);
            [1,2,3.013,4.998].forEach((partial,i) => {
                const voice = context.createOscillator();
                voice.frequency.setValueAtTime(frequency*partial*1.005,at);
                voice.frequency.exponentialRampToValueAtTime(frequency*partial,at+.09);
                const volume = context.createGain();
                volume.gain.setValueAtTime(.0001,at);
                volume.gain.exponentialRampToValueAtTime(strength/(1+i*i*1.7),at+.013);
                volume.gain.exponentialRampToValueAtTime(.0001,at+1.75/(1+i*.66));
                voice.connect(volume).connect(song);
                voice.start(at);
                voice.stop(at+1.8);
            });
        }
        function playPhrase() {
            if (!active) return;
            const index = note++ % melody.length;
            pluck(melody[index],.15);
            if (index%4===0) pluck(melody[index]-12,.07);
            onNote(index);
            timer = setTimeout(playPhrase,durations[index]*1000);
        }
        return {
            setWeather(value) { weather = value; updateEnvironment(); },
            async toggleAmbience() {
                if (!await start()) return false;
                if (!environment) {
                    const source = context.createBufferSource();
                    source.buffer = noise;
                    source.loop = true;
                    const filter = context.createBiquadFilter();
                    const volume = context.createGain();
                    volume.gain.value = 0;
                    source.connect(filter).connect(volume).connect(context.destination);
                    source.start();
                    environment = { filter, volume };
                }
                ambienceOn = !ambienceOn;
                updateEnvironment();
                return ambienceOn;
            },
            async toggleMusic() {
                if (!await start()) return false;
                samplePromise ||= loadSamples();
                if (!song) {
                    song = context.createGain();
                    song.connect(context.destination);
                    const delay = context.createDelay();
                    const echo = context.createGain();
                    delay.delayTime.value = .24;
                    echo.gain.value = .24;
                    song.connect(delay).connect(echo).connect(context.destination);
                }
                active = !active;
                song.gain.setTargetAtTime(active ? .82 : 0,context.currentTime,.035);
                clearTimeout(timer);
                if (active) playPhrase();
                return active;
            },
            async meow() {
                if (!await start()) return;
                const time = context.currentTime;
                const voice = context.createOscillator();
                voice.type = "triangle";
                voice.frequency.setValueAtTime(610,time);
                voice.frequency.exponentialRampToValueAtTime(940,time+.12);
                voice.frequency.exponentialRampToValueAtTime(386,time+.42);
                const filter = context.createBiquadFilter();
                filter.type = "bandpass";
                filter.frequency.value = 1230;
                filter.Q.value = .8;
                const volume = context.createGain();
                volume.gain.setValueAtTime(.0001,time);
                volume.gain.exponentialRampToValueAtTime(.23,time+.1);
                volume.gain.exponentialRampToValueAtTime(.0001,time+.48);
                voice.connect(filter).connect(volume).connect(context.destination);
                voice.start(time);
                voice.stop(time+.5);
            }
        };
    };
})();
