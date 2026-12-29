/**
 * Tiny Satish, drawn as SVG in a 100 x 150 box facing right.
 * Long hair pulled back into a small ring bun, held by a gold ring.
 */
export type Pose = "stand" | "run1" | "run2" | "jump";

interface Joints {
  /** Angles in degrees. "near" is the side closest to the viewer. */
  nearHip: number;
  nearKnee: number;
  farHip: number;
  farKnee: number;
  nearArm: number;
  farArm: number;
  /** How far the loose tail of hair swings out behind. */
  tail: number;
}

const POSES: Record<Pose, Joints> = {
  stand: {
    nearHip: 0,
    nearKnee: 0,
    farHip: 0,
    farKnee: 0,
    nearArm: 10,
    farArm: -10,
    tail: 0,
  },
  run1: {
    nearHip: -38,
    nearKnee: 10,
    farHip: 32,
    farKnee: 50,
    nearArm: 52,
    farArm: -48,
    tail: 12,
  },
  run2: {
    nearHip: 28,
    nearKnee: 55,
    farHip: -30,
    farKnee: 12,
    nearArm: -46,
    farArm: 52,
    tail: 20,
  },
  jump: {
    nearHip: -50,
    nearKnee: 60,
    farHip: 20,
    farKnee: 60,
    nearArm: 148,
    farArm: -140,
    tail: 26,
  },
};

const LINE = "#241a1c";
const HAIR = "#2c1f1c";
const HAIR_LIGHT = "#6b4a3c";
const BEARD = "#4b342b";

/** Gradient ids must be unique per drawing, or a hidden copy can break a visible one. */
let drawings = 0;

function defs(id: string) {
  const linear = (name: string, from: string, to: string, axis = 'x2="0" y2="1"') =>
    `<linearGradient id="${id}${name}" x1="0" y1="0" ${axis}><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;
  return `<defs>${linear("skin", "#ffe9da", "#f4c6a8", 'x2=".35" y2="1"')}${linear("hair", "#5a3f34", "#1f1513")}${linear("knit", "#3a4680", "#1c2348", 'x2=".6" y2="1"')}${linear("gold", "#ffe39a", "#c98a1e")}</defs>`;
}

function leg(x: number, hip: number, knee: number, far: boolean) {
  const denim = far ? "#45577f" : "#5a6e9c";
  // Both bones are outlined first and filled second, so the knee stays seamless.
  const bones = (color: string, width: number) =>
    `<g stroke="${color}" stroke-width="${width}" stroke-linecap="round"><path d="M0 0V17"/><path d="M0 0V10" transform="translate(0 17) rotate(${knee})"/></g>`;
  return `<g transform="translate(${x} 109) rotate(${hip})">${bones(LINE, 15.5)}${bones(denim, 12)}<path d="M-3 2V15" stroke="#fff" stroke-opacity=".16" stroke-width="2.400" stroke-linecap="round"/><g transform="translate(0 17) rotate(${knee})"><path d="M-6 8.500H6" stroke="#c4d0ea" stroke-width="3"/><path d="M-7.500 11H6Q8 14.500 14 16Q17.500 17 17.500 21.500H-7.500Z" fill="#fffaf2" stroke="${LINE}" stroke-width="2" stroke-linejoin="round"/><path d="M-6.500 20.300H16.500" stroke="#d0861f" stroke-width="2.200"/><path d="M3 13.500L6.500 11.800M6 15.500L9 13.600" stroke="#9aa3bb" stroke-width="1.300" stroke-linecap="round"/></g></g>`;
}

function arm(id: string, x: number, angle: number, far: boolean) {
  return `<g transform="translate(${x} 80) rotate(${angle})" stroke-linecap="round"><path d="M-3.600 25Q-5 32 -1 33.500Q4 34.500 4.600 30L4 24Z" fill="url(#${id}skin)" stroke="${LINE}" stroke-width="1.800" stroke-linejoin="round"/><path d="M3.800 27Q7 28 5.600 31" fill="none" stroke="${LINE}" stroke-width="1.600"/><path d="M0 0V21" stroke="${LINE}" stroke-width="14"/><path d="M0 0V21" stroke="${far ? "#232b55" : "#2d3768"}" stroke-width="10.600"/><path d="M-5.300 9.500H5.300M-5.300 16H5.300" stroke="#f6ead6" stroke-width="3.400" stroke-linecap="butt"/><path d="M-5.400 24.500H5.400" stroke="${LINE}" stroke-width="2.200" stroke-linecap="butt"/></g>`;
}

