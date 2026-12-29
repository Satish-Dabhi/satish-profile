/**
 * Tiny Satish, drawn as SVG in a 100 x 150 box facing right.
 * The face, beanie and sweater are traced from the portrait on the ID badge (img/satish.jpg).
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
}

const POSES: Record<Pose, Joints> = {
  stand: {
    nearHip: 0,
    nearKnee: 0,
    farHip: 0,
    farKnee: 0,
    nearArm: 10,
    farArm: -10,
  },
  run1: {
    nearHip: -38,
    nearKnee: 10,
    farHip: 32,
    farKnee: 50,
    nearArm: 52,
    farArm: -38,
  },
  run2: {
    nearHip: 28,
    nearKnee: 55,
    farHip: -30,
    farKnee: 12,
    nearArm: -46,
    farArm: 52,
  },
  jump: {
    nearHip: -50,
    nearKnee: 60,
    farHip: 20,
    farKnee: 60,
    nearArm: 148,
    farArm: -140,
  },
};

const LINE = "#17120f";
const HAIR = "#33261c";
const BROW = "#1f1a18";
const CREAM = "#f3e4cd";

/** Gradient ids must be unique per drawing, or a hidden copy can break a visible one. */
let drawings = 0;

function defs(id: string) {
  const linear = (name: string, from: string, to: string, axis = 'x2="0" y2="1"') =>
    `<linearGradient id="${id}${name}" x1="0" y1="0" ${axis}><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;
  return `<defs>${linear("skin", "#d98b49", "#c67734", 'x2=".5" y2="1"')}${linear("knit", "#2f3658", "#1b1f35", 'x2=".6" y2="1"')}${linear("cap", "#3a3947", "#1d1a22", 'x2=".7" y2="1"')}</defs>`;
}

function leg(x: number, hip: number, knee: number, far: boolean) {
  const denim = far ? "#45577f" : "#5a6e9c";
  // Both bones are outlined first and filled second, so the knee stays seamless.
  const bones = (color: string, width: number) =>
    `<g stroke="${color}" stroke-width="${width}" stroke-linecap="round"><path d="M0 0V17"/><path d="M0 0V10" transform="translate(0 17) rotate(${knee})"/></g>`;
  return `<g transform="translate(${x} 109) rotate(${hip})">${bones(LINE, 15.5)}${bones(denim, 12)}<path d="M-3 2V15" stroke="#fff" stroke-opacity=".16" stroke-width="2.400" stroke-linecap="round"/><g transform="translate(0 17) rotate(${knee})"><path d="M-6 8.500H6" stroke="#c4d0ea" stroke-width="3"/><path d="M-7.500 11H6Q8 14.500 14 16Q17.500 17 17.500 21.500H-7.500Z" fill="#fffaf2" stroke="${LINE}" stroke-width="2" stroke-linejoin="round"/><path d="M-6.500 20.300H16.500" stroke="#d0861f" stroke-width="2.200"/><path d="M3 13.500L6.500 11.800M6 15.500L9 13.600" stroke="#9aa3bb" stroke-width="1.300" stroke-linecap="round"/></g></g>`;
}

function arm(id: string, x: number, angle: number, far: boolean) {
  return `<g transform="translate(${x} 80) rotate(${angle})" stroke-linecap="round"><path d="M-3.600 25Q-5 32 -1 33.500Q4 34.500 4.600 30L4 24Z" fill="url(#${id}skin)" stroke="${LINE}" stroke-width="1.800" stroke-linejoin="round"/><path d="M3.800 27Q7 28 5.600 31" fill="none" stroke="${LINE}" stroke-width="1.600"/><path d="M0 0V21" stroke="${LINE}" stroke-width="14"/><path d="M0 0V21" stroke="${far ? "#1c2039" : "#262c4b"}" stroke-width="10.600"/><path d="M-5.300 8.500H5.300" stroke="${CREAM}" stroke-width="5" stroke-linecap="butt"/><path d="M-5.300 16.500H5.300" stroke="${CREAM}" stroke-width="2.200" stroke-linecap="butt"/><path d="M-5.400 24.500H5.400" stroke="${LINE}" stroke-width="2.200" stroke-linecap="butt"/></g>`;
}

const torso = (id: string) => `
<path d="M31 77Q36 71.500 45 70H58Q67 71.500 71 77L72.500 109Q52 116 30 109Z" fill="url(#${id}knit)" stroke="${LINE}" stroke-width="2.200" stroke-linejoin="round"/>
<path d="M30.900 89.500Q52 95.500 71.800 89.500L72.200 98Q52 104 30.500 98Z" fill="${CREAM}"/>
<path d="M30.300 104.500Q52 111 72.300 104.500" fill="none" stroke="#141a38" stroke-opacity=".55" stroke-width="1.400"/>`;

const NECK = `<path d="M43 58H60V70Q52 77.500 43 70Z" fill="#b4682c" stroke="${LINE}" stroke-width="1.800"/>`;

const collar = `<g fill="none" stroke-linecap="round"><path d="M41 69.500Q51.500 79 62 69.500" stroke="${LINE}" stroke-width="6"/><path d="M41 69.500Q51.500 79 62 69.500" stroke="#2b3152" stroke-width="3.400"/></g>`;

