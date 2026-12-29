import { h, wait, words, show, drop, readTime } from '../lib/kit.js';
import content from '../content.js';
import { ring } from '../lib/art.js';

export default async function finale({ stage, copy, sky, motes, audio }) {
  sky.go('letter', 5); audio.play('finale', 5);
  motes.dust(0); motes.stars(0.35, 0.035);
  await wait(3200);

  // One sentence at a time, and one more handful of lights with each.
  const n = copy.letter.length;
  for (const [i, s] of copy.letter.entries()) {
    const line = words(s, 'letter', 170);
    stage.append(line);
    motes.dust(6 + ((i + 1) / n) * 62, ['gold', 'cream', 'blush']);
    motes.stars(0.35 + ((i + 1) / n) * 0.65, 0.035);
    await wait(line.revealMs + readTime(s) * 0.85);
    await drop(line, 1000);
    await wait(350);
  }

  // The lights gather. The plastic ring takes the place of the moon.
  sky.go('hers', 6); motes.stars(0.9, 0.012);
  await wait(900);
  motes.write(content.name, { y: 0.47, max: 760 });
  audio.touch('reveal');
  await wait(3800);
  const halo = h('div', { class: 'halo' }, ring());
  await show(stage, halo);
  await wait(1800);
  motes.dust(22, ['cream', 'blush']);
  stage.append(h('h1', { class: 'sr' }, content.name), words(copy.last, 'lastline', 190));
  await wait(6000);
}