const torso = (id: string) => `
<path d="M31 77Q36 71.500 45 70H58Q67 71.500 71 77L72.500 109Q52 116 30 109Z" fill="url(#${id}knit)" stroke="${LINE}" stroke-width="2.200" stroke-linejoin="round"/>
<path d="M30.900 89.500Q52 95.500 71.800 89.500L72.200 98Q52 104 30.500 98Z" fill="#f6ead6"/>
<path d="M30.300 104.500Q52 111 72.300 104.500" fill="none" stroke="#141a38" stroke-opacity=".55" stroke-width="1.400"/>`;

const NECK = `<path d="M43 58H60V70Q52 77.500 43 70Z" fill="#e9b493" stroke="${LINE}" stroke-width="1.800"/>`;

const collar = `<g fill="none" stroke-linecap="round"><path d="M41 69.500Q51.500 79 62 69.500" stroke="${LINE}" stroke-width="6"/><path d="M41 69.500Q51.500 79 62 69.500" stroke="#36417a" stroke-width="3.400"/></g>`;

/** The bun is a ring of hair you can see through, with a short tail that swings. */
const bun = (id: string, swing: number) => `
<g transform="rotate(${swing} 19 31)"><path d="M15 29Q8.500 39 11.500 48Q12.500 55 8.500 60Q18 59 20.500 50Q23 42 25 34Z" fill="url(#${id}hair)" stroke="${LINE}" stroke-width="1.800" stroke-linejoin="round"/><path d="M18 34Q13.500 42 15.500 53" fill="none" stroke="${HAIR_LIGHT}" stroke-width="1.500" stroke-linecap="round"/></g>
<circle cx="15" cy="23" r="7.600" fill="none" stroke="${LINE}" stroke-width="8.600"/>
<circle cx="15" cy="23" r="7.600" fill="none" stroke="url(#${id}hair)" stroke-width="5.600"/>
<path d="M8.600 20A7.600 7.600 0 0117 15.700" fill="none" stroke="${HAIR_LIGHT}" stroke-width="1.700" stroke-linecap="round"/>`;

const face = (id: string) => `
<path d="M33 30Q32 12 55 11Q79 11 80 32Q80.500 42 78.500 49Q75 61 66 66Q59 69.500 51 66.500Q38 61.500 34.500 47Z" fill="url(#${id}skin)" stroke="${LINE}" stroke-width="2"/>
<path d="M34 41Q28 36.500 27 42Q26.500 50 34.500 51.500" fill="url(#${id}skin)" stroke="${LINE}" stroke-width="1.800" stroke-linecap="round"/>
<path d="M30 42.500Q32.500 43 32.500 47" fill="none" stroke="#d2916f" stroke-width="1.400" stroke-linecap="round"/>
<ellipse cx="46" cy="47" rx="5" ry="2.800" fill="#ff9a86" fill-opacity=".38"/><ellipse cx="75" cy="46.500" rx="3.200" ry="2.500" fill="#ff9a86" fill-opacity=".38"/>`;

