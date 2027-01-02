/* The page for GlideKeys, my floating keyboard: its words, and the keyboard swiping "hello" as a drawing. llms.txt and pictures are in glidekeys/. */
const rows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'], at = {};
rows.forEach((r, y) => [...r].forEach((c, i) => { at[c] = [34 + (i + [0, .5, 1.5][y]) * 41, 124 + y * 52]; }));
const way = word => [...word].map(c => at[c]).filter((p, i, a) => !i || p !== a[i - 1]);
const line = p => p.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');
export const drawing = (() => {
  const p = way('hello'), d = line(p);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 316" role="img" aria-label="A finger slides over the keys from h to o, and the word hello comes up"><style>.t{stroke-dasharray:1;stroke-dashoffset:0}@media (prefers-reduced-motion:no-preference){.t{animation:t 5s infinite ease-in-out}.w{animation:w 5s infinite}.f{animation:f 5s infinite}@keyframes t{0%,8%{stroke-dashoffset:1}55%,80%{stroke-dashoffset:0;opacity:1}88%,100%{stroke-dashoffset:0;opacity:0}}@keyframes w{0%,46%{opacity:0}52%,90%{opacity:1}96%,100%{opacity:0}}@keyframes f{0%,3%{opacity:0}8%,55%{opacity:1}62%,100%{opacity:0}}}</style>
<rect x="1" y="1" width="438" height="314" rx="30" fill="#DDDFE6" stroke="#fff" stroke-width="2"/><g font-family="-apple-system,system-ui,sans-serif" text-anchor="middle" fill="#1F1235">
${Object.entries(at).map(([c, [x, y]]) => `<rect x="${x - 17}" y="${y - 21}" width="34" height="42" rx="10" fill="#fff"/><text x="${x}" y="${y + 7}" font-size="21">${c}</text>`).join('')}
${[...'1234567890'].map((c, i) => `<rect x="${17 + i * 41}" y="57" width="34" height="36" rx="10" fill="#fff"/><text x="${34 + i * 41}" y="81" font-size="18">${c}</text>`).join('')}
<rect x="17" y="259" width="58" height="42" rx="10" fill="#C3C8D4"/><text x="46" y="286" font-size="15">#+=</text><rect x="82" y="259" width="276" height="42" rx="10" fill="#fff"/><rect x="365" y="259" width="58" height="42" rx="10" fill="#C3C8D4"/><path d="M402 271v9h-16m5-5-5 5 5 5" fill="none" stroke="#1F1235" stroke-width="2"/>
<text class="w" x="220" y="40" font-size="22" font-weight="700">Hello</text></g>
<path class="t" pathLength="1" d="${d}" fill="none" stroke="#7C3AED" stroke-opacity=".75" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
<circle class="f" r="15" fill="#7C3AED" fill-opacity=".35" opacity="0"><animateMotion dur="5s" repeatCount="indefinite" calcMode="spline" keyTimes="0;0.08;0.55;1" keyPoints="0;0;1;1" keySplines="0 0 1 1;.42 0 .58 1;0 0 1 1" path="${d}"/></circle></svg>`;
})();
const code = s => `<code class="one many">${s.replace(/&/g, '&amp;').replace(/</g, '&lt;').trim()}</code>`;
export const glidekeys = `<main>
<section class="sec first head hue c-teal"><div class="wrap"><h1>GlideKeys</h1>
  <p class="lead">A small keyboard for my apps. It sits under what you write, or floats where your thumb is, and you swipe your words.</p>
  <div class="board">${drawing}</div></div></section>
<section class="sec"><div class="wrap"><h2>Why I made it</h2>
  <p>Open the iPhone Duo on its side and the keyboard takes the whole foot of the screen. It can split in two, but it can’t float, and no app can ask it to. So I made one that does.</p>
  <div class="two"><img src="/glidekeys/day.webp" alt="The keyboard by day, frosted with white keys, over a page of text" width="934" height="746"><img src="/glidekeys/night.webp" alt="The keyboard at night, smaller, in soft grey" width="934" height="746"></div></div></section>
<section class="sec hue c-gold"><div class="wrap"><h2>What it does</h2>
  <ul class="does"><li><b>Swipe.</b> Slide from letter to letter and lift. Spaces and capitals come by themselves, and other guesses are a tap away.</li>
  <li><b>Move it.</b> It starts under the text box. Drag it by the top to float it anywhere, and it remembers its place.</li>
  <li><b>Put it away.</b> Flick it down. It stays away until you tap a text box, and steps aside by itself for a menu.</li>
  <li><b>Feel it.</b> A tick for each letter, one when it makes out your word, one when the word goes in. Each can be turned off.</li>
  <li><b>Tap.</b> Mistyped words are put right at the space. Delete brings back what you typed, and it remembers.</li>
  <li><b>Numbers and marks.</b> Numbers have their own row. Hold a key for the mark in its corner. Ten emoji are one tap away.</li>
  <li><b>Yours alone.</b> What it learns stays on the phone.</li></ul>
  <p>It gets 9 in 10 words right the first time, and 97 in 100 within its first four guesses. That is over 7,147 real swipes it had never seen, all in English.</p></div></section>
<section class="sec"><div class="wrap"><h2>Put it in an app</h2>
  <p>It is a Swift package for iOS 26 and later. Start it once, and every ordinary text box has it.</p>
  ${code(`import GlideKeys

// as the app launches
FloatingKeyboard.shared.start()

// in its settings
Form { FloatingKeyboardSettings() }

// what it must never cover
ChatBar().floatingKeyboardKeepsClear()`)}
  <p>It is off until somebody turns it on. Passwords, numbers and addresses keep Apple’s keyboard, and one button brings Apple’s back anywhere.</p>
  <p>The code is open and free to use. Clone it beside your app and add the folder as a local package.</p>
  <code class="one">git clone https://github.com/pxlshpr/GlideKeys</code>
  <div class="gos"><a class="go" href="https://github.com/pxlshpr/GlideKeys">See the code</a><a class="go second tint" href="/glidekeys/llms.txt">Every setting, on one page</a></div></div></section>
<section class="sec hue c-teal"><div class="wrap"><h2>What’s missing</h2>
  <p>The rest of the emoji, accents, languages other than English, and learning the way you swipe.</p>
  <p class="soft">How common words are comes from <a href="https://github.com/hermitdave/FrequencyWords">FrequencyWords</a> by Hermit Dave (CC BY-SA 4.0), and what follows what from <a href="https://tatoeba.org">Tatoeba</a> (CC BY 2.0). I tested it on <a href="https://huggingface.co/datasets/futo-org/swipe.futo.org">swipes people gave to FUTO</a> (MIT).</p></div></section>
</main>`;
