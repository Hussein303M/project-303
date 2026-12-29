import { words, wait, button, tapped, show, drop } from '../lib/kit.js';

export default async function opening({ stage, copy, sky, motes, audio }) {
  sky.go('void', 0.1);
  motes.stars(0.35);
  await wait(900);
  motes.dust(16, ['cream', 'lilac']);
  await wait(1100);
  const line = words(copy.line, 'overture', 230);
  stage.append(line);
  await wait(line.revealMs + 500);
  const enter = button(copy.button, 'enter');
  await show(stage, enter);
  await tapped(enter);
  audio.start();
  audio.play('wonder', 4);
  audio.touch('reveal');
  // She falls forward through the stars.
  motes.stars(1, 0.75);
  sky.go('night', 3.5);
  drop(line, 1200); drop(enter, 700);
  await wait(3000);
}