const beard = `
<path d="M34.200 43Q36.500 49 39.500 52.500Q44.500 55 49.500 51Q55 48.500 61.500 50Q68 48.500 72.500 51Q76.500 52.500 79 47Q77.500 60 67.500 66Q59 70.500 50.500 67Q37.500 61.500 34.200 43Z" fill="${BEARD}" fill-opacity=".9"/>
<path d="M50.500 54.500Q61 57.500 72 54Q71 62.500 61.500 62.500Q53 62.500 50.500 54.500Z" fill="#7d2f31" stroke="${LINE}" stroke-width="1.200" stroke-linejoin="round"/>
<path d="M51.700 55.200Q61 58 71 54.900Q70.300 58.800 61.300 59Q53.500 59 51.700 55.200Z" fill="#fff"/>
<path d="M57 65.500Q61.500 66.800 66 65" fill="none" stroke="#7a5747" stroke-width="1.300" stroke-linecap="round"/>`;

const eye = (x: number) => `
<g class="eye"><ellipse cx="${x}" cy="38" rx="4.700" ry="5.400" fill="#fff"/><circle cx="${x + 0.9}" cy="38.500" r="3.700" fill="#6d452b"/><circle cx="${x + 1}" cy="38.600" r="2.100" fill="#160e0c"/><circle cx="${x + 2.3}" cy="36.800" r="1.250" fill="#fff"/><path d="M${x - 5.4} 36.600Q${x} 30.200 ${x + 5.2} 36.200" fill="none" stroke="${LINE}" stroke-width="2.100" stroke-linecap="round"/></g>`;

const features = `
${eye(50)}${eye(69.5)}
<path d="M43.500 29.500Q48.500 25.500 55.500 27.800L55 30.300Q49 28.800 44 31.500ZM65 27.800Q71 25.300 76 29L75.500 31Q70.500 28.600 65.500 30.300Z" fill="${HAIR}" stroke="${HAIR}" stroke-width=".800" stroke-linejoin="round"/>
<path d="M61.500 37Q65.500 43 65 45.500Q63 47.600 59.600 46.300" fill="none" stroke="#cc8765" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"/>`;

const hair = (id: string) => `
<path d="M34.500 45Q31 41.500 30 36Q24 35 21 30Q22 9 47 4.500Q75 1 80.500 25Q80 29 79 31Q75.500 20.500 66 18.500Q50 17.500 42 27Q38.500 32 38.500 40Q37 44 34.500 45Z" fill="url(#${id}hair)" stroke="${LINE}" stroke-width="2" stroke-linejoin="round"/>
<path d="M73.500 17Q58 6.500 40 14Q30 19 24.500 28M66 18Q51 12 38.500 22Q32 27 27.500 32M51 7.500Q37 8.500 28.500 19" fill="none" stroke="${HAIR_LIGHT}" stroke-width="1.500" stroke-linecap="round"/>
<path d="M68 18.500Q77.500 21 77.800 30Q78 36 82 39.500" fill="none" stroke="${HAIR}" stroke-width="2.200" stroke-linecap="round"/>
<path d="M37.500 39Q36 47 38.500 53" fill="none" stroke="${HAIR}" stroke-width="2.200" stroke-linecap="round"/>
<ellipse cx="22.800" cy="29.300" rx="3.600" ry="6.200" transform="rotate(38 22.800 29.300)" fill="url(#${id}gold)" stroke="${LINE}" stroke-width="1.500"/>
<path d="M21.200 26.200L24.800 31.400" stroke="#fff6d6" stroke-width="1.300" stroke-linecap="round"/>`;

/** Returns the drawing as SVG markup. Pass `bare` to get only the shapes. */
export function drawSatish(pose: Pose = "stand", bare = false): string {
  const id = `ts${drawings++}`;
  const j = POSES[pose];
  const shapes = [
    defs(id),
    arm(id, 68, j.farArm, true),
    leg(59, j.farHip, j.farKnee, true),
    leg(43, j.nearHip, j.nearKnee, false),
    bun(id, j.tail),
    NECK,
    torso(id),
    collar,
    arm(id, 34, j.nearArm, false),
    face(id),
    beard,
    features,
    hair(id),
  ].join("");
  return bare
    ? shapes
    : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 150" width="100" height="150" aria-hidden="true">${shapes}</svg>`;
}
