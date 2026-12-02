import { holdUndecidedOpening, remarkRayChat } from '../remarkRayChat';

/**
 * remarkRayChat runs on the Markdown tree (mdast). Jest can't load the ESM-only parser, so the
 * trees are built by hand here; the parsed path is covered in RayChatOutput.test.stories.tsx.
 */
type Node = {
  type: string;
  value?: string;
  depth?: number;
  children?: Node[];
  data?: { hProperties?: Record<string, unknown> };
};

const text = (value: string): Node => ({ type: 'text', value });
const strong = (...children: Node[]): Node => ({ type: 'strong', children });
const paragraph = (...children: Node[]): Node => ({ type: 'paragraph', children });
const heading = (depth: number, ...children: Node[]): Node => ({
  type: 'heading',
  depth,
  children,
});
const list = (): Node => ({ type: 'list', children: [] });
const code = (value: string): Node => ({ type: 'code', value });
const divider = (): Node => ({ type: 'thematicBreak' });
const lineBreak = (): Node => ({ type: 'break' });

const runWith = (options: Parameters<typeof remarkRayChat>[0], ...children: Node[]): Node[] => {
  const tree: Node = { type: 'root', children };
  remarkRayChat(options)(tree);
  return tree.children ?? [];
};
const run = (...children: Node[]): Node[] => runWith(undefined, ...children);

const gaps = (blocks: Node[]): unknown[] =>
  blocks.map((block) => block.data?.hProperties?.dataRayChatGap);
const leads = (blocks: Node[]): unknown[] =>
  blocks.map((block) => block.data?.hProperties?.dataRayChatLead === true);
const types = (blocks: Node[]): string[] => blocks.map((block) => block.type);

