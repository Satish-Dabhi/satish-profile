/** The fixed parts of the interface. engine.ts fills them in. */
export const SHELL = `
<svg id="wall" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect x="-400" y="-400" width="2000" height="1600" fill="var(--w1)"/><g class="ar" data-d="6"><path d="M120 1000V620a480 480 0 01960 0v380" stroke="var(--w2)"/></g><g class="ar" data-d="12"><path d="M240 1000V620a360 360 0 01720 0v380" stroke="var(--w3)"/></g><g class="ar" data-d="18"><path d="M360 1000V620a240 240 0 01480 0v380" stroke="var(--w2)"/></g><g class="ar" data-d="26"><path d="M480 1000V620a120 120 0 01240 0v380" stroke="var(--w4)"/></g></svg>
<div id="grain"></div><img id="wallimg" alt="" hidden>
<h1 class="sr">SatishOS, the portfolio of Satish Dabhi, MERN stack developer</h1>
<div id="pool" aria-hidden="true"></div>
<button id="sun" aria-label="Sun. Drag or use arrow keys to move the light. Press for night."><i></i><i></i></button>
<main id="home"></main>
<div id="pet" role="button" tabindex="0" aria-label="Tiny Satish. Press for a tip, or drag to throw."></div>
<div id="dock" role="toolbar" aria-label="Dock"></div>
<div id="apps"></div>
<div id="ghost" aria-hidden="true"></div>
<div id="switch" hidden><button class="p-btn" id="closeall">Close all</button></div>
<button id="homebar" aria-label="Go to the home screen"><i></i></button>
<header id="top"><button id="brand">SatishOS</button><span id="time"></span><i></i><button id="find" aria-label="Search"></button><button id="ctl" aria-label="Control centre" aria-expanded="false"></button></header>
<div id="veil" hidden></div>
<section id="shade" aria-label="Control centre" inert></section>
<section id="search" aria-label="Search" hidden></section>
<div id="ctx" role="menu" hidden></div>
<div id="note" role="status"></div>
<div id="dim" aria-hidden="true"></div><div id="warm" aria-hidden="true"></div>
<section id="lock" aria-label="Lock screen"></section>`;
