# RayChatOutput Decisions

RayChatOutput draws RAY's chat text: the words outside the cards. The cards follow their own design system (GenUI's CARD, TABLE and the rest).

- [Design](#design)
- [API](#api)
- [How it's built](#how-its-built)
- [Left out on purpose](#left-out-on-purpose)

## Design

[Figma: Agentic Dashboard, light and dark](https://www.figma.com/design/zDA6HofksN59UPR8Kkt4vU/Agentic-Dashboard?node-id=2947-31563)

The owner picked these values on 24 Nov 2026. They are all Blade tokens; the Figma frame's off-scale 22px title and 22px body line height were moved onto the scale.

| Part               | Style                                                                                                                                        |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Main title, titles | TASA Orbiter 500, 20/26 (`size[400]` / `lineHeights[400]`), `surface.text.gray.normal`                                                       |
| Body               | Inter 400, 14/24 (`size[100]` / `lineHeights[200]`), −1.3% (`letterSpacings[50]`), `surface.text.gray.subtle`                                |
| Lists              | 14/26 (`lineHeights[400]`)                                                                                                                   |
| Bold               | `surface.text.gray.normal`, 600 in light and 700 in dark (as in Figma)                                                                       |
| Gaps               | 12 under a title and between a paragraph's lines (`spacing.4`; Figma 11), 16 between blocks (`spacing.5`), 24 before a section (`spacing.7`) |

## API

```tsx
<RayChatOutput>{markdown}</RayChatOutput>

<GenUIProvider config={{ components: { TEXT: rayChatOutputGenUI } }}>
  <GenUISchemaRenderer components={reply} isAnimating={isStreaming} />
</GenUIProvider>
```

- **Children are the Markdown string.** No other props: there are no variants, sizes or colours to pick. testID, analytics attributes and styled props work as in every Blade component.
- **`rayChatOutputGenUI` instead of a change to GenUI.** GenUI already lets an app replace a component type, so RAY's app opts in with one line, and other GenUI users see no change. It keeps GenUI's streaming word fade. GenUI's spacing puts 16 between TEXT and a card, so the card reads as part of the same answer (Anupam and Saurav, 16 Dec, for every GenUI app), and 24 from a card to the next section.
- **RAY's cleaning is always on, by design.** RayChatOutput is RAY's component, so tidying what RAY writes is part of its job, not an option. There's no prop to turn it off. `cleanRayText` does four things, and leaves code as written:
  - unwraps RAY's `{"assistant_reply": …}` JSON wrapper, even mid-stream;
  - turns a literal `\n` into a line break;
  - drops emoji (the owner: "NO EMOJIS EVER");
  - turns a Markdown table into an aligned plain-text block.
- **It differs from GenUI's TEXT on purpose.** It draws the chat typography the owner picked:

  - one title size, TASA 20/26, for the main title and every heading level;
  - body 14/24 and lists 14/26 with a 20 indent;
  - inline IDs and code in Inter on a light tint;
  - bold-only lines as bold body text;
  - italic and quotes plain, and no divider line.

  GenUI's TEXT keeps Blade's general Markdown look. Only apps that pass `rayChatOutputGenUI` as GenUI's TEXT get RayChatOutput's look; stock GenUI keeps its TEXT. Links (Blade's Link) and code blocks (GenUI's, with copy) are shared.

## How it's built

```
markdown ─▶ cleanRayText ─▶ react-markdown (remark-parse ─▶ remarkRayChat ─▶ hast ─▶ [word fade]) ─▶ elements
            wrapper · \n · emoji      line breaks · main title (first sentence) · divider → gap · data-ray-chat-gap
```

- **`cleanRayText`** tidies what RAY writes. It unwraps the `{"assistant_reply": …}` wrapper (even mid-stream), turns a literal `\n` into a line break, and drops emoji. Code is left as written.
- **`remarkRayChat`** applies the chat rules to the top-level blocks. Each gap lives on its block as `data-ray-chat-gap`, so one styled container maps it to a spacing token, and tests can read it without a layout engine.
- **Shared with GenUI's TEXT:** links are Blade's `Link`, and code blocks are GenUI's (language and copy button), from `GenUI/MarkdownCodeBlock.web.tsx`. That module was moved out of GenUIComponents unchanged apart from `letter-spacing: 0` (Anupam's #4149 adds it in place: a code block keeps zero letter spacing, so here it doesn't take the reply's −1.3%), so RayChatOutput itself doesn't import GenUIComponents. The GenUI adapter, `rayChatOutputGenUI`, does: it takes GenUI's `TextAnimationStyles` for the word fade. That only matters to apps that use GenUI anyway. The chat keeps its own rules for the rest:
  - headings and body: the picked typography;
  - lists: Figma's 14/26 and 20 indent (GenUI's are 14/20 with 12 between items);
  - inline code: Inter on a tint (GenUI's is 11px code font);
  - italic plain, quotes plain, and no divider line (the 24 gap does it).
    A Blade link is underlined on hover only, where the chat rule says underlined; Blade's behaviour wins, as with the other picked values.
- **Why not `Text` / `Heading`:** `Text` medium is 14/20 and has no line-height prop; the body is 14/24. One container styling plain Markdown elements keeps all three text styles in one place.
- **Tests:** Jest mocks react-markdown (it's ESM-only), so Jest covers `cleanRayText`, `remarkRayChat` on hand-built trees, and the wiring. `__tests__/RayChatOutput.test.stories.tsx` runs the full Markdown path in a browser and checks the computed sizes and gaps.

## Left out on purpose

- **Turn-level rules** need the whole turn, not one message, so they belong where the turn is assembled:
  - drop RAY's "Fetching your … details" lines once the card is in (until then, an opening one is body text, not the main title: see below);
  - keep only the first of two messages that say the same thing;
  - 16 between messages.
- **Tables** are drawn as cards (the owner: tables and cards are handled separately), so there's no `remark-gfm`. `cleanRayText` turns a Markdown table in RAY's text into a `ray-table` block: one row per line, cells split by tabs, and the columns' alignment after the block's name. RayChatOutput draws it as aligned plain text: a borderless table in the body font (Inter, which has ₹) with tabular figures and a bold header row. It's not a code block, so it has no copy button and no code font. It scrolls sideways only when it's too wide. Strikethrough and task lists aren't parsed either.
- **Nothing restyles while streaming.**
  - **Main title: always (the owner, 30 Nov: "always title").** The reply's opening paragraph is the main title (TASA 20/26, `gray.normal`) from its first word, whatever follows it, short replies included. This replaces two earlier choices:
    - 24 Nov, "short replies can be chill": the main title only when a title followed the paragraph.
    - The smooth grow: the paragraph streamed as body text and grew into the title, on a custom 320 ms curve, once a title arrived.
      Saurav asked why the text a reader is reading should change under them at all. After comparing five options, the owner picked this one: nothing is held back, nothing restyles, and no custom motion is needed.
  - **First sentence only (the owner, 30 Nov).** Only the opening paragraph's first sentence is the main title; the rest carries on as a body paragraph, 12 below, like a paragraph's next line. A seven-line opening at 20px read as a wall of headline. Text arrives in order, so the title stops growing where its sentence ends and the rest starts below it: nothing restyles. A sentence ends at `.`, `!` or `?` (and any closing quote), then a space, then a capital, a digit, `₹`, `$`, a quote or a bracket. So a decimal (`4.5`) or an amount (`₹1.2L`) never ends one, nor does a dot before a lowercase word. A dotted abbreviation (`U.S.`, `e.g.`, `i.e.`) and a few short forms (`Rs.`, `Mr.`, `Dr.`, `vs.`, `approx.`, `Pvt.`, `Ltd.`, `Inc.`) don't either. "No." is short for number only before one ("Order No. 5 failed"; a `#` never starts a sentence, so "No. #5" doesn't end one either). A bare "No. Your payment failed…" is an answer, so it ends the sentence (Saurav, 1 Dec). When the guard is wrong, the title just runs on to the next sentence end. Only text at the paragraph's top level is split, never inside bold or a link. The title keeps the space after its stop, so its text doesn't change when the rest arrives.
  - **Progress lines (the owner, 30 Nov: "skip it as title").** An opening line whose first word is "Fetching" or "Fetched" is RAY reporting progress, not the answer. It stays body text, and the paragraph after it is the main title. It's judged by its whole first word, so "Fees" or "Fetch the report" keep their title.
  - **The opening's first word waits until it's decided (Saurav, 1 Dec).** A model's tokens can split a word, so the opening's first word can arrive in parts. A part that could still change how the opening is drawn is held back until it's decided: whole (a space or punctuation after it) or ruled out. That covers a part of a progress word ("F", "Fet", "Fetch": a progress line, so body text, or the answer, so the title) and a lone `*`, `_`, `-` or `+` (bold, a list, or plain text). So title or body is decided once. The wait is one token, too short to see. Only those parts wait: a first word that can't change shows at once, so a one-word reply with no ending ("Yes", "42") isn't held back for good. This is `holdUndecidedOpening`, on the text before it's parsed, because a lone `*` is parsed as a list, not text. It runs only where the main title can be (the reply's first GenUI part). It replaces "a first word still streaming in counts from three letters", which still guessed and could restyle.
  - **Every rule** looks only at a block and the blocks before it, and the main title is decided at the opening paragraph's first word.
  - **Bold lines:** a bold line on its own stays bold body text, as Figma draws "Important nuance:". An opening paragraph that starts in bold is not the main title either. That's judged by its first characters, because while the bold streams in its `**` is still literal text, so "only bold" could only be known once it closed.
  - **Tables:** a table is a block from its first `|` row.
  - **GenUI: no main title (Anupam, 29 Dec).** Through `rayChatOutputGenUI`, the reply's opening is body text. Only the headings RAY writes are drawn as titles. RAY's replies in the Agentic Dashboard open with a full sentence, often a lead-in to a card, and at 20/26 it reads as a headline that says too much. This replaces "only the reply's first component can open with the main title". `RayChatOutput` on its own keeps its main title. With no title to decide, the opening's first word shows at once.
  - **The check:** `StreamsWithoutJumps` streams a reply word by word and checks that no drawn block ever changes its look. `ShortReplyIsTitleFromFirstWord` checks that a short reply is the main title from its first chunk. `BoldOpeningStaysBody` checks that a bold opening stays body text throughout. `ProgressLineStaysBody` checks that a "Fetching …" line is body text and the answer after it is the title. `LongOpeningTitlesFirstSentence` checks that the title ends after the first sentence, past "U.S.", "4.5%", "e.g." and "₹1.2L". `PartialFirstWordWaits` streams "F", "et", "ch", "ing" and checks that nothing is drawn until "Fetching" is whole, then the progress line is body text and the answer is the title. `LoneMarkerWaits` streams a lone `*` and checks that the opening is drawn once, as bold body text. All of these stream with nothing restyled. Markdown still changes inline text as it closes (`**bold**` turns bold). A later block can still change while its own syntax is half typed (a lone `-` is a list until it becomes `---`); only the opening, which decides the main title, waits.
- **Line breaks inside bold or links** stay as spaces. Only line breaks directly in a paragraph start a new one.
- **React Native:** not yet. It throws, like the other Spark components.