describe('remarkRayChat', () => {
  it('gives each block its gap: 24 before a section, 12 under a title, 16 otherwise', () => {
    const blocks = run(
      paragraph(text('Costs are mostly FX and tax.')),
      heading(3, text('First')),
      paragraph(text('For a resident')),
      list(),
      code('npm i'),
      heading(3, text('Second')),
      list(),
    );
    expect(gaps(blocks)).toEqual([undefined, '24', '12', '16', '16', '24', '12']);
  });

  it('makes the opening paragraph the main title, whatever follows it', () => {
    expect(leads(run(paragraph(text('The answer.')), heading(3, text('First'))))).toEqual([
      true,
      false,
    ]);
    const twoParagraphs = run(
      paragraph(text('No paid orders.')),
      paragraph(text('Try another date.')),
    );
    expect(leads(twoParagraphs)).toEqual([true, false]);
    expect(gaps(twoParagraphs)).toEqual([undefined, '16']);
  });

  it('makes a short reply the main title from its first word, so streaming never restyles it', () => {
    expect(leads(run(paragraph(text('No'))))).toEqual([true]);
    expect(leads(run(paragraph(text('No paid orders.'))))).toEqual([true]);
  });

  it('keeps an opening paragraph that starts in bold as bold body text', () => {
    // closed bold, alone or leading a sentence
    expect(leads(run(paragraph(strong(text('Important nuance:')))))).toEqual([false]);
    expect(leads(run(paragraph(strong(text('No paid orders')), text(' were found.'))))).toEqual([
      false,
    ]);
    // bold still streaming in: its ** hasn't closed yet, so it's still literal text
    expect(leads(run(paragraph(text('**Important'))))).toEqual([false]);
  });

  describe('a progress line ("Fetching your … details") at the opening', () => {
    it('stays body text, and the paragraph after it is the main title', () => {
      const blocks = run(
        paragraph(text('Fetching your Payments details from the server\nNo paid orders.')),
        paragraph(text('Want me to check another date?')),
      );
      expect(leads(blocks)).toEqual([false, true, false]);
      expect(gaps(blocks)).toEqual([undefined, '12', '16']);
    });

    it('skips "Fetched …" lines and several in a row', () => {
      const blocks = run(
        paragraph(text('Fetching your payments…\nFetched your settlements')),
        paragraph(text('Both are on time.')),
      );
      expect(leads(blocks)).toEqual([false, false, true]);
    });

    it('is judged by its whole first word', () => {
      expect(leads(run(paragraph(text('Fetching'))))).toEqual([false]);
      expect(leads(run(paragraph(text('Fetching your'))))).toEqual([false]);
      expect(leads(run(paragraph(text('Fetching… your details'))))).toEqual([false]);
    });

    it('only counts a whole progress word, so other replies keep their title', () => {
      expect(leads(run(paragraph(text('Fees are 2% a payment.'))))).toEqual([true]);
      expect(leads(run(paragraph(text('Fetch the report from Settings.'))))).toEqual([true]);
      expect(leads(run(paragraph(text('Fetchingly'))))).toEqual([true]);
    });

    it('leaves no main title when a title follows it', () => {
      const blocks = run(paragraph(text('Fetching your details')), heading(3, text('First')));
      expect(leads(blocks)).toEqual([false, false]);
    });
  });

  describe('the main title is the opening paragraph’s first sentence', () => {
    const titleAndRest = (...children: Node[]): unknown[] =>
      run(paragraph(...children)).map((block) =>
        (block.children ?? []).map((child) => child.value ?? child.type).join(''),
      );

    it('carries the rest on as a body paragraph, 12 below like a next line', () => {
      const blocks = run(
        paragraph(text('Costs are FX and tax. Brokerage is small. It varies.')),
        heading(3, text('First')),
      );
      expect(types(blocks)).toEqual(['paragraph', 'paragraph', 'heading']);
      expect(leads(blocks)).toEqual([true, false, false]);
      expect(gaps(blocks)).toEqual([undefined, '12', '24']);
      // the title keeps the space after its stop, so its text never changes as the rest arrives
      expect(blocks[0].children).toEqual([text('Costs are FX and tax. ')]);
      expect(blocks[1].children).toEqual([text('Brokerage is small. It varies.')]);
    });

    it('splits only once the next sentence starts, so the title never changes while streaming', () => {
      expect(titleAndRest(text('Costs are FX and tax.'))).toEqual(['Costs are FX and tax.']);
      expect(titleAndRest(text('Costs are FX and tax. '))).toEqual(['Costs are FX and tax. ']);
      expect(titleAndRest(text('Costs are FX and tax. B'))).toEqual([
        'Costs are FX and tax. ',
        'B',
      ]);
    });

    it('ends a sentence at ? and !, and after a closing quote', () => {
      expect(titleAndRest(text('Done! It is on its way.'))).toEqual([
        'Done! ',
        'It is on its way.',
      ]);
      expect(titleAndRest(text('Want a refund? Here is how.'))).toEqual([
        'Want a refund? ',
        'Here is how.',
      ]);
      expect(titleAndRest(text('It says "paid." Then it settles.'))).toEqual([
        'It says "paid." ',
        'Then it settles.',
      ]);
    });

    it('does not end a sentence at a decimal, an amount, or a lowercase word', () => {
      expect(titleAndRest(text('FX costs about 4.5% here.'))).toEqual([
        'FX costs about 4.5% here.',
      ]);
      expect(titleAndRest(text('Above ₹1.2L a year, TCS applies.'))).toEqual([
        'Above ₹1.2L a year, TCS applies.',
      ]);
      expect(titleAndRest(text('It takes approx. two days.'))).toEqual([
        'It takes approx. two days.',
      ]);
    });

    it('does not end a sentence at a dotted abbreviation or a short form', () => {
      expect(titleAndRest(text('Buy U.S. Treasury bills directly. Fees vary.'))).toEqual([
        'Buy U.S. Treasury bills directly. ',
        'Fees vary.',
      ]);
      expect(titleAndRest(text('Use a broker, e.g. Zerodha or Groww. Fees vary.'))).toEqual([
        'Use a broker, e.g. Zerodha or Groww. ',
        'Fees vary.',
      ]);
      expect(titleAndRest(text('One route, i.e. LRS, is open. Fees vary.'))).toEqual([
        'One route, i.e. LRS, is open. ',
        'Fees vary.',
      ]);
      expect(titleAndRest(text('You pay Rs. 500 a year. Fees vary.'))).toEqual([
        'You pay Rs. 500 a year. ',
        'Fees vary.',
      ]);
      expect(titleAndRest(text('Zerodha vs. Groww is close. Fees vary.'))).toEqual([
        'Zerodha vs. Groww is close. ',
        'Fees vary.',
      ]);
      // an amount at the end of a sentence still ends it
      expect(titleAndRest(text('Above ₹1.2L. Then TCS applies.'))).toEqual([
        'Above ₹1.2L. ',
        'Then TCS applies.',
      ]);
    });

    it('treats "No." as short for number only before a number; a bare "No." ends the sentence', () => {
      expect(titleAndRest(text('Order No. 5 failed. Retry it.'))).toEqual([
        'Order No. 5 failed. ',
        'Retry it.',
      ]);
      expect(titleAndRest(text('Order No. #5 failed. Retry it.'))).toEqual([
        'Order No. #5 failed. ',
        'Retry it.',
      ]);
      expect(titleAndRest(text('No. Your payment failed. Retry it.'))).toEqual([
        'No. ',
        'Your payment failed. Retry it.',
      ]);
      expect(titleAndRest(text('It was paid. No. 5 failed.'))).toEqual([
        'It was paid. ',
        'No. 5 failed.',
      ]);
    });

    it('splits around bold, links and code, but never inside them', () => {
      expect(
        titleAndRest(text('You paid '), strong(text('₹500')), text('. Then '), strong(text('₹9'))),
      ).toEqual(['You paid strong. ', 'Then strong']);
      expect(titleAndRest(text('See '), strong(text('Done. Next')), text(' here'))).toEqual([
        'See strong here',
      ]);
    });

    it('splits only the main title: not later paragraphs, a bold opening, or a later GenUI part', () => {
      expect(types(run(heading(3, text('A')), paragraph(text('One. Two.'))))).toEqual([
        'heading',
        'paragraph',
      ]);
      expect(types(run(paragraph(strong(text('Note:')), text(' One. Two.'))))).toEqual([
        'paragraph',
      ]);
      expect(types(runWith({ hasMainTitle: false }, paragraph(text('One. Two.'))))).toEqual([
        'paragraph',
      ]);
    });

    it('splits the title after a progress line too', () => {
      const blocks = run(paragraph(text('Fetching your details\nNo orders. Try 22 Sep.')));
      expect(leads(blocks)).toEqual([false, true, false]);
      expect(gaps(blocks)).toEqual([undefined, '12', '12']);
    });
  });

  describe('holdUndecidedOpening holds back an opening first word that could still change', () => {
    it('holds part of a progress word, which could be a progress line or the answer', () => {
      expect(['F', 'Fe', 'Fet', 'Fetch', 'fetchin', 'Fetche'].map(holdUndecidedOpening)).toEqual([
        '',
        '',
        '',
        '',
        '',
        '',
      ]);
    });

    it('holds a lone marker, which could still open bold, a list or plain text', () => {
      expect(['*', '_', '-', '+', '  *'].map(holdUndecidedOpening)).toEqual(['', '', '', '', '']);
    });

    it('shows the word once it is decided: whole, followed by a space or punctuation, or ruled out', () => {
      expect(
        ['Fetching', 'Fetched', 'Fetch ', 'Fetch,', 'Fees', 'No', 'Yes', '42', '**', '*Note'].map(
          holdUndecidedOpening,
        ),
      ).toEqual([
        'Fetching',
        'Fetched',
        'Fetch ',
        'Fetch,',
        'Fees',
        'No',
        'Yes',
        '42',
        '**',
        '*Note',
      ]);
    });

    it('holds the answer’s first word after progress lines, which is the opening', () => {
      expect(holdUndecidedOpening('Fetching your details\nF')).toBe('Fetching your details\n');
      expect(holdUndecidedOpening('Fetching your details\n\nFetched them\n*')).toBe(
        'Fetching your details\n\nFetched them\n',
      );
      expect(holdUndecidedOpening('Fetching your details\nNo')).toBe('Fetching your details\nNo');
    });

    it('leaves any later line alone: only the opening decides the main title', () => {
      expect(holdUndecidedOpening('Your payouts are on time.\n\nF')).toBe(
        'Your payouts are on time.\n\nF',
      );
      expect(holdUndecidedOpening('No orders.\n*')).toBe('No orders.\n*');
      expect(holdUndecidedOpening('Fet ')).toBe('Fet ');
      expect(holdUndecidedOpening('')).toBe('');
    });
  });

  it('parses in every browser: no regex lookbehind, which Safari before 16.4 cannot load', () => {
    // eslint-disable-next-line @typescript-eslint/no-var-requires, import/no-extraneous-dependencies
    const source: string = require('fs').readFileSync(require.resolve('../remarkRayChat'), 'utf8');
    expect(source).not.toMatch(/\(\?<[!=]/);
  });

  it('has no main title when the reply opens with something other than a paragraph', () => {
    expect(leads(run(list(), paragraph(text('After.'))))).toEqual([false, false]);
  });

  it('has no main title when told so (a later TEXT in a GenUI reply)', () => {
    const blocks = runWith({ hasMainTitle: false }, paragraph(text('More')), heading(3, text('F')));
    expect(leads(blocks)).toEqual([false, false]);
  });

  it('has no main title when the reply opens with a title', () => {
    expect(leads(run(heading(3, text('First')), paragraph(text('Body'))))).toEqual([false, false]);
  });

  it('keeps a bold line on its own as bold body text, as Figma draws it', () => {
    const blocks = run(
      paragraph(text('Intro.')),
      paragraph(strong(text('Important nuance:'))),
      paragraph(text('You can remit.')),
    );
    expect(types(blocks)).toEqual(['paragraph', 'paragraph', 'paragraph']);
    expect(blocks[1].children).toEqual([strong(text('Important nuance:'))]);
    expect(gaps(blocks)).toEqual([undefined, '16', '16']);
  });

  it('keeps bold inside a sentence as bold', () => {
    const blocks = run(paragraph(text('For a '), strong(text('resident')), text(' buyer')));
    expect(types(blocks)).toEqual(['paragraph']);
  });

  it('starts a new paragraph at each line break', () => {
    const blocks = run(
      paragraph(
        text('For a '),
        strong(text('resident')),
        text('\nbuy directly.'),
        lineBreak(),
        text('Then'),
      ),
    );
    expect(types(blocks)).toEqual(['paragraph', 'paragraph', 'paragraph']);
    expect(blocks[0].children).toEqual([text('For a '), strong(text('resident'))]);
    expect(blocks[1].children).toEqual([text('buy directly.')]);
    // Figma sets lines of one paragraph 11 apart; 12 is Blade's nearest (separate blocks are 16)
    expect(gaps(blocks)).toEqual([undefined, '12', '12']);
  });

  it('keeps 16 between paragraphs that were apart to begin with', () => {
    const blocks = run(paragraph(text('One\nTwo')), paragraph(text('Three')));
    expect(gaps(blocks)).toEqual([undefined, '12', '16']);
  });

  it('keeps a bold line split off by a line break as a paragraph', () => {
    const blocks = run(paragraph(strong(text('Fees')), text('\nTwo kinds.')));
    expect(types(blocks)).toEqual(['paragraph', 'paragraph']);
    expect(gaps(blocks)).toEqual([undefined, '12']);
  });

  it('removes a divider and opens a section after it', () => {
    const blocks = run(paragraph(text('One')), divider(), paragraph(text('Two')));
    expect(types(blocks)).toEqual(['paragraph', 'paragraph']);
    expect(gaps(blocks)).toEqual([undefined, '24']);
  });

  it('ignores a divider before anything is drawn', () => {
    const blocks = run(divider(), paragraph(text('One')), paragraph(text('Two')));
    expect(gaps(blocks)).toEqual([undefined, '16']);
  });

  it('skips blocks that draw nothing when giving gaps', () => {
    const blocks = run(
      { type: 'html', value: '<div>' },
      paragraph(text('One')),
      { type: 'definition' },
      paragraph(text('Two')),
    );
    expect(types(blocks)).toEqual(['html', 'paragraph', 'definition', 'paragraph']);
    expect(gaps(blocks)).toEqual([undefined, undefined, undefined, '16']);
  });

  it('keeps properties a block already has', () => {
    const block = paragraph(text('Two'));
    block.data = { hProperties: { id: 'keep' } };
    const blocks = run(paragraph(text('One')), block);
    expect(blocks[1].data?.hProperties).toEqual({ id: 'keep', dataRayChatGap: '16' });
  });
});