const HEAD = 'transform="translate(-2.700 -1.500) scale(.108)" stroke-linejoin="round" stroke-linecap="round"';
/** Hair at the back of the neck, below the beanie. */
const napeHair = `<path ${HEAD} d="M425 500Q400 560 352 552Q360 575 383 580Q368 594 346 588Q362 620 425 628Z" fill="${HAIR}" stroke="${LINE}" stroke-width="10"/>`;

/** One eye, looking off to the side. It is a little larger than in the portrait, to read at small sizes. */
const eye = (x: number, y: number, iris: number, white: string, lid: string) => `
<g class="eye"><g transform="translate(${x} ${y}) scale(1.180) translate(${-x} ${-y})"><path d="${white}" fill="#fff"/><circle cx="${x + 8}" cy="${y}" r="${iris}" fill="#1c1210"/><circle cx="${x + 1}" cy="${y - 6}" r="6.500" fill="#fff"/><path d="${lid}" fill="none" stroke="${LINE}" stroke-width="9"/></g></g>`;

/** The head, in the portrait's own coordinates (1024 x 1024) and scaled down. */
const head = (id: string) => `<g ${HEAD}>
<path d="M405 430Q430 370 490 310Q540 282 600 290Q655 300 676 335Q694 375 692 430Q699 490 690 532Q675 600 625 640Q568 657 505 632Q430 590 410 510Z" fill="url(#${id}skin)" stroke="${LINE}" stroke-width="15"/>
<path d="M412 452Q380 436 371 478Q372 517 412 518" fill="url(#${id}skin)" stroke="${LINE}" stroke-width="11"/>
<path d="M386 474Q398 470 401 492" fill="none" stroke="#8d4d1e" stroke-width="8"/>
<path d="M406 425L428 412Q418 470 440 512Q478 532 490 562Q522 604 590 607Q652 602 691 528Q690 592 625 640Q568 657 505 632Q430 590 410 510Z" fill="${HAIR}" stroke="${LINE}" stroke-width="6"/>
<path d="M578 556Q605 565 636 557Q632 580 606 580Q582 578 578 556Z" fill="${HAIR}"/>
<path d="M543 510Q600 494 657 511Q650 550 606 548Q566 544 543 510Z" fill="#fff" stroke="${LINE}" stroke-width="8"/>
<path d="M546 509Q600 494 654 510Q600 521 546 509Z" fill="#a9553a"/>
<path d="M519 533Q513 494 553 484Q600 473 642 483Q678 490 673 533Q661 510 636 504Q592 496 546 509Q529 515 519 533Z" fill="${HAIR}" stroke="${HAIR}" stroke-width="4"/>
<path d="M622 396Q628 424 650 440Q662 460 645 470Q627 476 611 467Q596 464 585 471Q570 464 575 446" fill="none" stroke="#5e2f12" stroke-width="8"/>
<ellipse cx="628" cy="445" rx="8" ry="5" fill="#f0ad74"/>
${eye(535, 403, 17, "M494 404Q520 380 562 385Q571 402 563 417Q528 424 494 404Z", "M492 403Q520 378 565 386")}${eye(650, 411, 14, "M634 402Q650 391 674 402Q678 418 671 430Q646 432 634 402Z", "M633 402Q652 388 676 403")}
<path d="M490 365Q508 336 584 342L582 366Q530 356 490 365ZM636 348Q668 346 688 362L686 384Q664 370 632 372Z" fill="${BROW}" stroke="${BROW}" stroke-width="5"/>
<path d="M565 284Q500 292 462 335Q420 385 388 462Q414 442 438 408Q525 355 565 284Z" fill="${HAIR}" stroke="${LINE}" stroke-width="6"/>
<path d="M505 322Q470 360 432 398" fill="none" stroke="#6d5442" stroke-width="7"/>
<path d="M336 425Q325 305 345 268Q400 194 510 190Q600 191 652 245Q702 300 702 382Q701 420 693 442L689 398Q682 345 664 322Q622 287 555 289Q498 312 440 388Q396 430 381 480Q372 508 388 548Q350 522 341 465Z" fill="url(#${id}cap)" stroke="${LINE}" stroke-width="15"/>
<path d="M345 455Q356 335 478 262Q560 214 642 236Q655 268 651 303M566 226Q573 248 572 276" fill="none" stroke="${LINE}" stroke-width="7"/>
<path d="M352 340Q362 285 405 248Q450 213 510 208M372 400Q405 330 490 280" fill="none" stroke="#77768c" stroke-width="8"/>
</g>`;

/** Returns the drawing as SVG markup. Pass `bare` to get only the shapes. */
export function drawSatish(pose: Pose = "stand", bare = false): string {
  const id = `ts${drawings++}`;
  const j = POSES[pose];
  const parts = [
    defs(id),
    arm(id, 68, j.farArm, true),
    leg(59, j.farHip, j.farKnee, true),
    leg(43, j.nearHip, j.nearKnee, false),
    napeHair,
    NECK,
    torso(id),
    collar,
    arm(id, 34, j.nearArm, false),
    head(id),
  ].join("");
  // Fills the box from top to bottom, with the shoes staying on the ground line.
  const shapes = `<g transform="translate(50 148.500) scale(1.130) translate(-50 -148.500)">${parts}</g>`;
  return bare
    ? shapes
    : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 150" width="100" height="150" aria-hidden="true">${shapes}</svg>`;
}
