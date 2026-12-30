## Component Name

RayChatOutput

## Description

RayChatOutput draws RAY's chat text: the words an AI assistant writes outside the cards (answers, questions back, "nothing found", lead-ins to a card). It takes one message as Markdown and draws it the way RAY's chat looks. The first sentence of its opening paragraph, the answer, is the main title from its first word, short replies included; the rest of that paragraph carries on as body text. Then come titles, body text, lists, inline IDs and code. Nothing a streaming reply has drawn is ever restyled. `rayChatOutputGenUI` makes GenUI draw its `TEXT` this way, while GenUI's cards and tables stay its own.

## Important Constraints

- The children must be a Markdown **string**: one chat message.
- RAY's text is tidied before it's drawn. Its `{"assistant_reply": "…"}` JSON wrapper is unwrapped (also while it streams), a literal `\n` becomes a line break, and emoji are left out. Code is left as written.
- How each part is drawn:
  - The main title is the opening paragraph's first sentence. A dot in a decimal (`4.5`), an amount (`₹1.2L`) or an abbreviation (`U.S.`, `e.g.`, `Rs.`) doesn't end it.
  - An opening that starts in bold stays bold body text. So does RAY's "Fetching your … details" or "Fetched …" progress line, and the paragraph after it is the main title.
  - While the opening's first word streams in, a part that could still change how it's drawn (`Fet`, which could become "Fetching", or a lone `*`) waits until it's decided, a moment later. Nothing a streaming reply has drawn restyles.
  - Every heading level is drawn as the one title style. A **bold** line on its own stays bold body text.
  - In GenUI (`rayChatOutputGenUI`), a reply has no main title: its opening is body text, and only the headings RAY writes are drawn as titles.
  - Italic is drawn as plain text.
  - A `---` divider draws no line; the block after it starts 24px lower.
  - Raw HTML is left out, and an image is drawn as its alt text.
  - Links are Blade's `Link`, and code blocks are GenUI's (language and copy button), as in GenUI's `TEXT`. Long code lines wrap.
- RAY's text is always tidied, by design: its JSON wrapper, a literal `\n`, emoji. Tables are drawn as cards, so the chat doesn't parse them; a Markdown table in the text becomes aligned plain text in the body font, with tabular figures and no copy button. Strikethrough and task lists (GFM) aren't parsed either.
- It draws the chat's own typography, not GenUI's `TEXT`; stock GenUI keeps its `TEXT` unless an app passes `rayChatOutputGenUI`.
- Its width is the container's: put it in the chat column.
- Web only. On React Native it throws.

## TypeScript Types

```typescript
type RayChatOutputProps = {
  /**
   * RAY's reply: one chat message, in Markdown. Empty or left out while a stream hasn't started.
   * It's tidied before it's drawn: RAY's JSON wrapper is unwrapped (also while it streams),
   * a literal `\n` becomes a line break, and emoji are left out.
   */
  children?: string;
  testID?: string;
} & StyledPropsBlade &
  DataAnalyticsAttribute;
```

`rayChatOutputGenUI` is a GenUI component definition: pass it as `TEXT` in `GenUIProvider`'s `config.components`.

## Usage Guidelines

- Use it for an AI assistant's chat text in RAY-styled chats. For the user's own messages use `ChatMessage` with `senderType="self"`.
- **Not for** general Markdown or another assistant's replies: it strips emoji, rewrites Markdown tables as aligned text and unwraps RAY's JSON wrapper. Use GenUI's `TEXT` there.
- **In `RazorSenseChat`:** show `RazorSenseThinking` where the reply will go while the answer is worked out, then the reply in its place, drawn by `RayChatOutput`.
- **Type** (all Blade tokens):
  - Main title and titles: TASA Orbiter 500, 20/26, `surface.text.gray.normal`.
  - Body: Inter 400, 14/24, −1.3%, `surface.text.gray.subtle`.
  - Lists: 14/26.
  - Bold: `gray.normal`, 600 in light and 700 in dark.
- **Gaps:** 12px under a title and between a paragraph's lines, 16px between blocks, 24px before a section.
- **With GenUI:** pass `rayChatOutputGenUI` as the `TEXT` component. GenUI puts 16px between text and a card (24px from a card to the next section), and keeps its word fade while `isAnimating` is on.

## Example

```tsx
import React from 'react';
import {
  Box,
  ChatInput,
  ChatMessage,
  RayChatOutput,
  RazorSenseBottomWave,
  RazorSenseChat,
  RazorSenseThinking,
  GenUIProvider,
  GenUISchemaRenderer,
  rayChatOutputGenUI,
} from '@razorpay/blade/components';

const reply = `Your payouts for September are on time.

### Settled this week
Two settlements reached your bank: **₹48,200** on 23 Sep and **₹12,900** on 24 Sep.

- Ask about any payment ID, like \`pay_29QQoUBi66xm2f\`, to see where it is.`;

export const RayAnswer = () => (
  <Box maxWidth="752px" display="flex" flexDirection="column" gap="spacing.7">
    <Box alignSelf="flex-end">
      <ChatMessage senderType="self">Are my payouts on time?</ChatMessage>
    </Box>
    <RayChatOutput>{reply}</RayChatOutput>
  </Box>
);

// In RAY's assistant chat: the thinking label while waiting, then the reply in its place
export const RayChat = ({ question, reply, isWaitingForAnswer }) => (
  <Box height="100vh">
    <RazorSenseChat>
      <Box display="flex" flexDirection="column" height="100%" maxWidth="752px" marginX="auto">
        <Box flex="1" overflowY="auto" display="flex" flexDirection="column" gap="spacing.7">
          <Box alignSelf="flex-end">
            <ChatMessage senderType="self">{question}</ChatMessage>
          </Box>
          {isWaitingForAnswer ? (
            <RazorSenseThinking>Looking up your settlements…</RazorSenseThinking>
          ) : (
            <RayChatOutput>{reply}</RayChatOutput>
          )}
        </Box>
        <RazorSenseBottomWave>
          <ChatInput placeholder="Ask anything..." />
        </RazorSenseBottomWave>
      </Box>
    </RazorSenseChat>
  </Box>
);

// RAY's GenUI replies: TEXT drawn by the chat rules, cards stay GenUI's
export const RayGenUIAnswer = ({ components, isStreaming }) => (
  <GenUIProvider config={{ components: { TEXT: rayChatOutputGenUI } }}>
    <GenUISchemaRenderer components={components} isAnimating={isStreaming} />
  </GenUIProvider>
);
```
