/* ============================================================================
   EVERY WORD ON THE SITE LIVES IN THIS FILE.

   How to edit
   - Change the text between the quotes. Save. That's it.
   - Anything in [square brackets] is a PLACEHOLDER waiting for your own words.
     It shows on the site with a dotted underline so you can't miss it.
     Replace the whole thing, brackets included.
   - {name} is swapped for her name automatically.
   - Run  npm run placeholders  to list everything still unwritten.
   - To jump straight to a scene while editing, add this to the address:
       ?scene=opening | beginning | lucia | wedding | garden | lanterns | finale
   ========================================================================== */

export default {
  name: 'Patty',
  from: '[Your name]', // signs the marriage certificate

  // Reading speed. 1 is normal, 1.2 gives her 20% longer on every line.
  pace: 1,

  music: {
    volume: 0.7, // 0 to 1
    // The soundtrack is generated live, so nothing has to download.
    // To use a real song for a section, put the file in public/music and write
    // its path here, e.g. finale: 'music/our-song.mp3'.
    // If a file can't load, the generated music plays instead.
    tracks: {
      wonder: null, // opening + beginning
      sneaky: null, // Lucia
      wedding: null, // plastic ring
      garden: null, // her world
      quiet: null, // lanterns
      finale: null, // the letter
    },
  },

  opening: {
    line: 'Since you didn’t want a gift, I made you this.',
    button: 'Enter',
  },

  // ---------------------------------------------------------------- CHAPTER 1
  beginning: {
    dark: 'Oh. It’s still dark in here.',
    moonHint: 'Lift the moon.',
    lit: 'There we go.',
    explore: 'Nobody has been here before you.',
    island: 'Someone left the lights on for you.',
    boat: 'This boat is carrying one secret. It has been told not to say anything.',
    whale: 'That’s just the whale. She does that.',
    door: 'And that door was not there a minute ago.',
    doorSign: 'Legal Dept.',
  },

  // ----------------------------------------------------- CHAPTER 2A: LUCIA
  lucia: {
    interruption: ['Before this gets romantic,', 'we need to talk about Lucia.'],
    folder: {
      stamp: 'Top secret',
      number: 'Case No. 006',
      title: 'The Lucia Situation',
      note: 'Alleged girlfriend. Alleged criminal. Allegedly “just a game.”',
      open: 'Open the file',
    },
    photo: {
      label: 'Exhibit A',
      title: 'The other woman',
      button: 'Enhance',
      // One caption for each time she presses Enhance.
      captions: [
        'Our only photo of the suspect. Taken by a professional.',
        'A woman. Or a lamp.',
        'Definitely not a lamp.',
        'Ma’am, she has a health bar.',
      ],
      next: 'I’ve seen enough',
    },
    polygraph: {
      label: 'Exhibit B',
      title: 'The accused takes a lie detector',
      idle: 'Tap a question. Watch the needle.',
      // calm: true = truth (flat line). calm: false = the machine loses its mind.
      questions: [
        { ask: 'Do you know Lucia?', answer: '“Who? Never heard of her.”', result: 'The machine is smoking.', calm: false },
        { ask: 'Was it just for the storyline?', answer: '“I play it for the plot.”', result: 'The machine has asked for a lawyer.', calm: false },
        { ask: 'Is {name} prettier?', answer: '“Obviously.”', result: 'Not even a flicker. Truth.', calm: true },
      ],
      next: 'Noted',
    },
    statement: {
      label: 'Exhibit C',
      title: 'We contacted Lucia for comment',
      intro: 'Her full statement about the relationship:',
      hint: 'Tap to declassify',
      reveal: '“Who?”',
      after: 'Devastating.',
      next: 'To the verdict',
    },
    verdict: {
      title: 'Judge {name}, your ruling?',
      options: ['Guilty', 'Guilty, but cute'],
      stamp: 'Guilty',
      sentence: ['The sentence is marriage.', 'Effective immediately. To {name}.', 'The court has provided a ring.', 'The court had a very small budget.'],
    },
  },

  // --------------------------------------------- CHAPTER 2B: THE PLASTIC RING
  wedding: {
    boxHint: 'Go on. Open it.',
    gasp: 'It’s breathtaking.',
    specs: [
      ['Carats', 'zero'],
      ['Material', 'premium plastic'],
      ['Worth', 'don’t ask'],
    ],
    toCeremony: 'Proceed to the ceremony',
    officiant: [
      'Dearly beloved, and also the snail.',
      'We are here because someone found a plastic ring and got carried away.',
    ],
    question: '{name}, do you take this ring, knowing it could snap at any moment?',
    yes: 'I do',
    doubt: 'Is it real?',
    doubtReply: 'It is really plastic. I’ll ask again.',
    pronounced: 'Then by the power vested in me, a pigeon: married.',
    certificate: {
      title: 'Certificate of Marriage',
      body: 'This certifies that {name} accepted a plastic ring, in front of a pigeon, of her own free will.',
      sign: 'Sign with your finger',
      button: 'Make it official',
      fineprint: 'No refunds. No exchanges. No Lucias.',
      seal: 'Pigeon approved',
    },
    // The turn from funny to sweet.
    sweet: ['They say plastic takes 450 years to fall apart.', 'Good.', 'That’s almost long enough.'],
  },

  // -------------------------------------------- CHAPTER 3: A WORLD MADE FOR HER
  garden: {
    intro: 'This part is all yours.',
    hint: 'Drag to look around. Touch what glows.',
    enough: 'Look up',
    // One message for each thing hidden in the garden.
    finds: {
      flower: '[Something small she does that you love]',
      cat: 'He lives here. He pays no rent. He has never liked anyone until now.',
      jar: 'Ya amar, [a compliment only she would understand]',
      star: '[The first thing you noticed about her]',
      house: 'The people who live here are very small. They’ve heard all about you.',
      lily: '[Something funny she says all the time]',
      crane: 'Ya rouhi, [something romantic, one sentence]',
    },
    sky: 'Every light you found was already yours.',
  },

  // --------------------------------------------- CHAPTER 4: THE HEARTFELT MOMENT
  lanterns: {
    intro: 'Stay here a minute.',
    hint: 'Hold to light it',
    // One lantern each. Three to five works best.
    memories: [
      '[A memory: a small, ordinary moment with her you still think about]',
      '[Something she did for you that she probably forgot]',
      '[What feels different about your days since her]',
      '[Something you love about her and have never said out loud]',
    ],
    outro: '[One line that leads into the letter]',
  },

  // ---------------------------------------------------------- CHAPTER 5: FINALE
  finale: {
    // The letter. One sentence per line, shown one at a time. Add or remove freely.
    letter: [
      'Ya albi,',
      '[Letter, sentence 1: start simply]',
      '[Letter, sentence 2: something true about how you two began]',
      '[Letter, sentence 3: what you see in her that others might miss]',
      '[Letter, sentence 4: how she makes you feel]',
      '[Letter, sentence 5: something you want to thank her for]',
      '[Letter, sentence 6: something you promise her]',
      '[Letter, sentence 7: the thing you most want her to know]',
    ],
    last: '[The last line she reads, under her name]',
  },

  ui: { musicOn: 'Turn music off', musicOff: 'Turn music on' },
};
