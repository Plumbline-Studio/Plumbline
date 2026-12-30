/* The moving sphere: the same drawing Plumbline's Studio opens with (plumbline-dashboard, studio/sanity/tools/sphere-gl.ts).
   Change it there first, then copy it here, so the Studio, the site, the rooms and the Orchestrator stay one picture. */
(function () {
const CALM = { voice: 0, listening: 0, working: 0, done: 0, needsYou: 0 };
const SHARED = `#version 300 es
precision highp float;
uniform vec2 uSize; uniform vec3 uAt; uniform float uT, uDot, uReach; uniform vec3 uHalo, uNight; uniform vec4 uMood; uniform float uNeed, uTurn;
const float TAU = 6.2831853;
float rnd(float n) { return fract(sin(n * 127.1 + 11.7) * 43758.5453); }
vec3 axis(float n) { float z = rnd(n) * 2. - 1., a = rnd(n + 7.3) * TAU, s = sqrt(1. - z * z); return vec3(s * cos(a), s * sin(a), z); }
// One turn in 90 seconds, on a tilted axis.
vec3 turn(vec3 d) {
  float a = uTurn * TAU / 90., c = cos(a), s = sin(a); d = vec3(c * d.x + s * d.z, d.y, c * d.z - s * d.x);
  const float k = .33; return vec3(cos(k) * d.x - sin(k) * d.y, sin(k) * d.x + cos(k) * d.y, d.z);
}
// The skin is soft: it breathes, it ripples as if under water, and its lower edge sags into a veil.
vec3 skin(vec3 d, float deep) {
  float r = 1. + .012 * sin(uT * TAU / 9.);
  r += deep * (.013 * sin(3.9 * d.x + 2.4 * d.y + uT * TAU / 14.) + .011 * sin(4.7 * d.y - 3.1 * d.z - uT * TAU / 16.) + .009 * sin(6.1 * d.z + 2.7 * d.x + uT * TAU / 12.));
  // A voice runs over it as quick, shallow waves that start on the near side.
  r += uMood.x * (.055 * sin(7. * d.y - 2.6 * d.x + uT * 7.) + .040 * sin(9. * d.x + 4. * d.z - uT * 9.) + .05) - uMood.y * .015;
  vec3 p = d * r; float sag = smoothstep(.35, 1., -d.y);
  p.y -= deep * sag * (.030 + .022 * sin(2.2 * p.x + uT * TAU / 15.)); return p;
}
// Amber and near-white at upper left, pink and violet through the middle, blue and cyan at right and below.
vec3 light(vec2 p) {
  float g = dot(p, vec2(.86, -.51)) + .07 * sin(uT * TAU / 170.) - uNeed * .42;
  vec3 c = mix(vec3(1., .80, .60), vec3(1., .56, .34), smoothstep(-1., -.72, g));
  c = mix(c, vec3(.98, .52, .74), smoothstep(-.72, -.36, g)); c = mix(c, vec3(.62, .44, 1.), smoothstep(-.40, .04, g));
  c = mix(c, vec3(.24, .48, 1.), smoothstep(.02, .44, g)); return mix(c, vec3(.26, .82, 1.), smoothstep(.42, .92, g));
}
vec4 put(vec2 p) { vec2 at = uAt.xy + vec2(p.x, -p.y) * uAt.z; return vec4(at.x / uSize.x * 2. - 1., 1. - at.y / uSize.y * 2., 0., 1.); }
`;
const FLAT = `#version 300 es
precision highp float; in vec4 vC; out vec4 o; void main() { o = vec4(vC.rgb * vC.a, 0.); }`;
/** Hundreds of hairlines woven like cloth: each is one circle round one of three axes, faint in the middle and denser at the edge. */
const MESH = `${SHARED} uniform float uSteps, uLines; out vec4 vC;
void main() {
  float fam = float(gl_InstanceID % 3), line = (float(gl_InstanceID / 3) + .5) / (uLines / 3.), s = float(gl_VertexID) / uSteps;
  vec3 A = axis(fam * 3.1 + 2.), U = normalize(cross(A, vec3(.31, .9, .17))), V = cross(A, U);
  float th = line * TAU * .5, ph = s * TAU; vec3 d = cos(th) * A + sin(th) * (cos(ph) * U + sin(ph) * V);
  vec3 q = turn(d), p = skin(q, 1. + .5 * fam * .5);
  float edge = pow(1. - abs(q.z), 1.7), cloth = smoothstep(-.1, 1.1, sin(2.3 * d.x + fam * 2.1 + 1.) + .8 * sin(2.9 * d.y - 1.7 * d.z + fam * 1.3 + uT * .05));
  float a = (.055 + .42 * edge) * mix(.16, 1., cloth) * (q.z > 0. ? 1. : .6) * (1. + .8 * uMood.x);
  vC = vec4(light(p.xy), a); gl_Position = put(p.xy);
}`;
/** About a dozen brighter lines, looping round at different tilts, each sliding at its own rate. */
const RIBBON = `${SHARED} uniform float uSteps; out vec4 vC; out float vX; out float vW;
vec3 on(float id, float ph) {
  float rate = TAU / mix(150., 300., rnd(id + 3.)) * (rnd(id + 5.) < .5 ? -1. : 1.), h = mix(-.62, .62, rnd(id + 9.)) * (1. - .45 * uMood.y);
  vec3 A = axis(id * 1.7 + 4.), B = axis(id + 31.); float w = uT * rate; A = normalize(A * cos(w) + cross(B, A) * sin(w) + B * dot(A, B) * (1. - cos(w)));
  vec3 U = normalize(cross(A, vec3(.27, .13, .95))), V = cross(A, U);
  float wave = .16 * sin(2. * ph + rnd(id) * TAU + uT * TAU / mix(20., 40., rnd(id + 2.))) + .08 * sin(3. * ph - uT * TAU / 27.);
  return normalize(A * (h + wave) + sqrt(1. - h * h) * (cos(ph) * U + sin(ph) * V));
}
void main() {
  float id = float(gl_InstanceID), ph = float(gl_VertexID / 2) / uSteps * TAU, side = float(gl_VertexID % 2) * 2. - 1.;
  vec3 q = turn(on(id, ph)), p = skin(q, 1.15), n = skin(turn(on(id, ph + .02)), 1.15);
  vec2 dir = n.xy - p.xy; float step1 = length(dir); dir /= max(step1, 1e-4);
  float near = smoothstep(-.9, .9, q.z), run = .5 + .5 * sin(ph + rnd(id + 6.) * TAU - uT * TAU / mix(20., 40., rnd(id + 1.)));
  vW = 5.5; vX = side * vW; vec2 xy = p.xy + vec2(-dir.y, dir.x) * side * vW / uAt.z;
  float warm = smoothstep(.15, -.95, dot(p.xy, vec2(.86, -.51)));
  float a = mix(.10, 1., pow(run, 1.6)) * mix(.34, 1., near) * (id < 9. ? 1. : .5) * smoothstep(.0005, .007, step1) * (1. + .5 * warm) * (1. + .9 * uMood.x + .35 * uMood.w);
  vC = vec4(light(p.xy), a); gl_Position = put(xy);
}`;
const GLOW = `#version 300 es
precision highp float; in vec4 vC; in float vX, vW; out vec4 o;
void main() { float x = abs(vX), core = exp(-x * x * 2.6), glow = exp(-x * x * .16) * .17 * (1. - x / vW);
  o = vec4((mix(vC.rgb, vec3(1.), .52) * core * .95 + vC.rgb * glow) * vC.a, 0.); }`;
/** Two sheer bands, one from each side. They narrow where they turn edge-on, and thin to nothing at the far end. */
const BAND = `${SHARED} uniform float uSteps, uLines, uSide; out vec4 vC;
void main() {
  float k = (float(gl_InstanceID) + .5) / uLines * 2. - 1., x = float(gl_VertexID) / uSteps, s = uSide, t = uT * TAU;
  float len = (s < 0. ? 2.7 : 2.9) * uReach, out1 = x * len, fold = s < 0. ? .9 : .35;
  float mid = s < 0. ? .17 * sin(out1 * 1.9 - t / 17. + 1.5) * smoothstep(0., .6, out1) - .13 * out1 + .20 : .11 * sin(out1 * 1.35 - t / 20. + 2.4) + .02 * out1 + .05;
  float twist = cos(out1 * (s < 0. ? 1.05 : .72) - t / (s < 0. ? 34. : 41.) + fold), wide = (s < 0. ? .34 : .44) * (.6 + .4 * smoothstep(0., 1.2, out1)) * twist;
  float y = mid + k * wide + .035 * sin(k * 2.6 + out1 * 2.1 - t / 14.) + .018 * sin(k * 7. + out1 * 3.7 + t / 19.);
    float fade = pow(1. - x, 1.5) * smoothstep(0., .10, x), hem = pow(abs(k), 9.);
  y += uMood.x * .05 * sin(out1 * 6. - uT * 8. + k) * exp(-out1 * .9);   // the voice, passing outward
  float pulse = uMood.z * pow(max(0., sin(out1 * 2.2 - uT * 2.6)), 14.);   // working: light runs along the band
  vec2 p = vec2(s * (.78 + out1), y);
  vec3 c = s < 0. ? mix(vec3(1., .74, .72), vec3(.60, .50, .98), smoothstep(.1, 1.5, out1)) : mix(vec3(.24, .86, .90), vec3(.26, .46, 1.), smoothstep(.5, 2.4, out1));
  vC = vec4(c, fade * (.20 + .46 * hem + .09 * sin(k * 9. + out1 * 2. - t / 11.) + .75 * pulse) * (1. + .5 * uMood.w)); gl_Position = put(p);
}`;
/** Dust: pinpoints held inside the globe, and sparks that drift outward, orange on the left and cyan on the right. */
const DUST = `${SHARED} uniform float uInside; out vec4 vC;
void main() {
  float id = float(gl_VertexID), a, z; vec2 p; vec3 c;
  if (uInside > .5) { vec3 d = axis(id + .5) * pow(rnd(id + 90.), .4) * .93; p = turn(d).xy; a = .25 + .6 * pow(.5 + .5 * sin(uT * TAU / mix(5., 11., rnd(id + 4.)) + id), 3.); z = mix(.9, 1.9, rnd(id + 8.)); c = mix(vec3(1.), light(p), .35); }
  else {
    float life = mix(15., 30., rnd(id + 1.)), age = fract(uT / life + rnd(id + 2.)), side = rnd(id + 3.) < .42 ? -1. : 1., an = (rnd(id + 4.) - .5) * 2.5;
    vec2 d = vec2(side * cos(an), sin(an)); p = d * (.98 + pow(rnd(id + 5.), 1.4) * .95 + age * .30) * vec2(1.25, 1.); p.y += age * .10;
    float close = step(.9, rnd(id + 6.)); z = mix(mix(1.4, 3.2, rnd(id + 7.)), 9., close); a = sin(age * 3.14159) * mix(.85, .28, close);
    c = side < 0. ? vec3(1., .58, .30) : vec3(.30, .80, 1.);
  }
  vC = vec4(c, a); gl_Position = put(p); gl_PointSize = z * uDot * 2.2;
}`;
const SOFT = `#version 300 es
precision highp float; in vec4 vC; out vec4 o;
void main() { float d = length(gl_PointCoord - .5) * 2.; o = vec4(vC.rgb * vC.a * (exp(-d * d * 5.) * .8 + exp(-d * d * 22.)) * smoothstep(1., .8, d), 0.); }`;
/** The wide soft halo, the dark inside of the globe, its rim, one warm flare and a few cool glints. */
const FULL = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 0., 1.); }`;
const AIR = `${SHARED} uniform float uPart; out vec4 o;
float spot(vec2 p, vec2 at, float w) { vec2 d = (p - at) / w; return exp(-dot(d, d)); }
void main() {
  vec2 px = vec2(gl_FragCoord.x, uSize.y * uDot - gl_FragCoord.y) / uDot, p = (px - uAt.xy) / uAt.z; p.y = -p.y;
  float l = length(p), breath = .92 + .08 * sin(uT * TAU / 9.) + .30 * uMood.x + .45 * uMood.w, grain = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
  if (uPart < .5) {   // behind everything: the halo
    vec2 e = p * vec2(.58, .80); float h = exp(-dot(e, e) * .95) * .80 + exp(-dot(e, e) * .30) * .26;
    vec2 edge = min(px, uSize - px) / min(vec2(260., 170.), uSize * .4); float away = smoothstep(0., 1., clamp(min(edge.x, edge.y), 0., 1.));
    o = vec4(uHalo * h * breath * away + grain * away, 0.); return;
  }
  float a = atan(p.y, p.x), rim = 1. + .05 * uMood.x + .02 * sin(3. * a + uT * TAU / 14.) + .015 * sin(5. * a - uT * TAU / 16.);
  float inside = smoothstep(rim, rim - .05, l);
  if (uPart < 1.5) { float dark = inside * .62; o = vec4(uNight * dark, dark); return; }   // the globe's own night, over the bands
  vec3 c = light(p) * (exp(-pow((l - rim) * 7.5, 2.)) * .12 + inside * pow(l, 5.) * .13);
  c += vec3(1., .56, .20) * (spot(p, vec2(-.74, .62), .34 + .16 * uNeed) * (.42 + .25 * uNeed) + spot(p, vec2(-.80, .66), .75) * (.16 + .2 * uNeed)) * breath + vec3(1., .86, .66) * spot(p, vec2(-.70, .64), .17) * .55 * breath;
  for (int i = 0; i < 6; i++) {
    float f = float(i), an = -2.05 + f * .56 + .34 * rnd(f + 40.) + uT * TAU / 260. * (rnd(f + 44.) - .3), beat = mix(3., 6., rnd(f + 50.)) * 2.;
    float up = pow(.5 + .5 * sin(uT * TAU / beat + f * 2.4), 2.); vec2 at = vec2(cos(an), sin(an)) * mix(.88, 1., rnd(f + 60.));
    c += (light(at) * spot(p, at, .15) * .42 + vec3(.9, .98, 1.) * spot(p, at, .035) * .9) * (.22 + .78 * up);
  }
  o = vec4(c + grain * inside, 0.);
}`;
/** Starts a drawing, or answers null where the graphics chip can't do it, so the page keeps its still picture. */
function drawSphere(canvas, look, keep = false) {
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power", preserveDrawingBuffer: keep });
    if (!gl)
        return null;
    const make = (v, f) => {
        const p = gl.createProgram();
        for (const [kind, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
            const s = gl.createShader(kind);
            gl.shaderSource(s, text);
            gl.compileShader(s);
            gl.attachShader(p, s);
        }
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
            if (keep)
                for (const s of gl.getAttachedShaders(p) ?? [])
                    console.error(gl.getShaderInfoLog(s));
            return null;
        }
        const at = new Map();
        return { p, u: (n) => { if (!at.has(n))
                at.set(n, gl.getUniformLocation(p, n)); return at.get(n); } };
    };
    const mesh = make(MESH, FLAT), ribbon = make(RIBBON, GLOW), band = make(BAND, FLAT), dust = make(DUST, SOFT), air = make(FULL, AIR);
    if (!mesh || !ribbon || !band || !dust || !air)
        return null;
    const all = [mesh, ribbon, band, dust, air], none = gl.createVertexArray();
    let at = { x: 0, y: 0, r: 100 }, reach = 1;
    gl.bindVertexArray(none);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return {
        place: (p, r = 1) => { at = p; reach = r; },
        frame(t, m = CALM, turned = t) {
            const dot = canvas.width / (canvas.clientWidth || canvas.width), w = canvas.width / dot, h = canvas.height / dot, small = at.r < 110;
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);
            for (const { p, u } of all) {
                gl.useProgram(p);
                gl.uniform2f(u("uSize"), w, h);
                gl.uniform3f(u("uAt"), at.x, at.y, at.r);
                gl.uniform1f(u("uT"), t + 40);
                gl.uniform1f(u("uDot"), dot);
                gl.uniform1f(u("uReach"), reach);
                gl.uniform3f(u("uHalo"), ...look.halo);
                gl.uniform3f(u("uNight"), ...look.night);
                gl.uniform4f(u("uMood"), m.voice, m.listening, m.working, m.done);
                gl.uniform1f(u("uNeed"), m.needsYou);
                gl.uniform1f(u("uTurn"), turned + 40);
            }
            const part = (n) => { gl.useProgram(air.p); gl.uniform1f(air.u("uPart"), n); gl.drawArrays(gl.TRIANGLES, 0, 3); };
            part(0);
            gl.useProgram(band.p);
            const cords = small ? 34 : 52;
            gl.uniform1f(band.u("uSteps"), 95);
            gl.uniform1f(band.u("uLines"), cords);
            for (const s of [-1, 1]) {
                gl.uniform1f(band.u("uSide"), s);
                gl.drawArraysInstanced(gl.LINE_STRIP, 0, 96, cords);
            }
            part(1);
            gl.useProgram(mesh.p);
            const lines = small ? 150 : 270;
            gl.uniform1f(mesh.u("uSteps"), 95);
            gl.uniform1f(mesh.u("uLines"), lines);
            gl.drawArraysInstanced(gl.LINE_STRIP, 0, 96, lines);
            gl.useProgram(dust.p);
            gl.uniform1f(dust.u("uInside"), 1);
            gl.drawArrays(gl.POINTS, 0, small ? 90 : 190);
            gl.useProgram(ribbon.p);
            gl.uniform1f(ribbon.u("uSteps"), 140);
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 282, 13);
            part(2);
            gl.useProgram(dust.p);
            gl.uniform1f(dust.u("uInside"), 0);
            gl.drawArrays(gl.POINTS, 0, small ? 46 : 84);
        },
        end() { for (const { p } of all)
            gl.deleteProgram(p); gl.deleteVertexArray(none); },
    };
}

/* ---------- on the page ----------
   It fills the box it is put in: <div class="sphere" data-sphere><canvas></canvas></div>. It holds still in Quiet Mode
   and when the device asks for less motion, and draws nothing while it is off the screen or the tab is hidden.
   Where the graphics chip can't draw it, the still picture behind the canvas stays. */
const box = document.querySelector("[data-sphere]"), canvas = box && box.querySelector("canvas");
if (!canvas) return;
const root = document.documentElement, calmer = matchMedia("(prefers-reduced-motion: reduce)");
const LOOK = { halo: [.2, .1, .29], night: [.075, .04, .105] }, EVERY = 1000 / 30;
const mood = { ...CALM }, wants = { ...CALM };
// Where a computer has no graphics chip to give, drawing this falls to the main processor and holds up the whole page.
// So ask first, and keep the still picture there. Where it can draw, it starts once the page is up.
const able = () => {
  const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  if (!gl) return false;
  const give = gl.getExtension("WEBGL_lose_context"); if (give) give.loseContext(); return true;
};
let drawing = null, seen = true, asked = 0, last = 0, clock = 0, turned = 0, moving = 0;
const still = () => root.hasAttribute("data-quiet") || calmer.matches;
const once = () => drawing && drawing.frame(clock, mood, turned);
// The globe sits right of the words on a computer, and under them on a phone. The plumb line hangs through its middle.
const under = document.querySelector(".start .prompt");
const place = (w, h) => w < 900 ? { x: w * .5, y: (under ? under.getBoundingClientRect().top - box.getBoundingClientRect().top : h) - 196, r: Math.min(112, w * .29) } : { x: w - Math.max(300, (w - 1240) / 2 + 236), y: h * .47, r: Math.min(150, h * .27) };
// On a phone the canvas is only the strip the sphere lives in, not the whole first screen: a third of the pixels to paint.
const STRIP = 480;
const fit = () => {
  const dot = Math.min(devicePixelRatio || 1, 2), w = box.clientWidth, all = box.clientHeight;
  if (!w || !all) return;
  const phone = w < 900, at = place(w, all), h = phone ? Math.min(STRIP, all) : all, top = phone ? Math.round(Math.min(Math.max(at.y - h / 2, 0), all - h)) : 0;
  canvas.style.transform = `translateY(${top}px)`; canvas.style.height = h + "px";
  const wide = Math.round(w * dot), high = Math.round(h * dot);
  if (canvas.width !== wide || canvas.height !== high) { canvas.width = wide; canvas.height = high; }
  if (drawing) drawing.place({ ...at, y: at.y - top }, phone ? .8 : 1.15);
  for (const [k, v] of Object.entries(at)) box.style.setProperty("--s" + k, v + "px");
  box.classList.toggle("drawn", !!drawing); once();
};
const next = (now) => {
  asked = requestAnimationFrame(next); if (now - last < EVERY - 2) return;
  const passed = Math.min(now - last, 100) / 1000; last = now; clock += passed;
  for (const k in mood) mood[k] += (wants[k] - mood[k]) * Math.min(1, passed * 3.5);
  wants.voice *= Math.pow(.05, passed);
  turned += passed * (1 + 2.5 * mood.working); once();
};
const run = () => { cancelAnimationFrame(asked); asked = 0; if (!still() && !moving && seen && drawing && document.visibilityState === "visible") { last = performance.now(); asked = requestAnimationFrame(next); } };
// While a finger moves the page the sphere holds still, so the phone has only the scrolling to do. It picks up where it was.
if (matchMedia("(pointer: coarse)").matches) addEventListener("scroll", () => {
  clearTimeout(moving); cancelAnimationFrame(asked); asked = 0;
  moving = setTimeout(() => { moving = 0; run(); }, 140);
}, { passive: true });
new ResizeObserver(fit).observe(box);
new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(canvas);
document.addEventListener("visibilitychange", run); calmer.addEventListener("change", run); document.addEventListener("plumbline:quiet", run);
// A phone can take the graphics chip back while the tab sleeps, and give it again after.
canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); drawing = null; run(); });
canvas.addEventListener("webglcontextrestored", () => { drawing = drawSphere(canvas, LOOK, false); fit(); run(); });
// It listens while someone writes in the box under it: a little closer when they start, a ripple for each key.
const words = document.querySelector("[data-sphere-listens]");
if (words) {
  words.addEventListener("focus", () => { wants.listening = 1; });
  words.addEventListener("blur", () => { wants.listening = 0; });
  words.addEventListener("input", () => { wants.voice = Math.min(.5, wants.voice + .16); });
}
fit();
const start = () => { if (!able()) return; drawing = drawSphere(canvas, LOOK, false); fit(); run(); };
const soon = () => (window.requestIdleCallback ? requestIdleCallback(start, { timeout: 1500 }) : setTimeout(start, 200));
if (document.readyState === "complete") soon(); else addEventListener("load", soon);

})();
