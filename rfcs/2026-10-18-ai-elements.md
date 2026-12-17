---
Start Date: 18-10-2026
RFC PR: https://github.com/razorpay/blade/pull/4189
Blade Issue: (leave this empty if no issue yet)
---

# AI Elements <!-- omit in toc -->

### Table Of Contents <!-- omit in toc -->

- [Status](#status)
- [Summary](#summary)
- [Basic Example](#basic-example)
- [Motivation](#motivation)
- [Detailed Design](#detailed-design)
  - [What "parity" means](#what-parity-means)
  - [Decisions that need sign-off](#decisions-that-need-sign-off)
  - [Parity map](#parity-map)
  - [Phase 0: Foundations](#phase-0-foundations)
  - [Phase 1: Chat input](#phase-1-chat-input)
  - [Phase 2: Agent activity](#phase-2-agent-activity)
  - [Changes to existing components](#changes-to-existing-components)
  - [New icons](#new-icons)
  - [Left for the SDK layer](#left-for-the-sdk-layer)
  - [Definition of done for each component](#definition-of-done-for-each-component)
  - [Owned by the response team (reference)](#owned-by-the-response-team-reference)
- [Drawbacks/Constraints](#drawbacksconstraints)
- [Alternatives](#alternatives)
- [Adoption strategy](#adoption-strategy)
- [How do we educate people?](#how-do-we-educate-people)
- [Open Questions](#open-questions)
- [References](#references)

# Status

Updated 17 December 2026. Part of phase 1 shipped ahead of sign-off, because `ChatInput` was already a public component and the changes were additive. Everything else waits for sign-off on this RFC.

| Piece                                                                                   | State           | Where                                          |
| --------------------------------------------------------------------------------------- | --------------- | ---------------------------------------------- |
| `ChatInput` in the AI Elements look, with `status`, compact size, menus, voice          | Merged          | PR #4096                                       |
| `FileUploadItem` compact 32 px chip, used for `ChatInput` attachments                   | Merged, private | PR #4134, behind the private `_isCompact` prop |
| Icons: `TerminalIcon`, `FolderOpenIcon`, `ListTodoIcon`, `ListChecksIcon`, `WrenchIcon` | Merged          | React web and native; Svelte not yet           |
| `ChatInput` `tools` slot and a public `ChatInputButton`                                 | Not built       | Waits for `ModelSelector` (phase 1)            |
| `FileUploadItem` `queued`, `processing`, `previewSrc`, `actions`                        | Not built       | Phase 0                                        |
| Every other component in this RFC                                                       | Not built       | Phases 0 to 2                                  |
| Figma: all components except `ModelSelector` and `ContextUsage`                         | Designed        | AI Elements page in the Blade DSL file         |

Where `ChatInput` shipped differently from the first draft of this RFC, the [ChatInput section](#chatinput-extended) now describes what shipped and says what changed.

# Summary

Blade should offer the open-source AI Elements library ("upstream" in this RFC) for the two parts the AI Elements team owns: **the chat input**, and **how agent activity is shown** (tool calls, approvals, chain of thought, plans, tasks, queues and subagents). Both ship as real Blade components, with the same anatomy, states and capabilities as upstream. Any product team can then wire them to whichever AI backend they use. A Blade AI SDK (data hooks, streaming, approvals transport) can come later and sit on top of these components. It is out of scope here.

The answer itself (its text and markdown, sources, citations, message actions and the message layout) is owned by the response team. AI Elements uses their basic response template, and their pieces stay in this RFC only as [reference](#owned-by-the-response-team-reference).

Upstream AI Elements has 21 patterns built on 9 building blocks. Of those 30 items:

- 2 existing components are extended: `ChatInput` (Prompt Input) and `FileUploadItem` (Attachment).
- 18 new exports are added, in three phases: foundations, the chat input, and agent activity.
- 2 are left to product teams: Chat and Message Scroller. Blade doesn't ship a conversation container; teams build their own scroll area, with `EmptyState` for the empty chat.
- 7 belong to the response team and are reference only: Message (primitive and pattern), Bubble, Marker, Sources, Inline Citation and Checkpoint.
- 4 developer tools are dropped: File Tree, Terminal, Stack Trace and Test Results.

**The parity contract.** When upstream rebuilt Vercel's AI SDK Elements, it kept every AI SDK export name and prop as the API and changed only how things look. So this RFC uses:

- **AI SDK Elements props** as the capability checklist: every prop or part there has a Blade prop or slot here.
- **Upstream's rendering** as the visual reference: the same rows, icons per state, and open or closed behaviour, drawn with Blade tokens, type and icons.

# Basic Example

An assistant turn that thinks, calls a tool, asks for approval, and answers with sources. The answer and its sources come from the response team's template; this RFC owns the input and the activity above the answer.

```jsx
import {
  Box,
  ChatMessage,
  ChatMessageResponse,
  IconButton,
  ChatInput,
  ChatInputButton,
  ModelSelector,
  ChainOfThought,
  ChainOfThoughtStep,
  Trace,
  Tool,
  Questionnaire,
  Sources,
  SuggestionGroup,
  Suggestion,
  EmptyState,
  CopyIcon,
  RefreshIcon,
  ThumbsUpIcon,
  PaperclipIcon,
} from '@razorpay/blade/components';

<Box display="flex" flexDirection="column" height="100%">
  {/* The scroll area is the team's own; Blade doesn't ship a conversation container */}
  <Box flex={1} overflowY="auto">
    {messages.length === 0 ? <EmptyState title="Ask Ray anything about your payments" /> : null}
    <ChatMessage key="m1" senderType="self">
      Refund the failed payment for order 4512
    </ChatMessage>

    <ChatMessage
      key="m2"
      senderType="other"
      footerActions={
        <Box display="flex" gap="spacing.3">
          <IconButton icon={CopyIcon} accessibilityLabel="Copy" onClick={copyReply} isHighlighted />
          <IconButton icon={RefreshIcon} accessibilityLabel="Retry" onClick={retry} isHighlighted />
          <IconButton
            icon={ThumbsUpIcon}
            accessibilityLabel="Good response"
            isPressed={feedback === 'positive'}
            onClick={toggleGood}
            isHighlighted
          />
        </Box>
      }
    >
      <ChainOfThought duration={4}>
        <ChainOfThoughtStep kind="thought" title={thinkingText} />
      </ChainOfThought>

      <Trace title="Ran 2 tools">
        <Tool
          toolName="search_payments"
          state="output-available"
          input={{ order_id: '4512' }}
          output={{ id: 'pay_Qx81Lm2', amount: 249900, status: 'captured' }}
        />
        <Tool
          toolName="create_refund"
          state={refundPart.state}
          approval={refundPart.approval}
          input={refundPart.input}
        />
      </Trace>

      <ChatMessageResponse isStreaming={isStreaming}>{answerMarkdown}</ChatMessageResponse>
      <Sources sources={sources} />
    </ChatMessage>
  </Box>

  <SuggestionGroup>
    <Suggestion onClick={({ value }) => send(value)}>Show today's failed payments</Suggestion>
  </SuggestionGroup>

  {refundPart.state === 'approval-requested' && (
    <Questionnaire
      type="approval"
      approval={refundPart.approval}
      state={refundPart.state}
      title="Refund ₹2,499.00 to Priya Sharma?"
      parameters={[
        { label: 'Payment', value: 'pay_Qx81Lm2' },
        { label: 'Amount', value: '₹2,499.00' },
      ]}
      onApprove={({ approvalId }) => respond({ approvalId, isApproved: true })}
      onDeny={({ approvalId, reason }) => respond({ approvalId, isApproved: false, reason })}
    />
  )}

  <ChatInput
    status={chatStatus}
    onSubmit={send}
    onStop={stop}
    tools={
      <>
        <ChatInputButton
          icon={PaperclipIcon}
          accessibilityLabel="Attach files"
          onClick={pickFiles}
        />
        <ModelSelector
          label="Model"
          options={models}
          value={model}
          onChange={({ value }) => setModel(value)}
        />
      </>
    }
  />
</Box>;
```

# Motivation

- **Product teams need the full set, not a subset.** Teams building assistants pick from upstream's catalogue when they prototype. When Blade lacks a piece, they hand-build it (the suggestion list and feedback buttons in today's `ChatMessage` stories are examples), and each team's version looks different.
- **Upstream is now the reference.** In June 2026 upstream added chat building blocks (Message Scroller, Message, Bubble, Attachment, Marker) and rebuilt AI SDK Elements as 21 patterns on them. The AI SDK Elements site says it will be deprecated at the end of November 2026.
- **Components first, SDK later.** If every component takes plain data and emits plain callbacks, it works with the Vercel AI SDK, LangGraph, CopilotKit, or a Razorpay backend. A Blade SDK can then bind them later without changing their APIs.
- **Blade already has strong pieces to build on.** `ChatInput`, `ChatMessage` (with reasoning steps), `GenUI`'s markdown renderer and code block, `RollingText`'s shimmer, `DotLoader`, `TreeView`, `Popover`, `Dropdown`, `ProgressBar` and `EmptyState`.

# Detailed Design

## What "parity" means

1. **Same set, for what we own.** Every upstream AI Element and building block in the chat input and agent activity has a Blade counterpart. See the [Parity map](#parity-map).
2. **Same capabilities.** Every AI SDK Elements prop and sub-part maps to a Blade prop or slot. Each component below has a "Maps to" column. Blade may add props. It never offers less.
3. **Same anatomy and states.** Lines, icons per state, open and closed behaviour, and loading states follow upstream. Colour, type, spacing, motion and icons come from Blade. Running and done states use Blade's primary blue (the star, a spinning arc, done dots and the shimmer) instead of upstream's grey spinner.
4. **Blade naming conventions.** Every prop follows Blade's existing names:

   | Upstream / AI SDK              | Blade                                             |
   | ------------------------------ | ------------------------------------------------- |
   | `open`, `defaultOpen`          | `isExpanded`, `defaultIsExpanded`                 |
   | `onOpenChange(open)`           | `onExpandChange({ isExpanded })`                  |
   | `disabled`, `required`         | `isDisabled`, `isRequired`                        |
   | Callbacks with positional args | One object argument, e.g. `onClick({ value })`    |
   | `className`, `render`          | Blade styled props and slots                      |
   | `keepMounted`                  | `shouldUnmountWhenHidden` (inverse, as in `Move`) |
   | `variant="destructive"`        | `color="negative"`                                |
   | Sizes `xs`, `sm`, `default`    | `xsmall`, `small`, `medium`                       |

5. **No SDK logic inside components.** Components take plain data and call back. They never fetch (for example remote model logos), price tokens, read SDK message objects, or send approvals. Those go to the [SDK layer](#left-for-the-sdk-layer).
6. **Web and React Native.** Every component ships both.

## Decisions that need sign-off

**D1. Props-first API, not upstream's many small parts.** AI SDK Elements exports about 150 parts (for example `ToolHeader`, `ToolContent`, `ToolInput`, `ToolOutput`). Blade proposes about 40, each taking data as props with a few slots, the way `StepItem` and `Card` work. Every AI SDK part still maps to a Blade prop or slot, so wiring stays mechanical.

- Why: Blade consumers can't edit Blade's source the way teams edit upstream code they copy. Fewer, data-driven components keep visuals consistent and keep wiring to an SDK a one-to-one mapping of fields.
- Alternative: mirror every AI SDK export name. See [Alternatives](#alternatives).

**D2. Names follow AI SDK Elements, with three kinds of exceptions.**

- Blade already has the component: Prompt Input is `ChatInput`, Message is `ChatMessage`.
- Chat parts use the `Chat` prefix that Blade already uses (`ChatInput`, `ChatMessage`), for example `ChatMessageResponse`.
- The name is too generic for a design system export: Context is `ContextUsage` (avoids confusion with React context).
- Containers use Blade's `*Group` suffix where Blade already does: `Suggestions` is `SuggestionGroup`.
- Where Blade already ships the same thing, reuse it: upstream's Attachment is Blade's `FileUploadItem`.

**D3. Tool state uses the AI SDK's seven state strings as they are:** `input-streaming`, `input-available`, `approval-requested`, `approval-responded`, `output-available`, `output-error`, `output-denied`. They describe a tool call's lifecycle, not SDK internals, and the most common SDK can pass them straight through. Other backends map their states onto them. `Tool`, `Subagent` and the approval `Questionnaire` all use them.

**D4. `CodeBlock` ships without a general syntax highlighter in v1.** Shiki, which both upstream and AI SDK use, adds hundreds of kilobytes. v1 colours only JSON and ANSI terminal output with small built-in tokenisers, and renders other languages as plain monospace text. A pluggable highlighter is an [open question](#open-questions).

## Parity map

| Upstream item       | Kind      | AI SDK exports covered                                                                                                                  | Blade                                                                                               | Today                                      | Phase or owner |
| ------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------ | -------------- |
| Trace               | Primitive | (none; upstream only)                                                                                                                   | `Trace`, `TraceItem`                                                                                | Ships inside `ChatMessage` (reused)        | 0              |
| Shimmer             | Primitive | `Shimmer`                                                                                                                               | `ChatMessage` `isLoading` + `loadingText` (reused; no new component)                                | Ships                                      | 0              |
| Code Block          | Primitive | `CodeBlock` and 12 parts                                                                                                                | `CodeBlock`                                                                                         | Private in `GenUI`                         | 0              |
| Marker              | Primitive | (none; upstream only)                                                                                                                   | `Marker`                                                                                            | Missing                                    | Response team  |
| Attachment          | Primitive | `Attachments`, `Attachment` and 7 parts                                                                                                 | `FileUploadItem` (extended; no new component)                                                       | Ships; compact chip in `ChatInput` (#4134) | 0              |
| Message Scroller    | Primitive | (none; upstream only)                                                                                                                   | None. Teams build their own scroll area                                                             | Missing                                    | Not offered    |
| Message (primitive) | Primitive | (none; upstream only)                                                                                                                   | `ChatMessage` (extended), `ChatMessageGroup`                                                        | Partial                                    | Response team  |
| Bubble              | Primitive | (none; upstream only)                                                                                                                   | `ChatMessage` bubble styles                                                                         | Partial                                    | Response team  |
| Chat                | Pattern   | `Conversation`, `ConversationContent`, `ConversationEmptyState`, `ConversationScrollButton`                                             | None. Teams build their own scroll area, with `EmptyState` for the empty chat                       | Missing                                    | Not offered    |
| Message             | Pattern   | `Message`, `MessageContent`, `MessageResponse`, `MessageActions`, `MessageAction`, `MessageToolbar`, `MessageBranch` and 5 branch parts | `ChatMessage`, `ChatMessageResponse`, `IconButton` (reused in `footerActions`), `ChatMessageBranch` | Partial                                    | Response team  |
| Prompt Input        | Pattern   | `PromptInput` and about 30 parts and hooks                                                                                              | `ChatInput` (extended), `ChatInputButton`                                                           | Extended in #4096; `tools` not yet         | 1              |
| Suggestion          | Pattern   | `Suggestions`, `Suggestion`                                                                                                             | `SuggestionGroup`, `Suggestion`                                                                     | Missing                                    | 1              |
| Reasoning           | Pattern   | `Reasoning`, `ReasoningTrigger`, `ReasoningContent`, `useReasoning`                                                                     | `ChainOfThought` (thought rows)                                                                     | Partial                                    | 2              |
| Tool                | Pattern   | `Tool`, `ToolHeader`, `ToolContent`, `ToolInput`, `ToolOutput`, `getStatusBadge`                                                        | `Tool`                                                                                              | Missing                                    | 2              |
| Confirmation        | Pattern   | `Confirmation` and 6 parts                                                                                                              | `Questionnaire` with `type="approval"`                                                              | Missing                                    | 2              |
| Chain of Thought    | Pattern   | `ChainOfThought` and 6 parts, `useChainOfThought`                                                                                       | `ChainOfThought`, `ChainOfThoughtStep`                                                              | Partial                                    | 2              |
| Plan                | Pattern   | `Plan` and 7 parts                                                                                                                      | `Plan`                                                                                              | Partial                                    | 2              |
| Task                | Pattern   | `Task`, `TaskTrigger`, `TaskContent`, `TaskItem`, `TaskItemFile`                                                                        | `Task`                                                                                              | Partial                                    | 2              |
| Queue               | Pattern   | `Queue` and 14 parts                                                                                                                    | `Queue`, `QueueSection`, `QueueItem`                                                                | Missing                                    | 2              |
| Subagent            | Pattern   | `Agent` and 6 parts                                                                                                                     | `Subagent`                                                                                          | Missing                                    | 2              |
| Questionnaire       | Primitive | `Question` and 7 parts                                                                                                                  | `Questionnaire`                                                                                     | Missing                                    | 2              |
| Sources             | Pattern   | `Sources`, `SourcesTrigger`, `SourcesContent`, `Source`                                                                                 | `Sources`                                                                                           | Missing                                    | Response team  |
| Inline Citation     | Pattern   | `InlineCitation` and 13 parts                                                                                                           | `InlineCitation`                                                                                    | Missing                                    | Response team  |
| Model Selector      | Pattern   | `ModelSelector` and 13 parts                                                                                                            | `ModelSelector`                                                                                     | Missing                                    | 1              |
| Context             | Pattern   | `Context` and 9 parts                                                                                                                   | `ContextUsage`                                                                                      | Missing                                    | 1              |
| Checkpoint          | Pattern   | `Checkpoint`, `CheckpointIcon`, `CheckpointTrigger`                                                                                     | `Checkpoint`                                                                                        | Missing                                    | Response team  |
| File Tree           | Pattern   | `FileTree`, `FileTreeFolder`, `FileTreeFile`, `FileTreeIcon`, `FileTreeName`, `FileTreeActions`                                         | `FileTree`, `FileTreeFolder`, `FileTreeFile`                                                        | `TreeView` (web)                           | Dropped        |
| Terminal            | Pattern   | `Terminal` and 7 parts                                                                                                                  | `Terminal`                                                                                          | Missing                                    | Dropped        |
| Stack Trace         | Pattern   | `StackTrace` and 9 parts                                                                                                                | `StackTrace`                                                                                        | Missing                                    | Dropped        |
| Test Results        | Pattern   | `TestResults`, `TestSuite`, `Test` and 14 parts                                                                                         | `TestResults`, `TestSuite`, `TestCase`                                                              | Missing                                    | Dropped        |

Phases follow dependencies: phases 1 and 2 are built from phase 0, and components within one phase can be built in parallel. Rows marked "Response team" are reference only, and "Dropped" rows are out of scope.

---

## Phase 0: Foundations

### Shimmer: reuse ChatMessage loading

Blade already has the shimmer. `ChatMessage` with `isLoading` and `loadingText` rotates the Ray icon and shows the loading text with a green sweep today. The sweep moves to primary blue with the rest of the running look. When `loadingText` is a list, `RollingText` rolls through the lines. So there is **no new `Shimmer` component or design**.

| Upstream / AI SDK                                          | Blade today                                                       | Status                          |
| ---------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------- |
| AI SDK `Shimmer` (`children`)                              | `ChatMessage` `loadingText`                                       | Exists                          |
| A reply that is still thinking (upstream "Thinking…" line) | `ChatMessage` `isLoading` + `loadingText`                         | Exists                          |
| Several status lines in turn                               | `loadingText` as `string[]` (`RollingText`)                       | Exists (Blade extra)            |
| AI SDK `duration` (2 s)                                    | `motion.duration.2xgentle`, repeating after `motion.delay.gentle` | Exists, token-based             |
| AI SDK `spread`, upstream `shimmer-angle`                  | Fixed inside `ShimmerText`                                        | Not exposed                     |
| Upstream running `TraceTitle` shimmer                      | Same effect                                                       | Reuse `ShimmerText` (see below) |
| A standalone public `Shimmer` for any text                 | None                                                              | Not added (open question)       |

- `ShimmerText` moves out of `RollingText` into a shared internal, so `TraceItem`, `Plan` and `ChainOfThought` running titles use the same effect. `ReasoningTraces` has a second, white-sweep `ShimmerOverlay` today; it switches to `ShimmerText` so there is one shimmer.
- **Fix needed:** neither the shimmer nor the Ray icon rotation checks the user's reduced-motion setting today. Both must stop under reduced motion; the text stays readable.

### CodeBlock

Code, JSON, terminal output or diffs, with a copy button. Built from the private markdown code block in `GenUI/GenUIComponents.web.tsx`.

| Blade prop        | Type                                                      | Default     | Maps to                                                    |
| ----------------- | --------------------------------------------------------- | ----------- | ---------------------------------------------------------- |
| `code`            | `string`                                                  | required    | AI SDK `code`, upstream children                           |
| `language`        | `string` (`'json'`, `'ansi'` and `'text'` coloured in v1) | `'text'`    | AI SDK `language`, upstream `useHighlightedCode(language)` |
| `title`           | `string`                                                  | none        | `CodeBlockTitle`, `CodeBlockFilename`                      |
| `showLineNumbers` | `boolean`                                                 | `false`     | AI SDK `showLineNumbers`, upstream `lineNumbers`           |
| `startLine`       | `number`                                                  | `1`         | Upstream `startLine`                                       |
| `shouldWrapLines` | `boolean`                                                 | `false`     | Upstream `wrap`                                            |
| `lineDecorations` | `Record<number, 'added' \| 'removed' \| 'highlighted'>`   | none        | Upstream `CodeBlockLine variant`                           |
| `size`            | `'small' \| 'medium'`                                     | `'medium'`  | Upstream `size` (`sm`, `default`)                          |
| `color`           | `'neutral' \| 'negative'`                                 | `'neutral'` | Upstream `variant` (`default`, `destructive`)              |
| `maxHeight`       | Blade size token or `number`                              | none        | `max-h-64`                                                 |
| `onCopy`          | `({ code }) => void`                                      | none        | `CodeBlockCopyButton onCopy`                               |
| `actions`         | `React.ReactElement`                                      | none        | `CodeBlockActions` (e.g. a language `Dropdown`)            |
| `footer`          | `React.ReactElement`                                      | none        | Upstream `CodeBlockFooter` ("Show more")                   |

- The copy button is built in. It shows a check for 2 seconds (AI SDK `timeout` default). Line numbers and diff markers are left out of the copied text.
- Content is always plain text. ANSI colour codes become styled text, never HTML.
- Web: `pre` and `code` with `dir="ltr"`, focusable so keyboard users can scroll it. Line numbers are hidden from screen readers. Diff lines carry a `+` or `−` marker as well as colour. "Copied" is announced through `LiveAnnouncer`.
- Native: monospace `Text` inside a horizontal `ScrollView` when lines don't wrap.

### Trace and TraceItem

The one step row that every agent pattern is built from, after Claude's activity log, as Linear and Supabase also show. A row has a status marker, a grey verb, the thing it acted on, an optional description such as a duration, and a chevron that opens details. The marker is a small dot or ring that shows the step's state (see the table below). The star from `ChatMessage`'s reasoning step, now in primary blue, marks only the parent that is working, such as the `ChainOfThought` header, so it shows once per run. `ChainOfThought`, `Tool`, `Task`, `Subagent` and `ChatMessage`'s `reasoningTraces` render their steps as `TraceItem`s. `Plan` and `Queue` are checklists and use `QueueItem` rows instead.

```jsx
<Trace title="Explored 3 steps">
  <TraceItem title="Searched payments" target="order 4512" description="0.4s" />
  <TraceItem title="Checking" target="refund eligibility" status="running" />
  <TraceItem title="Couldn't fetch settlement" target="setl_9Kq2" status="error">
    <CodeBlock code={errorText} color="negative" size="small" />
  </TraceItem>
</Trace>
```

**Trace**

| Blade prop                                          | Type               | Default  | Maps to                                                                                                       |
| --------------------------------------------------- | ------------------ | -------- | ------------------------------------------------------------------------------------------------------------- |
| `children`                                          | `React.ReactNode`  | required | `Trace` children                                                                                              |
| `title`                                             | `string`           | required | (Blade addition) The summary line, such as "Explored 3 steps". The card of steps shows only when it is opened |
| `isExpanded`, `defaultIsExpanded`, `onExpandChange` | Blade expand props | `false`  | Opens the card under the title                                                                                |

- The list is a bordered card (`border.radius.medium`, `surface.border.gray.muted`) with one row per step and dividers between rows.
- A 1 px vertical line (`surface.border.gray.subtle`) joins the markers, so the card reads as a timeline. It starts at the first marker, ends at the last, leaves a small gap around each marker, and runs past open details. `Trace` draws it from each row's position, so there is no prop. A one-row trace, such as `Tool`, has no line.
- Dividers between rows start where the text starts, so they never cross the line.
- `ChainOfThought`, `Task` and `Subagent` use the same card and line under their own header, so the card inside them has no title of its own (Figma: `_Trace Body`). `Plan` and `Queue` are checklists without the line (see `QueueItem`).
- **Folded by default.** Every agent view starts as its title line, and the card of steps shows only when someone opens it: `Trace`, `ChainOfThought`, `Task`, `Subagent` and a `Tool` on its own. `Plan` is the one exception and opens straight away; `Queue` sections, also a to-do list, stay open too. A step waiting for approval stays folded too, with its "Needs approval" badge, and a working header says "Waiting for your approval". The approval itself shows above the chat input (see Approvals under `Questionnaire`).

**TraceItem**

| Blade prop                                          | Type                                                                             | Default       | Maps to                                                                       |
| --------------------------------------------------- | -------------------------------------------------------------------------------- | ------------- | ----------------------------------------------------------------------------- |
| `title`                                             | `string`                                                                         | required      | `TraceTitle`. The verb, such as "Searched payments"                           |
| `target`                                            | `string`                                                                         | none          | (Blade addition) What the step acted on, in darker text, cut to one line      |
| `description`                                       | `string`                                                                         | none          | `TraceDescription`, shown at the end of the row (such as "0.4s")              |
| `status`                                            | `'pending' \| 'running' \| 'completed' \| 'waiting' \| 'error' \| 'interrupted'` | `'completed'` | `TraceLine status` (no status means completed). `waiting` is a Blade addition |
| `kind`                                              | `'action' \| 'thought'`                                                          | `'action'`    | Linear `thought` activity. Narration with a grey dot                          |
| `icon`                                              | `IconComponent`                                                                  | status marker | `TraceIcon` before the title                                                  |
| `trailing`                                          | `React.ReactElement`                                                             | none          | `TraceIcon` after the title, or a `Badge` such as "Needs approval"            |
| `children`                                          | `React.ReactNode`                                                                | none          | `TraceCollapsibleContent`. Makes the row a toggle                             |
| `isExpanded`, `defaultIsExpanded`, `onExpandChange` | Blade expand props                                                               | `false`       | `TraceCollapsible open`, `defaultOpen`, `onOpenChange`                        |
| `shouldUnmountWhenHidden`                           | `boolean`                                                                        | `true`        | `TraceCollapsibleContent keepMounted` (inverse)                               |
| `href`, `target`                                    | Link props                                                                       | none          | `TraceLine` inside `<a>`                                                      |
| `onClick`                                           | `() => void`                                                                     | none          | `TraceLine` inside a Dialog, Sheet or Popover trigger                         |

States, matching upstream's meaning with Blade visuals:

| Status        | Marker                                                             | Verb                                  | Added for screen readers |
| ------------- | ------------------------------------------------------------------ | ------------------------------------- | ------------------------ |
| `pending`     | Dashed grey ring, 8 px                                             | Grey                                  | "Not started"            |
| `running`     | Grey ring with a blue arc that spins, 8 px                         | Primary blue, with the shared shimmer | "In progress"            |
| `completed`   | Blue dot, 6 px, or the item's `icon`                               | Grey                                  | none                     |
| `waiting`     | Orange dot, 6 px, with a `trailing` badge such as "Needs approval" | Grey                                  | "Waiting for you"        |
| `error`       | Red dot, 6 px                                                      | Negative colour                       | "Failed"                 |
| `interrupted` | Solid grey ring, 8 px                                              | Grey ("Stopped")                      | "Stopped"                |

- **Drawn shapes, not icons.** Markers come from one internal component, `_TraceMarker` (Figma: `_Trace Marker`), shared by `TraceItem` and the headers of `ChainOfThought`, `Plan`, `Task`, `Subagent` and a lone `Tool`. Its `status` adds `thought` and `working` (the star) to the row states. It draws simple shapes, so they all carry about the same weight: dots are 6 px, and rings are 8 px with a 1 px line. Tokens: the dashed ring is `surface.icon.gray.disabled`; the running track is `surface.border.gray.normal` with the arc in `interactive.background.primary.default`; done uses the same blue; waiting is `feedback.icon.notice.intense`; error is `feedback.icon.negative.intense`; stopped is `surface.icon.gray.muted`; thought is `interactive.background.neutral.disabled`. A custom `icon` replaces the marker. Green stays for business outcomes, such as a "Refunded" badge: markers show the agent's progress, not success.
- **The star marks the parent, not the row.** While a run works, the blue star sits on the outermost header that is working: `ChainOfThought`, `Plan`, `Task`, `Subagent`, or a `Tool` shown on its own. So there is one star per run, and the row that is running inside shows the arc. A `Plan` or `Subagent` nested inside another component counts as a row. Once work ends, headers use the same dots: blue when done, red when something failed, and the solid grey ring when stopped.
- **Thought rows** (`kind="thought"`) have no status. They get a grey dot, sit at the same level as other rows, and are read as plain text. The dot is hidden from screen readers.
- **Colour and words together.** Several states are dots that differ only by colour, so the words change with the state too: a failed verb is red and says what went wrong ("Couldn't…"), a running verb is blue and in the present tense, a waiting row has its badge, and each state has the screen-reader text above. The rings (not started, running, stopped) differ by shape. Running and done share blue, so they differ by shape (a ring with an arc, or a dot) and by tense.
- **Motion.** The arc turns once a second. With reduced motion it stays still.
- Rows open with a chevron that turns when open. Details sit indented under the verb: output in a `CodeBlock`, search results as hostname badges, or images. Approvals never open inside a row; they show above the chat input.
- Rows nest: a `TraceItem`'s `children` can hold another `Trace`.
- The verb follows the state: present tense while running, past tense when done. The full title and target together are the accessible name.
- Web: `Trace` is a list. An expandable row is a `<button>` with `aria-expanded`. Icons are `aria-hidden`. Native: `accessibilityRole="button"` and `accessibilityState={{ expanded }}`.
- `ChatMessage`'s `reasoningTraces` props keep working and render a `Trace` internally. **This changes how a shipped component looks:** its steps move from the dots-and-connectors list to these rows in a card, still joined by a line, and the running step shows the arc instead of the star. No props change.

### Attachment: reuse FileUploadItem

Upstream's Attachment is a file chip with upload state and actions. Blade already has one: `FileUploadItem` from `FileUpload`. It is a public export, `ChatInput` already uses it for its attachments (as a compact chip since #4134), and in Figma it is `_uploadItem` on the File Upload page. So there is **no new `Attachment` or `AttachmentGroup` component**. `FileUploadItem` gets a few additions instead.

| Upstream / AI SDK                                                           | `FileUploadItem` today                                                                   | Status                                                              |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `AttachmentTitle`, AI SDK `data.filename`                                   | `file.name`                                                                              | Exists                                                              |
| `AttachmentDescription`, AI SDK `AttachmentInfo`                            | File size, or `file.errorText` when it failed                                            | Exists                                                              |
| AI SDK `data.mediaType`, `fallbackIcon`                                     | `file.type`, shown with one generic file tile (red info tile on error)                   | Exists                                                              |
| Upstream `state`: `uploading`, `done`, `error`                              | `file.status`: `uploading`, `success`, `error`, plus `uploadPercent`                     | Exists                                                              |
| Upstream `state`: `processing`                                              | None                                                                                     | **Add** `status="processing"` (indeterminate progress after upload) |
| Upstream `state`: `idle`                                                    | None                                                                                     | **Add** `status="queued"` (dashed border before upload starts)      |
| `AttachmentMedia variant="image"`, AI SDK `AttachmentPreview`               | Generic file tile only                                                                   | **Add** `previewSrc`: image thumbnail in place of the icon          |
| AI SDK `onRemove`, `AttachmentRemove`                                       | `onRemove`                                                                               | Exists                                                              |
| `AttachmentTrigger`, AI SDK `AttachmentHoverCard`                           | `onPreview`                                                                              | Exists                                                              |
| `AttachmentActions`, `AttachmentAction`                                     | Fixed actions (remove, re-upload, dismiss)                                               | **Add** `actions` slot for extra icon buttons                       |
| Upstream `size`                                                             | `size` (56 px rows at `small` and `medium`, 64 px at `large` and `variable`) and `width` | Exists                                                              |
| Upstream `orientation="vertical"` (image cards)                             | None                                                                                     | Covered by `ChatMessage` `thumbnails` for images in messages        |
| AI SDK `Attachments` (`inline`, `grid`, `list`), upstream `AttachmentGroup` | Layout inside `ChatInput` and `FileUpload`                                               | No component needed                                                 |
| AI SDK `AttachmentEmpty`                                                    | None                                                                                     | Not needed: render nothing when there are no files                  |

- Blade already goes beyond upstream here: `onReupload` (retry a failed upload) and `onDismiss` (cancel an upload in progress).
- `queued` and `processing` are additive values on `BladeFile['status']`, so `FileUpload` gains them too.
- **Shipped (#4134): the compact chip.** `ChatInput` renders each attachment as a 32 px chip through the private `_isCompact` prop. The chip is as wide as its name, which truncates at 120 px (`size.120`), and the row of chips wraps; #4096 removed the fixed 200 px slot each file used to take.
  - While uploading, a thin `ProgressBar` runs along the bottom of the chip (indeterminate without `uploadPercent`), the name is muted, and × cancels the upload (`onDismiss`).
  - When done, × removes the file (`onRemove`).
  - On error, the chip shows the error icon. Retry shows before × when `onReupload` is set, so a failed file can always be removed. The failure reason shows in a `Tooltip` on the file name, and is part of its accessible name ("name, upload failed: reason").
  - The focus ring goes around the whole chip, and `maxWidth` is honoured on web.
- **`_isCompact` stays private for now.** Making it public (as `isCompact` or a `variant`) is additive and can follow once a second consumer needs it. See [Open Questions](#open-questions).
- Figma's `_uploadItem` has `size` `medium` (56 px) and `large` (64 px), matching the code's row heights, and an `isCompact` variant matching the chip. Every Chat Input variant uses the compact chip.

---

## Phase 1: Chat input

### ChatInput (extended)

Covers upstream's and AI SDK's Prompt Input. **Shipped in #4096**, except the `tools` slot. The Status column says what shipped; notes in this section say where the shipped version differs from the first draft.

| Blade prop                                           | Type                                                                              | Status                             | Maps to                                                                               |
| ---------------------------------------------------- | --------------------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------- |
| `value`, `defaultValue`, `onChange`                  | Text props                                                                        | Exists                             | `PromptInputTextarea`, `PromptInputProvider initialInput`                             |
| `onSubmit`                                           | `({ value, fileList }) => void \| Promise<void>`                                  | Shipped                            | `onSubmit({ text, files })`. A rejected promise keeps the text and files              |
| `clearOnSubmit`                                      | `boolean` (default `false`)                                                       | Shipped                            | Clears what was sent when the `onSubmit` promise resolves                             |
| `placeholder`                                        | `string`                                                                          | Exists                             | Textarea placeholder                                                                  |
| `isGenerating`, `onStop`                             | Generation props                                                                  | Exists (`isGenerating` deprecated) | `PromptInputSubmit` streaming state and `onStop`                                      |
| `status`                                             | `'ready' \| 'submitted' \| 'streaming' \| 'error'`                                | Shipped                            | `PromptInputSubmit status`. `isGenerating` is deprecated in favour of `'streaming'`   |
| `fileList`, `onFileChange`, `onFileRemove`, `accept` | File props                                                                        | Exists                             | `accept`, `multiple`, `usePromptInputAttachments`                                     |
| `maxCount`, `maxSize`                                | `number`                                                                          | Shipped                            | `maxFiles`, `maxSize`                                                                 |
| `onFileError`                                        | `({ code, message }) => void`, code `'maxCount' \| 'maxSize' \| 'accept'`         | Shipped                            | `onError`                                                                             |
| `dropTarget`                                         | `'input' \| 'page' \| 'none'`                                                     | Shipped                            | `globalDrop`                                                                          |
| `header`                                             | `React.ReactNode`                                                                 | Shipped                            | `PromptInputHeader` (context chips, quoted text)                                      |
| `tools`                                              | `React.ReactElement`                                                              | **Not yet**                        | `PromptInputTools`, `PromptInputButton`, `PromptInputSelect`, `PromptInputActionMenu` |
| `actionMenu`                                         | A Blade `MenuOverlay`, or a function that gets `openFilePicker`                   | Shipped                            | `PromptInputActionMenu`, `PromptInputActionAddAttachments`. Opened by the "+" button  |
| `commands`, `onCommandSelect`                        | `{ value: string; title: string; description?: string }[]`, `({ value }) => void` | Shipped                            | Slash commands (Claude, Linear skills). Not in AI SDK                                 |
| `suggestions`, `onSuggestionAccept`                  | Ghost text props                                                                  | Exists                             | (Blade only, not in upstream)                                                         |
| `validationState`, `errorText`                       | Error props                                                                       | Exists                             | `status="error"`                                                                      |
| `size`                                               | `'small' \| 'medium'`                                                             | Shipped                            | (Blade addition) Compact one-row composer. `medium` is the default and is unchanged   |
| `showAmbientBorder`                                  | `boolean` (default `false`)                                                       | Shipped                            | (Blade addition) The ambient border. Replaced PR #4068's `borderEffect="ambient"`     |
| `onVoiceInput`                                       | `() => void`                                                                      | Shipped                            | (Blade addition) Shows a mic button before Send                                       |
| `helpText`                                           | `string`                                                                          | Shipped                            | (Blade addition) A muted line under the box, such as an AI disclaimer                 |
| `showFileUpload`                                     | `boolean` (default `true`)                                                        | Shipped                            | (Blade addition) Replaces `hideFileUpload`, which is deprecated                       |

- Submit button by `status`: `ready` shows Send (`ArrowUpIcon`, a neutral primary `Button`). `submitted` and `streaming` both show Stop (`StopCircleIcon`, a quiet ghost button like the "+"). `error` shows Retry (a negative secondary `Button`), which sends the last message again. Stop and Retry are disabled without `onStop` or `onSubmit`. The accessible names stay as before: "Submit" for Send and "Stop generation" for Stop. Retry is new.
  - **Changed from the draft:** `submitted` shows Stop instead of a `DotLoader`, so a request can be cancelled before the reply starts, as in chat apps and the AI SDK examples. Stop is a ghost button instead of a black one, so a long reply doesn't keep a black button in view.
- **Send appears when there's something to send**, in both sizes. While the box is empty and nothing is attached, Send is hidden, not disabled, and Enter does nothing. Today it shows disabled instead. The first character or file makes it fade and grow in at the end of the toolbar, and clearing everything fades it out again. The text box never moves; only the toolbar's last slot changes. It uses Blade's motion tokens and is instant with reduced motion. Stop, the loader and Retry always show while a reply is in flight. Screen readers don't need an announcement: the button simply joins the tab order after the text box.
- Keys: Enter sends and Shift+Enter adds a line, both existing. **New:** Enter is ignored while an input method editor is composing text (a bug fix). **Later:** Backspace in an empty box removing the last attachment would change how today's box behaves, so it waits for a later release.
- Attachments above the text use `FileUploadItem`, as they do today.
- **"+" menu:** the toolbar starts with an icon-only "+" `ChatInputButton` in both sizes, in place of today's "Upload file" text link. Without `actionMenu` it opens the file picker, as the link does today, and keeps the accessible name "Upload file". With `actionMenu` it opens a Blade `Menu` with "Upload files", "Add a payment, order or settlement", and a "Tools" section whose items show "On" or "Off". Claude has the same menu. While the menu is open, the "+" button shows the grey active look. Turning a tool on adds a pressed `ChatInputButton` for it to the toolbar, such as "Web search". It stays grey, and one press turns the tool off.
- **Model picker (optional, not built yet):** only when a product passes a `ModelSelector` in `tools`, triggered by a `ChatInputButton` with the model name and a chevron. `tools` ships with `ModelSelector`, since that is its main use.
- **Context chips:** pass Blade `Tag`s in `header`, such as `pay_Qx81Lm2` or "Settlements · Oct 2026". Each can be removed. This matches Supabase's snippet chips and Linear's context row.
- **Slash commands:** typing "/" at the start of the text opens a `Dropdown` of `commands` below the caret, filtered by what follows the slash. Arrow keys move, Enter picks, and Esc closes. The menu is a listbox tied to the text box (`aria-controls`, `aria-activedescendant`).
- **Send becomes Stop:** while `status` is `streaming` (or `isGenerating` is true, as today), Send becomes Stop. The text box stays editable and Enter still calls `onSubmit`, as it does today. The product decides whether to queue that message until the reply ends, as Claude and Linear do.
- **Compact size (`size="small"`).** For chat surfaces where height is tight, such as a conversation on a phone. It follows Ishan's draft PR #4076, so the two can be merged, with two changes: smaller buttons, and the row opens into the full layout as text wraps (Ishan's own feedback on the design).
  - One row: the "+" on the left, the text in the middle and Send or Stop on the right. The buttons use Blade's `Button` size `xsmall` (28 px, with the same 16 px icon), so the input is 44 px tall when empty, against 136 px for `medium`. The draft PR uses 32 px buttons and 52 px; the two should settle on one.
  - The row has `spacing.3` above and below and the text `spacing.2`, so the buttons line up with the first line of text.
  - On native, the 28 px buttons get a larger hit area (`hitSlop`), so they stay easy to tap on a phone.
  - **Starts small, opens as you type.** While the text fits on one line, it stays a single row. Once it needs a second line, the row opens into the full layout: the text takes the full width and the toolbar moves to a row below, with the `medium` toolbar buttons (32 px), as in ChatGPT and Claude. It then grows to the same 200 px limit as `medium`, and closes back to one row when the text is cleared. The change animates with Blade's motion tokens, and is instant with reduced motion. The draft PR keeps the buttons on the last line instead, so it needs this change.
  - `header` chips and attachments sit above the row.
  - `tools` shows only icon-only `ChatInputButton`s next to the "+", such as a Web search toggle that is on. The model picker isn't in the single row; it shows in the toolbar once the input opens, and teams can also put it in the "+" menu.
  - Keep the placeholder to about 25 characters ("Ask Ray anything"), so it stays on one line on a 320 px phone.
  - Everything else works the same in both sizes: attachments, pasted images, suggestions with Tab, the error popup, Stop, disabled, keys, labels and analytics.
- **Border.** At rest the box has the grey border (`interactive.border.gray.default`). While the cursor is in the box (clicked, tapped or tabbed into), the border turns blue (`interactive.border.primary.default`) all the way round, with no focus ring (`BaseInput`'s `focusIndicator="border"`). The shadow is `elevation.lowRaised`; before #4096 it was `elevation.highRaised` with the input focus ring.
  - **Changed from the draft:** the focus border is `BaseInput`'s 1.5 px border, not 1 px, so it matches other inputs. On web, a soft blue glow also follows the pointer along the border when it comes near the box, and steps aside while the box has focus.
- **Ambient border (`showAmbientBorder`).** Off by default. As shipped:
  - At rest: a soft blue border (`interactive.border.primary.faded`) with a brighter blue streak (`interactive.border.primary.default`) that moves counterclockwise at an even speed, once every 15 seconds, so it feels calm rather than busy.
  - It fades out while the pointer is over the box or the box has focus, since hover and focus draw their own border. It keeps running underneath, so it picks up where it was when it fades back in.
  - It is decoration. It doesn't mean the agent is working; Stop and the trace say that.
  - The streak is a short dash on an SVG copy of the box's rounded outline, moved with `stroke-dashoffset`. Its length is a share of the outline, so it stays the same on long and short edges, even on the 44 px compact box. It adds no layout space and ignores the pointer.
  - The 15 second loop is a constant inside the component, not a motion token, because Blade's duration tokens cover short changes (up to 640 ms).
  - With reduced motion, nothing moves. Forced-colours mode turns it off and uses the system colours. Error, `status="error"` and disabled turn it off and keep their own borders.
  - Focus is shown by the change to full blue (about 5:1 against the box in both themes). The soft blue alone is about 1.3:1, so it is never the only sign of focus.
  - Native: React Native can't move a glow along a border without extra libraries, so native accepts the prop and shows the plain borders.
  - **Changed from the draft:** the draft kept the ambient border on while focused, with a white shine over the full blue border, on a 12 second loop. As shipped, hover and focus show their own border, so the ambient border fades out for them, and the loop is 15 seconds.
  - It replaced PR #4068 (`borderEffect="ambient"`, a pulse in Slash's blue to cyan colours), which is now closed. It kept that PR's groundwork (a private decoration with no layout footprint, turned off for error, disabled and forced colours) and changed three things: a boolean `showAmbientBorder` instead of `borderEffect`, a moving streak instead of a pulse, and Blade's theme tokens instead of Slash's colours.
- **Caret colour.** The caret moves from green (`surface.icon.onSea.onSubtle`) to primary blue (`interactive.text.primary.normal`), following the move to primary blue.
- **Smooth growth.** When the text gains or loses a line, the height animates with Blade's motion tokens instead of jumping, and the text stays anchored to the bottom, as in ChatGPT. With reduced motion, the height changes at once.
- **One line to start.** The text starts at one line (today it reserves two), so an empty `medium` box is 96 px tall instead of 136 px, with the AI Elements paddings: `spacing.4` around the text and the toolbar.
- Figma: merged into the existing "Chat Input" component (page "❖ Input ChatInput") and restyled to the AI Elements look: the icon-only "+", an optional model picker, a neutral Send that appears with text, a 1 px blue focus border with no focus ring, the low raised shadow and one-line text. Its property names and values are unchanged and its five variants keep their layers, so instances keep their links and text overrides. They now carry `size=medium`, and `size=small` adds placeholder, hover, active, error, disabled and expanded. New booleans: `showPlusButton` (on), and `showTools` (the optional model picker and other tools), `showContext`, `showSuggestion` and `showAmbientBorder` (off). The open "+" menu, "/" commands, a compact tool and the ambient border motion are in the "Chat Input / Examples" frame. The separate "Chat Input (AI)" is retired to Superseded on the AI Elements page. Today's `state=disabled` variant shows the generating look (Stop); renaming it is safe for instances but is left for later.

#### Ships as an enhancement

Shipped this way in #4096. The props stay compatible, so no product code has to change. The look moves to the AI Elements design for everyone.

- **Props are added, never changed.** Every new prop is optional: `status`, `size`, `header`, `tools` (later), `actionMenu`, `commands`, `onCommandSelect`, `maxCount`, `maxSize`, `onFileError`, `dropTarget` and `showAmbientBorder`. No prop is renamed, removed or given a new type.
- **`onSubmit`** may now also return a promise. On its own that changes nothing: the box doesn't clear itself. With the new opt-in `clearOnSubmit`, the box clears what was sent when the promise resolves, and keeps the text and files if it rejects. It only clears parts ChatInput owns, never a controlled `value` or `fileList`.
- **`isGenerating`** keeps working but is marked deprecated, pointing to `status="streaming"`; it goes in a future major. When both are set, `status` wins. `onStop` stays optional, and Blade warns in development when Stop shows without it. `submitted` keeps the Vercel AI SDK's name so its `status` can be passed straight through.
- **`hideFileUpload`** still hides the upload control, which is now the "+" in both sizes. It is deprecated in favour of `showFileUpload={false}`, which follows Blade's `show*` naming; when both are set, `showFileUpload` wins.
- **`validationState` and `errorText`** are unchanged. `status="error"` means something else: the last request failed, and Send becomes Retry.
- **Accessible names stay:** "Submit", "Stop generation", and "Upload file" on the "+".
- **What everyone sees change:** the icon-only "+" instead of the "Upload file" link; a neutral Send that is hidden until there is something to send (today it shows disabled); a blue focus border with no focus ring (before, the input focus ring); the low raised shadow (today high raised); one-line text, so an empty box is shorter; the AI Elements paddings; a blue caret; and height changes that animate. Enter no longer sends while an input method editor is composing text (a bug fix).
- **Say so in the changeset.** Visual snapshots change, and a test that looks for a disabled Submit in an empty box won't find one. Neither needs a change to product code.
- **Left out on purpose:** Backspace removing the last attachment, because it changes how the box behaves rather than how it looks.
- It ships as a minor release with a changeset. No migration is needed.

**ChatInputButton** is the toolbar button for `tools`, mapping to `PromptInputButton`. **Status:** it shipped in #4096 as an internal component, used for the "+", the mic and Stop. It becomes a public export together with `tools`.

For now it is its own component. Once Blade's `Button` has its tertiary variant with `color="primary"`, including `isPressed` and `trailingIcon`, `ChatInput` uses that instead and `ChatInputButton` is deprecated. Because it already uses `Button`'s prop names, the switch is a rename for teams.

Its props follow Blade's `Button`: the same names for `icon`, `iconPosition`, `children`, `accessibilityLabel`, `isDisabled` and `onClick`. It has no `variant`, `color`, `isLoading` or `isFullWidth`, because it is always a grey button. Its size follows the input it sits in: Blade `Button` size `small` (32 px) in the medium `ChatInput`, and `xsmall` (28 px) in the compact one. It has no `size` prop of its own; `ChatInput` sets it. `isPressed` and `trailingIcon` are its only additions.

| Blade prop           | Type                | Default             | Maps to                                                                   |
| -------------------- | ------------------- | ------------------- | ------------------------------------------------------------------------- |
| `icon`               | `IconComponent`     | none                | Button children. Same as `Button`                                         |
| `iconPosition`       | `'left' \| 'right'` | `'left'`            | Same as `Button`                                                          |
| `children`           | `string`            | none                | Label. Without it, the button is icon only, like `Button`                 |
| `accessibilityLabel` | `string`            | required if no text | aria-label. Same as `Button`                                              |
| `isDisabled`         | `boolean`           | `false`             | Same as `Button`                                                          |
| `onClick`            | `() => void`        | none                | Button `onClick`. Same as `Button`                                        |
| `tooltip`            | `string`            | none                | `tooltip` (string form), shown with Blade `Tooltip`                       |
| `isPressed`          | `boolean`           | `false`             | (Addition) Toggle tools such as "Web search"                              |
| `trailingIcon`       | `IconComponent`     | none                | (Addition) For menu triggers such as the model picker (`ChevronDownIcon`) |

- It is a ghost button at Blade `Button` size small, built on `BaseButton` with `variant="tertiary"` and `color="transparent"`. At rest it has no background or border. Hover adds `interactive.background.gray.faded`, and the icon goes from `interactive.icon.gray.muted` to `interactive.icon.gray.subtle`. The label is `surface.text.gray.normal`. It is 32 px tall with `border.radius.small`, the same height as the Submit button in `ChatInputActionBar`. Icon only, it is a 32 × 32 square with a 16 px icon. With a label, it has 8 px side padding, a 12 px icon and small semibold text. Figma's Button marks `tertiary` as deprecated, so the Figma component carries these values itself. In Figma its properties mirror Blade Button's Figma component: `label`, `icon` (icon only), `showLeadingIcon` and `leadingIcon`, `showTrailingIcon` and `trailingIcon`, `state` (default, hover, focus, with Button's `_BaseFocusRing`), `isDisabled` and `iconOnly`, plus `isPressed`. Each icon's colour sits on a `Union` around it, as in Blade's Button, so any swapped icon follows each state.
- **Two looks only.** The button is transparent at rest, and grey (`interactive.background.gray.faded` background, `interactive.icon.gray.subtle` icon) on hover, while its menu is open, and while pressed. There is no blue state: a pressed tool looks like an active button. `isPressed` keeps the grey look and tells assistive tech the tool is on: web sets `aria-pressed`, and native sets `accessibilityState={{ selected }}`.
- **When to use `isPressed`.** Only for a toggle that stays on for the next message, such as "Web search" or "Deep research". One-off actions (attach a file) and menu triggers (the "+" menu, the model picker) don't use it. An open menu shows the same grey look, and a picker shows its choice in its label.

The AI SDK's command palette, tabs and hover card parts (`PromptInputCommand*`, `PromptInputTab*`, `PromptInputHoverCard*`) are generic layouts. In Blade they are built with `Menu`, `Tabs` and `Popover` inside `tools` or `header`, so they don't need their own exports.

### Suggestion and SuggestionGroup

One-press prompts.

**Suggestion**

| Blade prop   | Type                  | Default    | Maps to                           |
| ------------ | --------------------- | ---------- | --------------------------------- |
| `children`   | `string`              | required   | Visible label (AI SDK `children`) |
| `value`      | `string`              | `children` | AI SDK `suggestion`               |
| `onClick`    | `({ value }) => void` | none       | AI SDK `onClick(suggestion)`      |
| `icon`       | `IconComponent`       | none       | (Blade addition, chip look only)  |
| `isDisabled` | `boolean`             | `false`    | Button `disabled`                 |

**SuggestionGroup**

| Blade prop           | Type                            | Default               | Maps to                          |
| -------------------- | ------------------------------- | --------------------- | -------------------------------- |
| `children`           | Suggestion elements             | required              | `Suggestions`                    |
| `layout`             | `'scroll' \| 'wrap' \| 'stack'` | `'scroll'`            | Both libraries scroll sideways   |
| `isDisabled`         | `boolean`                       | `false`               | (Blade addition)                 |
| `accessibilityLabel` | `string`                        | `'Suggested prompts'` | (Blade addition: `role="group"`) |

- `scroll` matches upstream: one row, scrollbar hidden, the edge with more content fades. `wrap` is a Blade addition.
- The fade is a mask on the row (CSS `mask-image`), not a coloured overlay. It blends into any surface, including gray subtle, moderate and intense, in light and dark themes, so no surface prop is needed. This differs from `Carousel`, which takes a `scrollOverlayColor` and paints a gradient in that colour. Each fade is 48 px. The end fade shows while more chips are hidden to the right. The start fade shows once the row has been scrolled. Blade already uses `mask-image` in `SliderTrack` and `TabNavIndicator`.
- Chips under the fade stay reachable by keyboard. Focusing one scrolls it into view.
- React Native has no CSS mask, and Blade doesn't ship a masked-view package. On native the row scrolls without a fade, the same way `Carousel`'s overlay only shows on desktop. The partly visible last chip still shows there is more.
- `scroll` and `wrap` show each suggestion with `Chip`'s look at size small, unselected. Upstream uses a fully rounded pill here; Blade uses its own Chip shape instead. That means height 28, `spacing.3` side padding plus `spacing.2` around the label, `border.radius.small`, `surface.background.gray.intense` background, a thin `interactive.border.gray.faded` border, `interactive.background.gray.faded` on hover, body medium `interactive.text.gray.subtle` text, a small (12 px) icon, the shared focus ring, one line with truncation, and a 420 px max width. Gaps are `spacing.3`, the same as a size small `ChipGroup`. The code reads these values from `Chip/chipTokens.ts` so the two never drift apart.
- `stack` is what Blade already shows in Storybook as "Chat Message with Suggested Questions": numbered rows in `ChatMessage`'s `footerActions`, no icons, `spacing.3` padding and gap, `border.radius.small`, `interactive.background.gray.default` on hover, medium `surface.text.gray.normal` text. Today it is hand-built in the story (`StyledSuggestionButton`, `SuggestedQuestionList`); `SuggestionGroup layout="stack"` makes it a real component with the same look, and the story switches to it.
- Suggestions look like `Chip`s but are buttons, not `Chip`s. `Chip` is a form control: it renders a hidden checkbox or radio, has to sit inside a `ChipGroup`, and stays selected after a press. A suggestion sends a message, so screen readers should hear "button" and nothing should stay selected.
- One press per row. After any suggestion is pressed, `SuggestionGroup` disables all of its suggestions. The same prompt can't be sent twice, and it is clear the row has been used. The group turns back on only when it gets a new set of suggestions (a different list of `value`s). Products can also remove the row once the agent replies. This used state sets `aria-disabled` rather than the native `disabled` attribute, so keyboard focus stays on the pressed suggestion instead of jumping to the top of the page. `isDisabled` still covers other cases, such as while the agent is replying.
- Figma: the Suggestion component has two variants, `chip` (used by scroll and wrap) and `row` (used by stack).
- Figma: Suggestion Group's scroll variant has a `fade-mask` layer and a `showFade` toggle. It is on by default; turn it off to show the row scrolled to its end. The Suggestion Group doc shows the fade on all three gray surfaces.
- Figma: the existing Chat Message component has a hidden `showSuggestions` slot. It used to point at a "Suggestions" component from another library that no longer loads in Blade DSL. It now uses the new Suggestion Group (stack), so turning on `showSuggestions` shows the same numbered list as the Storybook example.

**When to use which**

Suggestions, chips in a message and Questionnaire can look alike. Pick by what happens when the user presses.

| What the user does                                                               | Use                                    | Why                                                                                                   |
| -------------------------------------------------------------------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Presses a prompt, and it is sent as their next message right away                | `Suggestion` in a `SuggestionGroup`    | One press, nothing stays selected. Chip look above the input, row look under a message.               |
| Picks one or more options inside an agent message, then confirms with a button   | `ChipGroup` inside `ChatMessage`       | The choice stays visibly selected until the user confirms. This is the Storybook "Full Chat Example". |
| Fills in a short form: several questions, options with descriptions or free text | `Questionnaire`                        | Steps, validation, Back and Skip.                                                                     |
| Approves or denies an action the agent wants to run                              | `Questionnaire` with `type="approval"` | The exact parameters, a single-use approval, and Deny with a note.                                    |

- Don't build send-on-press with `ChipGroup`'s `onChange`. The chip stays selected after the message goes, and screen readers announce a radio button or checkbox.
- Don't use `Suggestion` for a choice the user should be able to check or change before it is sent.

### ModelSelector

Picks a model, or any other option shown the same way, such as reasoning effort.

| Blade prop                          | Type                                                                                                                        | Default             | Maps to                                                                                                      |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------ |
| `options`                           | `{ value: string; label: string; group?: string; leading?: React.ReactElement; shortcut?: string; description?: string }[]` | required            | `ModelSelectorItem`, `ModelSelectorName`, `ModelSelectorGroup`, `ModelSelectorLogo`, `ModelSelectorShortcut` |
| `value`, `defaultValue`, `onChange` | `string`, `({ value }) => void`                                                                                             | none                | Upstream `DropdownMenuRadioGroup value`                                                                      |
| `label`                             | `string`                                                                                                                    | none                | Muted prefix in the trigger, e.g. "Effort Medium"                                                            |
| `isSearchable`                      | `boolean`                                                                                                                   | `false`             | `ModelSelectorInput`, `ModelSelectorDialog` (AI SDK search)                                                  |
| `emptyText`                         | `string`                                                                                                                    | `'No models found'` | `ModelSelectorEmpty`                                                                                         |
| `isDisabled`                        | `boolean`                                                                                                                   | `false`             | Trigger `disabled`                                                                                           |

- Built on Blade `Dropdown` and `ActionList`: radio-style selection that closes on pick, grouped by `group` with a separator between groups. Works on native through `Dropdown`'s bottom sheet.
- The trigger is a `ChatInputButton` with a chevron (later `Button` tertiary), labelled "{label}: {selected}" for screen readers.
- Logos: pass an image in `leading`. Blade never downloads provider logos itself (the AI SDK loads them from models.dev). `ModelSelectorLogoGroup` is a row of `leading` images.

### ContextUsage

How much of the model's context window the conversation has used, with a breakdown.

| Blade prop   | Type                                                                                                        | Default    | Maps to                                        |
| ------------ | ----------------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------- |
| `usedTokens` | `number`                                                                                                    | required   | `Context usedTokens`                           |
| `maxTokens`  | `number`                                                                                                    | required   | `Context maxTokens`                            |
| `usage`      | `{ inputTokens?: number; outputTokens?: number; reasoningTokens?: number; cachedInputTokens?: number }`     | none       | `Context usage`, the four `Context*Usage` rows |
| `cost`       | `{ input?: number; output?: number; reasoning?: number; cache?: number; total?: number; currency: string }` | none       | AI SDK cost from `modelId` (you compute it)    |
| `trigger`    | `React.ReactElement`                                                                                        | ring       | `ContextTrigger` children                      |
| `footer`     | `React.ReactElement`                                                                                        | total cost | `ContextContentFooter`                         |

- Trigger: the used percentage and a small circular `ProgressBar` (AI SDK ring). Opens a `Popover` on hover or press (AI SDK `HoverCard`).
- Card: "Context" with "10.7K / 128K" and a linear `ProgressBar`, then Input, Output, Reasoning and Cache rows (rows at 0 are hidden), then the total cost.
- Token counts are shortened (K, M, B) with Blade's number formatting. Blade never prices tokens: `modelId` and the pricing lookup stay with the consumer.

---

## Phase 2: Agent activity

### Tool

One tool call: its state, its input, and its output or error.

| Blade prop                                          | Type                                                      | Default      | Maps to                                                          |
| --------------------------------------------------- | --------------------------------------------------------- | ------------ | ---------------------------------------------------------------- |
| `toolName`                                          | `string`                                                  | required     | `ToolHeader type` / `toolName` (pass the display name)           |
| `state`                                             | The 7 tool states (see D3)                                | required     | `ToolHeader state`                                               |
| `title`                                             | `string`                                                  | derived      | `ToolHeader title`                                               |
| `target`                                            | `string`                                                  | none         | (Blade addition) The thing the call acted on, shown in list rows |
| `input`                                             | `Record<string, unknown> \| string`                       | none         | `ToolInput input`                                                |
| `output`                                            | `Record<string, unknown> \| string \| React.ReactElement` | none         | `ToolOutput output`                                              |
| `errorText`                                         | `string`                                                  | none         | `ToolOutput errorText`                                           |
| `approval`                                          | `{ id: string; isApproved?: boolean; reason?: string }`   | none         | Tool part `approval`                                             |
| `isInterrupted`                                     | `boolean`                                                 | `false`      | Upstream "chat stopped" rule                                     |
| `icon`                                              | `IconComponent`                                           | `WrenchIcon` | AI SDK `WrenchIcon`                                              |
| `description`                                       | `string`                                                  | none         | `TraceDescription` (e.g. duration)                               |
| `isExpanded`, `defaultIsExpanded`, `onExpandChange` | Blade expand props                                        | `false`      | `Tool` Collapsible props                                         |

A `Tool` is a `TraceItem`. On its own it renders as a one-row `Trace` (the same bordered card), and inside a `ChainOfThought` it is one of its rows, so a tool call looks the same wherever it appears.

Row status, verb and details by `state`, following upstream's meaning:

| `state`                                         | Row                                                                          | Default verb, when no `title` | Shows                                             |
| ----------------------------------------------- | ---------------------------------------------------------------------------- | ----------------------------- | ------------------------------------------------- |
| `input-streaming`, `input-available`            | `running`: the arc (the star when the Tool is on its own), primary blue verb | "Running {toolName}"          | Row only                                          |
| ...the same, with `isInterrupted`               | `interrupted`: solid grey ring                                               | "Stopped {toolName}"          | Row only                                          |
| `approval-requested`                            | `waiting`: orange dot and an orange "Needs approval" badge                   | "Wants to run {toolName}"     | Row only. The approval shows above the chat input |
| `approval-responded`, approved                  | `running`                                                                    | "Running {toolName}"          | Row only                                          |
| `approval-responded` or `output-denied`, denied | `interrupted`: solid grey ring                                               | "Didn't run {toolName}"       | Row only                                          |
| `output-available`                              | `completed`: blue dot                                                        | "Ran {toolName}"              | Opens to the tool name, Input and Output          |
| `output-error`                                  | `error`: red dot and red verb                                                | "Couldn't run {toolName}"     | Opens to the tool name, Input and `errorText`     |

- **Readable titles.** Teams should pass `title` as a verb and `target` as the thing it acted on ("Searched payments" and "order 4512"). The verb follows the state: present tense while running, past tense when done. The raw `toolName` then shows only inside the opened details, as a small label for people who need it. The "{verb} {toolName}" defaults are a fallback.
- **Approval happens at the input.** The row doesn't disappear when approval is needed. It stays in the list with the orange dot and the badge, and the approval `Questionnaire` shows above the chat input. Once decided, the same row updates: approved goes to running, then done, and denied becomes "Didn't …" with the solid grey ring, because it ended without running.
- **The star on its own.** A `Tool` shown on its own is the parent, so while it runs it passes the blue star as the row's `icon`. Inside a `ChainOfThought` it shows the arc, because the star is on the header.
- Input and output render in a small `CodeBlock`, capped at 256 px with scrolling. Objects are indented JSON. Text is plain: no HTML, no markdown, no automatic links. Errors use the negative `CodeBlock`.
- `description` sits at the end of the row, usually the duration ("0.3s").
- AI SDK's `getStatusBadge` isn't needed: the state is in the marker and the verb.

### ChainOfThought and ChainOfThoughtStep

What the agent did to reach an answer: its thinking, steps, tool calls, search results and images. It also covers the AI SDK's `Reasoning` (the model's thinking text), which used to be a separate component. There is one look, after Claude's activity log, and Linear and Supabase show the same pattern. An earlier timeline look (dots and connectors, one sentence per step) was merged into it, and the card keeps its line between markers.

**ChainOfThought**

| Blade prop                                          | Type                                   | Default  | Maps to                                                          |
| --------------------------------------------------- | -------------------------------------- | -------- | ---------------------------------------------------------------- |
| `children`                                          | ChainOfThoughtStep and `Tool` elements | required | `ChainOfThoughtContent`                                          |
| `title`                                             | `string`                               | derived  | `ChainOfThoughtHeader` children                                  |
| `isStreaming`                                       | `boolean`                              | `false`  | Upstream "running while streaming"                               |
| `isExpanded`, `defaultIsExpanded`, `onExpandChange` | Blade expand props                     | `false`  | `open`, `defaultOpen`, `onOpenChange`                            |
| `duration`                                          | `number` (seconds)                     | measured | "Worked for …" and "Thought for …" headers, `Reasoning duration` |

- **Header:** it uses `ChatMessage`'s reasoning step. While streaming, it shows the blue star, "Working", an elapsed timer and the current step ("0:42 · Reading refund policy"). When done, it shows the blue dot and "Worked for {duration} · {n} steps", or "{n} steps" without a `duration`. It starts folded, so the steps never push the answer down; people open it to see them. If any step failed, the header shows the red dot.
- **Thinking only.** When every step is a thought, as with a model that thinks before it answers, the card has one thought row with the thinking text. The header shows the star and "Thinking" with the timer while it streams, then the blue dot and "Thought for {duration} seconds", or "Thought for a few seconds" with no `duration`. If `duration` isn't passed, Blade measures the time between `isStreaming` turning on and off, rounded up, as the AI SDK does. It stays folded unless the person opens it.
- **Reasoning text** from the AI SDK maps to a `ChainOfThoughtStep` with `kind="thought"`. Long thinking wraps inside the row, and its dot lines up with the first line. AI SDK `useReasoning` (open state and duration) maps to the controlled props.
- **Body:** a bordered card (`border.radius.medium`, `surface.border.gray.muted`) with one row per step, separated by dividers, and the `Trace` line joining the markers. Nested steps keep their open state while the summary is closed.

**ChainOfThoughtStep** renders a `TraceItem`, so it has the same row, markers and states.

| Blade prop                                          | Type                                                                             | Default       | Maps to                                                                                |
| --------------------------------------------------- | -------------------------------------------------------------------------------- | ------------- | -------------------------------------------------------------------------------------- |
| `title`                                             | `string`                                                                         | required      | `label`. The verb, such as "Searched payments"                                         |
| `target`                                            | `string`                                                                         | none          | (Blade addition) What the step acted on, cut to one line                               |
| `status`                                            | `'pending' \| 'running' \| 'completed' \| 'waiting' \| 'error' \| 'interrupted'` | `'completed'` | `status` (`active` is `running`, `complete` is `completed`)                            |
| `kind`                                              | `'action' \| 'thought'`                                                          | `'action'`    | Linear `thought` activity, AI SDK reasoning text                                       |
| `description`                                       | `string`                                                                         | none          | `description`                                                                          |
| `icon`                                              | `IconComponent`                                                                  | status marker | `icon`                                                                                 |
| `searchResults`                                     | `{ title: string; url?: string }[]`                                              | none          | `ChainOfThoughtSearchResults`, `ChainOfThoughtSearchResult` (badges with the hostname) |
| `images`                                            | `{ src: string; alt: string; caption?: string }[]`                               | none          | `ChainOfThoughtImage caption`                                                          |
| `children`                                          | `React.ReactNode`                                                                | none          | Other details, such as a `CodeBlock`                                                   |
| `isExpanded`, `defaultIsExpanded`, `onExpandChange` | Blade expand props                                                               | `false`       | (Blade addition) Opens the row's details                                               |

- **Status marker:** each row starts with `TraceItem`'s marker: a dashed ring not started, a grey ring with a blue arc running, a blue dot done, an orange dot waiting, a red dot failed, and a solid grey ring stopped. Thought rows get a grey dot. The blue star sits only on the header while the run works.
- **Action rows:** after the marker comes the verb in grey, then the target in darker text, then a chevron when the row has details (`searchResults`, `images` or `children`). The verb is primary blue while running and red on error. Teams pass the verb for the current state: present tense while running ("Searching payments"), past tense when done ("Searched payments").
- **Thought rows:** `kind="thought"` is plain grey narration between steps ("Checking the refund policy"), lined up with the verbs. They sit at the same level as action rows, not nested, and their grey dot keeps them on the timeline.
- **Details:** an open row shows search results as hostname badges, images with captions, and any `children`, indented under the verb.
- **Interrupted:** after the person presses Stop, unfinished rows show the solid grey ring and "Stopped".

### Plan

The steps an agent intends to take, and how far it has got.

| Blade prop                                          | Type                 | Default  | Maps to                                                  |
| --------------------------------------------------- | -------------------- | -------- | -------------------------------------------------------- |
| `title`                                             | `string`             | required | `PlanTitle` (e.g. "Plan: reconcile settlements")         |
| `description`                                       | `string`             | none     | `PlanDescription` (e.g. "2 of 5 done")                   |
| `children`                                          | QueueItem elements   | required | `PlanContent` steps                                      |
| `isStreaming`                                       | `boolean`            | `false`  | `isStreaming` (running line with shimmer)                |
| `action`                                            | `React.ReactElement` | none     | `PlanAction`. Optional, kept for parity; no designed use |
| `footer`                                            | `React.ReactElement` | none     | `PlanFooter`                                             |
| `isExpanded`, `defaultIsExpanded`, `onExpandChange` | Blade expand props   | `true`   | `defaultOpen`, Collapsible props                         |

A plan starts running as soon as it appears. There is no Start or Pause button:

- **Running.** `isStreaming` is on. The header shows the blue star, the title and the progress ("· 2 of 4 done"). To interrupt, the person uses Stop in the chat input, the same as for any reply.
- **Done.** The blue dot, the title and "· 4 of 4 done". It can fold to the header line.

Steps that change money, such as creating refunds, ask through an approval `Questionnaire` when they are reached, with the exact parameters. That per-step approval is the control that matters, so the plan doesn't ask for a go-ahead of its own. If a team needs one, the agent asks in words and offers `Suggestion`s such as "Go ahead" and "Change the plan".

The header ends with a chevron. The steps are a checklist of `QueueItem`s, the same row `Queue` uses, usually without actions: a dashed circle to do, a blue arc in progress, and a grey check when done, with done steps dimmed. A plan is a to-do list, not a log, so it has no timeline line and no dividers. `PlanTrigger` is not needed: the whole header toggles.

### Task

A titled group of work steps, such as searches and file reads.

| Blade prop                                          | Type                                  | Default       | Maps to                   |
| --------------------------------------------------- | ------------------------------------- | ------------- | ------------------------- |
| `title`                                             | `string`                              | required      | `TaskTrigger title`       |
| `status`                                            | `'running' \| 'completed' \| 'error'` | `'completed'` | Upstream task line status |
| `icon`                                              | `IconComponent`                       | `SearchIcon`  | AI SDK trigger icon       |
| `children`                                          | TraceItem elements                    | required      | `TaskContent`, `TaskItem` |
| `isExpanded`, `defaultIsExpanded`, `onExpandChange` | Blade expand props                    | `false`       | `defaultOpen`             |

The header shows the blue star while the task runs, the blue dot when it's done, or the red dot if it failed, then the title and the step count ("· 3 steps"), like `ChainOfThought`. The steps are `TraceItem`s in the same bordered card. AI SDK `TaskItemFile` (an inline file chip) maps to a `TraceItem` with `FileTextIcon` and `href`, as upstream renders file steps as links.

### Queue, QueueSection and QueueItem

The agent's to-do list, or messages waiting to send, in collapsible sections.

**Queue**: `children` (QueueSection elements), `maxHeight` (default 240 px). Maps to `Queue` and `QueueList`. AI SDK uses 160 px (`max-h-40`), but Blade rows are taller, so 240 px keeps about four rows in view before the list scrolls.

The Queue sits in the same bordered card as `Trace`: `surface.background.gray.intense` fill, `surface.border.gray.muted` thin border, `border.radius.medium`, and no inner padding, so the section bands run edge to edge.

**QueueSection**

| Blade prop                                          | Type               | Default        | Maps to                                                                        |
| --------------------------------------------------- | ------------------ | -------------- | ------------------------------------------------------------------------------ |
| `label`                                             | `string`           | required       | `QueueSectionLabel label`                                                      |
| `count`                                             | `number`           | children count | `QueueSectionLabel count`                                                      |
| `icon`                                              | `IconComponent`    | none           | `QueueSectionLabel icon` (`ListTodoIcon` for to do, `ListChecksIcon` for done) |
| `children`                                          | QueueItem elements | required       | `QueueSectionContent`                                                          |
| `isExpanded`, `defaultIsExpanded`, `onExpandChange` | Blade expand props | `true`         | `QueueSection defaultOpen`                                                     |

Each section opens with a full-width header band (`surface.background.gray.subtle`) holding the icon, the label with its count ("2 to do"), and the chevron at the end, as in `ChainOfThought` and `Plan`. The whole band toggles the section.

**QueueItem**

| Blade prop    | Type                                    | Default     | Maps to                                                     |
| ------------- | --------------------------------------- | ----------- | ----------------------------------------------------------- |
| `title`       | `string`                                | required    | `QueueItemContent`                                          |
| `description` | `string`                                | none        | `QueueItemDescription` (upstream makes the item expandable) |
| `status`      | `'pending' \| 'running' \| 'completed'` | `'pending'` | `completed` boolean, upstream in-progress state             |
| `attachments` | `FileUploadItem` elements               | none        | `QueueItemAttachment`, `QueueItemImage`, `QueueItemFile`    |
| `actions`     | `React.ReactElement` (icon buttons)     | none        | `QueueItemActions`, `QueueItemAction`                       |

Each item is a checklist row, and `Plan` uses the same row for its steps.

- **Marker:** an internal `_ChecklistMarker` (Figma: `_Checklist Marker`), shared by `QueueItem` and therefore `Plan`. It is a 12 px circle with a 1.5 px line. To do is a dashed grey ring (`surface.icon.gray.disabled`). In progress is a grey ring (`surface.border.gray.normal`) with a primary blue arc (`interactive.background.primary.default`) that turns (it stays still with reduced motion). Done is a filled grey circle (`surface.icon.gray.disabled`) with a white check. The shape alone tells the three states apart.
- **Done items** are dimmed (`surface.text.gray.disabled`) instead of struck through, so attention lands on what's left.
- **Layout:** rows have `spacing.2` above and below and `spacing.4` at the sides, with no dividers and no connector line, because a to-do list is not a trace.
- **Screen readers:** each item reads its state ("To do", "In progress", "Done") before the title.
- Actions show on hover or focus on web, and always on touch screens.

### Subagent

One delegated run by another agent: its task, its own tool calls, and its result. Follows upstream's Subagent (a trace line). AI SDK's `Agent` is a configuration card; its parts map to the details.

| Blade prop                                          | Type                            | Default  | Maps to                                       |
| --------------------------------------------------- | ------------------------------- | -------- | --------------------------------------------- |
| `name`                                              | `string`                        | required | `AgentHeader name`                            |
| `state`                                             | The 7 tool states               | required | Upstream mapping from the tool part state     |
| `isInterrupted`                                     | `boolean`                       | `false`  | Upstream "chat stopped" rule                  |
| `model`                                             | `string`                        | none     | `AgentHeader model` (secondary badge)         |
| `tools`                                             | `string[]`                      | none     | `AgentTools`, `AgentTool` (outline badges)    |
| `task`                                              | `string`                        | none     | Upstream delegated task text                  |
| `instructions`                                      | `string`                        | none     | `AgentInstructions`                           |
| `outputSchema`                                      | `string`                        | none     | `AgentOutput schema` (shown in a `CodeBlock`) |
| `children`                                          | `Tool` and `TraceItem` elements | none     | Upstream nested trace                         |
| `result`                                            | `React.ReactNode`               | none     | Upstream final report                         |
| `description`                                       | `string`                        | none     | Duration, e.g. "48s"                          |
| `isExpanded`, `defaultIsExpanded`, `onExpandChange` | Blade expand props              | `false`  | `TraceCollapsible` props                      |

Title follows `Tool`: "Running {name}", "Ran {name}" or "Failed to run {name}". The duration sits beside the title ("· 48s"), as in `ChainOfThought`. When open, the model and tool badges, the task, the card of its tool calls and the result sit under the header with no indent rule. Nested content stays mounted while closed.

### Questionnaire

A short form the agent asks the user to fill in: single choice, multiple choice or free text, one question at a time. Covers upstream's `Questionnaire` and AI SDK's `Question`.

| Blade prop                                                       | Type                                                          | Default                                  | Maps to                                                                            |
| ---------------------------------------------------------------- | ------------------------------------------------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------- |
| `type`                                                           | `'form' \| 'approval'`                                        | `'form'`                                 | (Blade addition) `approval` asks to approve an action instead: see Approvals below |
| `questions`                                                      | `QuestionnaireQuestion[]` (below)                             | required for `form`                      | Upstream `items`, `QuestionnaireItem`                                              |
| `value`, `defaultValue`, `onChange`                              | `Record<string, { selectedValues: string[]; text?: string }>` | empty                                    | AI SDK `value`, `defaultValue`, `onValueChange`                                    |
| `questionIndex`, `defaultQuestionIndex`, `onQuestionIndexChange` | `number`                                                      | `0`                                      | Upstream `item`, `defaultItem`, `onItemChange`                                     |
| `shortcuts`                                                      | `'letters' \| 'numbers' \| 'none'`                            | `'none'`                                 | Upstream `shortcuts`                                                               |
| `onSubmit`                                                       | `({ answers }) => void \| Promise<void>`                      | required                                 | `onSubmit`                                                                         |
| `isDisabled`                                                     | `boolean`                                                     | `false`                                  | AI SDK `disabled`                                                                  |
| `submitText`, `nextText`, `previousText`, `skipText`             | `string`                                                      | `'Submit'`, `'Next'`, `'Back'`, `'Skip'` | Navigation buttons                                                                 |
| `suggestedText`                                                  | `string`                                                      | `'Suggested'`                            | (Blade addition) The tag on a suggested option                                     |

```typescript
type QuestionnaireQuestion = {
  name: string; // QuestionnaireItem name
  title: string; // QuestionnaireTitle, AI SDK QuestionPrompt
  description?: string; // QuestionnaireDescription
  choices?: { value: string; label: string; description?: string; isSuggested?: boolean }[]; // QuestionnaireChoice; isSuggested is a Blade addition
  isMultiple?: boolean; // upstream multiple, AI SDK selectionMode
  hasTextInput?: boolean; // QuestionnaireInput, AI SDK QuestionInput
  isRequired?: boolean; // upstream required (optional questions show Skip)
};
```

- Shows "Question 1 of 3" with a progress bar. Choice rows have a light grey fill (`surface.background.gray.subtle`) and a faint border (`surface.border.gray.muted`). The picked row turns white (`surface.background.gray.intense`) with a dark neutral border (`interactive.border.neutral.highlighted`) and keeps its `Radio` (single choice) or `Checkbox` (multiple choice), so selection never relies on colour alone. An option can show a `description` under its label, and a "Suggested" tag at the end of its row (`isSuggested`). Approvals never show a Suggested tag, so the card never nudges anyone towards Approve.
- Back shows after the first question, Skip only on optional questions, Submit on the last.
- A missing required answer shows an error and moves focus to the choices.
- Built on Blade `Radio`, `Checkbox` and `TextArea` semantics. Web: `fieldset` and `legend`, `aria-invalid`, `aria-keyshortcuts` when shortcuts are on.
- For one quick choice inside an agent message, a `ChipGroup` inside `ChatMessage` is enough. See "When to use which" under Suggestion.
- With `type="approval"` it asks for an approval instead: see Approvals below.

#### Approvals (`type="approval"`)

Asks the merchant to approve or deny a tool call before it runs. It covers upstream's and AI SDK's `Confirmation`. It's always one question, with no progress bar, Back or Skip, and `questions`, `value`, `questionIndex` and `onSubmit` aren't used. These props apply: Products show it at the bottom of the conversation, just above the chat input, as Claude does. It isn't part of `ChatInput`.

| Blade prop                       | Type                                                                     | Default                                           | Maps to                                                                                                    |
| -------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `approval`                       | `{ id: string; isApproved?: boolean; reason?: string }`                  | none                                              | `Confirmation approval`                                                                                    |
| `state`                          | The 7 tool states                                                        | required                                          | `Confirmation state`                                                                                       |
| `title`                          | `string`                                                                 | required                                          | `ConfirmationTitle`, upstream `ItemTitle`                                                                  |
| `description`                    | `string`                                                                 | none                                              | Upstream `ItemDescription`, `ConfirmationRequest`                                                          |
| `onApprove`, `onDeny`            | `({ approvalId }) => void`, `({ approvalId, reason }) => void`           | required                                          | The two `ConfirmationAction` buttons. `reason` is the note from the third choice, AI SDK `approval.reason` |
| `approveText`, `denyText`        | `string`                                                                 | `'Approve'`, `'Deny'`                             | `ConfirmationAction` children                                                                              |
| `denyWithReasonText`             | `string`                                                                 | `'Deny, and tell {agentName} what to do instead'` | (Blade addition) The third choice                                                                          |
| `agentName`                      | `string`                                                                 | `'the agent'`                                     | (Blade addition) Used in the label, "{agentName} needs your approval"                                      |
| `approvalIndex`, `approvalCount` | `number`                                                                 | none                                              | (Blade addition) Queue position, shown as "1 of 3"                                                         |
| `reasonMaxLength`                | `number`                                                                 | `500`                                             | (Blade addition) Limit for the note                                                                        |
| `parameters`                     | `{ label: string; value: string }[]`                                     | none                                              | (Blade addition, see security rules)                                                                       |
| `reversibility`                  | `'readOnly' \| 'reversible' \| 'externallyReversible' \| 'irreversible'` | `'reversible'`                                    | (Blade addition)                                                                                           |
| `expiresAt`, `onExpire`          | `Date`, `({ approvalId }) => void`                                       | none                                              | (Blade addition)                                                                                           |
| `errorText`                      | `string`                                                                 | none                                              | (Blade addition: decision failed to send)                                                                  |

Render rules, as in the AI SDK:

- Nothing renders without `approval`, or while `state` is `input-streaming` or `input-available`.
- The card renders only in `approval-requested`.
- After a decision, the card goes away. The outcome shows in the step's own row in the trace, not in the card: approved goes to running, then the blue dot when done; denied shows the solid grey ring and "Didn't run …" (see `Tool`). AI SDK `ConfirmationAccepted` and `ConfirmationRejected` map to those row states.

Behaviour and visuals:

- **Where it shows.** At the bottom of the conversation, just above the chat input and at its width. The product places it; `ChatInput` has no slot for it. The step in the trace keeps only its orange dot and "Needs approval" badge, as in Claude.
- **Same card as `Questionnaire`.** `surface.background.gray.intense`, a thin `surface.border.gray.subtle` border, `border.radius.medium` and `spacing.5` padding. From the top: the label ("Ray needs your approval", with "· 1 of 3" when several wait), the title and description, the parameters as plain label and value rows, three choice rows (Approve, Deny, and Deny and tell Ray what to do instead), then the "Can't be undone" warning and the expiry on the left and Submit on the right. No icon: upstream's `ItemMedia` is left out.
- **Choose, then submit.** Nothing is selected at first. Keys 1, 2 and 3 pick a choice and Enter submits. Submit with no choice shows "Choose an option to continue." Approve is never pre-selected or auto-focused, so approving takes two deliberate actions.
- **Deny with a note.** The third choice opens a `TextArea` for telling the agent what to do instead. The note goes back as `reason`. It has a limit (`reasonMaxLength`) and a counter; a longer note shows an error and blocks Submit, and is never cut silently. The note is plain text and reaches the agent like any chat message.
- **One at a time.** When several approvals wait, they queue in order with "1 of 3" in the label. Each has its own `approval.id` and expiry. Moving to the next one clears the choice and the note, so a selection never carries over to a different action.
- **No "always allow".** Every action that moves money is asked on its own.
- One Submit disables the card until `state` changes or `errorText` is set, so a decision is never sent twice.
- **Security rules** (part of the component's contract):
  1. The server enforces the approval. `approval.id` must be single-use and tied to the exact parameters, the user, the session and an expiry. The component only reports which choice was submitted, and in a queue it sends only the `approval.id` of the request on screen.
  2. Show exactly what will run. Pass every parameter as the server canonicalised it, as strings. Don't shorten ids or humanise amounts. Values wrap instead of truncating. Invisible and text-direction control characters are shown as visible escapes.
  3. For multi-step actions, ask once for the whole chain and set `reversibility` to the most severe step.
  4. No answer means no action. When `expiresAt` passes, Submit turns off and the card says the request expired.

---

## Changes to existing components

| Component        | Change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Breaking             |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| `ChatInput`      | New optional props: `status`, `maxCount`, `maxSize`, `onFileError`, `dropTarget`, `header`, `tools`, `actionMenu`, `commands`, `onCommandSelect`, `size` (a compact `small`, as in draft PR #4076), `showAmbientBorder`, `clearOnSubmit`, `onVoiceInput`, `helpText`, `showFileUpload` (`hideFileUpload` deprecated). `onSubmit` may return a promise. All optional, so product code doesn't change (see "Ships as an enhancement"). The look moves to the AI Elements design for everyone: an icon-only "+", a neutral Send that appears with text, a blue focus border without a ring, and a lower shadow. **Shipped in #4096**, except `tools`, which waits for `ModelSelector`. | No (looks different) |
| `FileUploadItem` | Takes the Attachment role. Adds `status` values `queued` and `processing`, a `previewSrc` image thumbnail and an `actions` slot. `BladeFile['status']` gains the two values. The compact 32 px chip for `ChatInput` **shipped in #4134** behind the private `_isCompact` prop; the rest is not built yet.                                                                                                                                                                                                                                                                                                                                                                           | No (additive)        |
| `ChatMessage`    | **Response team (reference).** New `header`, `footerActionsVisibility` and `isStreaming` props. `reasoningTraces` renders with `Trace`, so its steps become `TraceItem` rows, folded under the header by default (a visual change: the steps move into a bordered card, still joined by a line). Children stack with a standard gap. Its hard-coded green (`#009E5C`) star, its green done dots and the green loading shimmer move to primary blue theme tokens. Fix the `footerActions` JSDoc: it says "works only when senderType is self", but `DefaultMessageBubble.web.tsx` renders it only for `other`.                                                                       | No                   |
| `IconButton`     | **Response team (reference).** New `isPressed` prop for toggle actions such as thumbs up under a reply. It sets `aria-pressed` and keeps the highlighted background while pressed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | No (additive)        |
| `GenUI`          | The code block uses the public `CodeBlock`. `TEXT` using a public `ChatMessageResponse` is the response team's change.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | No                   |
| `RollingText`    | `ShimmerText` moves to a shared internal used by `ChatMessage`, `TraceItem` and `ReasoningTraces` (replacing its separate `ShimmerOverlay`). Shimmer and Ray rotation stop under reduced motion. The shimmer colour moves from green (`feedback.text.positive.intense`) to primary blue.                                                                                                                                                                                                                                                                                                                                                                                            | No                   |

## New icons

Blade had most icons these components need. These five were missing and are now added to Blade (merged to master): to the Icons page in the Blade DSL Figma file, and to code through `scripts/icons/icons.json` and `yarn generate-icons`, for React web and native. The Svelte versions are not on master yet. They follow Blade's icon style: a 24 px grid, 2 px lines with round ends, exported as one filled path.

| Icon             | Used by                                           |
| ---------------- | ------------------------------------------------- |
| `TerminalIcon`   | General icon (the Terminal component was dropped) |
| `FolderOpenIcon` | General icon (the FileTree component was dropped) |
| `ListTodoIcon`   | Queue (to-do section)                             |
| `ListChecksIcon` | Queue (completed section)                         |
| `WrenchIcon`     | Tool default icon                                 |

Every other icon these components use already exists in Blade. The status markers (dots, rings and the running arc) are drawn shapes, not icons, as in `ChatMessage`.

## Left for the SDK layer

These AI SDK Elements pieces are data or transport logic, not visuals. They stay out of Blade's components and belong to a future Blade SDK:

- `messagesToMarkdown` and `ConversationDownload` (export a conversation). In the meantime, a `Button` and the consumer's own export do the job.
- `PromptInputProvider` and its hooks (`usePromptInputController`, `usePromptInputAttachments`, `useProviderAttachments`, `usePromptInputReferencedSources`).
- Token pricing from a `modelId`, and downloading provider logos.
- Turning SDK message parts into props, and sending approval decisions back.

## Definition of done for each component

A component reaches parity when:

1. Every row in its "Maps to" column is implemented, or marked as covered by another Blade component.
2. Storybook has a story for every state upstream shows, plus a "parity" story placing it next to a screenshot of the upstream reference.
3. Web and native tests cover each state and each callback.
4. Accessibility works as written: roles, labels, keyboard, reduced motion.
5. A page is added to the Blade knowledge base (`packages/blade-plugin/skills/blade/references/components/`) so coding agents use it.

## Owned by the response team (reference)

The AI Elements team owns two things: the chat input (phase 1) and how agent activity is shown (phases 0 and 2). Everything about the answer itself is owned by the response team: the answer text and its markdown, sources, citations, message actions and feedback, branches and the message layout. AI Elements uses their basic response template as it is.

The sections below are kept as reference, so both teams agree on how the pieces meet. They are not part of this RFC's build.

- **Where agent activity goes.** `ChainOfThought`, `Plan`, `Task`, `Queue`, `Tool` and `Subagent` render inside the response template, above the answer, in the order the agent produced them. The template gives them a slot; it doesn't restyle them.
- **What we need from the template:** a slot above the answer for activity, the `isStreaming` state so a `ChainOfThought` can fold when the answer starts, and `ChatMessage`'s `reasoningTraces` rendering through `Trace`.
- **Dropped:** the developer tools from upstream (FileTree, Terminal, StackTrace and TestResults). They serve coding agents, not Razorpay's chat surfaces. `TerminalIcon` and `FolderOpenIcon` are still added as general icons.

### Chat and Message Scroller: not offered

Upstream's Chat pattern (AI SDK `Conversation`, `ConversationContent`, `ConversationEmptyState`, `ConversationScrollButton`) and its Message Scroller primitive are a scrolling container for the thread. Blade does **not** ship one. A Figma review found no need for a conversation interface in the design system, so product teams build their own scroll area around `ChatMessage`, `EmptyState`, `SuggestionGroup` and `ChatInput`.

What teams should keep in mind when they build it:

- Follow a streaming reply only while the person is at the bottom, and stop as soon as they scroll.
- Keep the reading position when older messages load above.
- Offer a way back to the latest message when the person has scrolled up, for example an `IconButton` with `ArrowDownIcon` labelled "Jump to latest message".
- Web: give the list `role="log"` so new messages are announced, or announce them with `LiveAnnouncer`. Native: `ScrollView` with `maintainVisibleContentPosition`.

### ChatMessage (extended)

Covers upstream's Message pattern, Message primitive and Bubble.

| Blade prop                     | Type                           | Status  | Maps to                                                                                                 |
| ------------------------------ | ------------------------------ | ------- | ------------------------------------------------------------------------------------------------------- |
| `senderType`                   | `'self' \| 'other'`            | Exists  | AI SDK `from` (`user` is `self`, `assistant` is `other`). Upstream `align`                              |
| `leading`                      | `React.ReactNode`              | Exists  | `MessageAvatar`                                                                                         |
| `children`                     | `React.ReactNode`              | Exists  | `MessageContent`. Now takes any turn parts: `ChainOfThought`, `Trace`, `ChatMessageResponse`, `Sources` |
| `footerActions`                | `React.ReactElement`           | Exists  | `MessageActions`, `MessageFooter`, `MessageToolbar`                                                     |
| `validationState`, `errorText` | Error props                    | Exists  | `Bubble variant="destructive"`                                                                          |
| `isLoading`, `loadingText`     | Loading props                  | Exists  | Upstream "Thinking…" line, AI SDK `Shimmer`                                                             |
| `header`                       | `string \| React.ReactElement` | **New** | `MessageHeader` (name, time)                                                                            |
| `footerActionsVisibility`      | `'always' \| 'hover'`          | **New** | Claude and Supabase: actions on earlier replies show on hover                                           |
| `isStreaming`                  | `boolean`                      | **New** | Hides `footerActions` while the reply streams, keeping their space                                      |

- Bubble styles: `self` uses the muted bubble, `other` has no bubble (upstream's `ghost`), and errors use the negative style. These are the three Bubble variants AI Elements uses. The other four variants (`default`, `secondary`, `tinted`, `outline`) and Bubble reactions are for person-to-person chat. They are not used by any AI Element, so they are left out.
- Turn parts stack with Blade's standard gap when `children` has more than one element.
- AI SDK `from="system"` maps to a `Marker`, not a `ChatMessage`.

**An assistant turn.** Claude, Linear and Supabase all use this order, so it is the documented pattern:

- **Steps first.** A `ChainOfThought` comes first. While Ray works and no answer text has arrived, the list is open and shows each step. When the first answer text arrives, it folds into one line, "Worked for {duration} · {n} steps", above the answer. People can open it again.
- **Then the answer.** `ChatMessageResponse` comes next, then `Sources` or other parts.
- **Actions.** They are hidden while `isStreaming` is true, but their row keeps its space so the message doesn't jump. On the last assistant message they are always shown (`footerActionsVisibility="always"`). On earlier messages they show on hover and when focus is inside the message (`"hover"`). Touch screens always show them.
- **Thumbs down.** Pressing it records the rating straight away. It also opens a `Popover` titled "What went wrong?", with reason `Chip`s that allow more than one choice, an optional `TextArea` ("Tell us more (optional)") and Cancel and "Submit feedback" buttons. The reasons are extra, so closing the popover still keeps the rating. This is a pattern built from existing components, not a new export.
- Figma: "Chat Message (AI)" shows the working, answering, done (last, earlier, hover) and feedback states.

**ChatMessageGroup** groups consecutive messages from one sender, so only the last shows the avatar. It maps to upstream's `MessageGroup`. Props: `children`.

**ChatMessageResponse** streams markdown. It is `GenUI`'s `TEXT` renderer, made public.

| Blade prop             | Type       | Default                              | Maps to                                            |
| ---------------------- | ---------- | ------------------------------------ | -------------------------------------------------- |
| `children`             | `string`   | required                             | `MessageResponse children`                         |
| `isStreaming`          | `boolean`  | `false`                              | `isAnimating`. Turns on the word-by-word reveal    |
| `allowedLinkPrefixes`  | `string[]` | `['https://', 'http://', 'mailto:']` | `allowedLinkPrefixes` (AI SDK default is `['*']`)  |
| `allowedImagePrefixes` | `string[]` | `[]` (no images)                     | `allowedImagePrefixes` (AI SDK default is `['*']`) |

- Half-finished markdown is repaired while streaming, as `parseIncompleteMarkdown` does.
- Body text uses `surface.text.gray.subtle` and headings `surface.text.gray.normal`, the same as `ChatMessage`'s body text, so a streamed answer looks like any other assistant message.
- Raw HTML is dropped (`skipHtml`, as in `GenUI` today).
- Links and images are safer by default than the AI SDK: model output can contain links, so other link schemes render as text and images are off unless allowed.
- Math and Mermaid diagrams are not supported in v1 (bundle size). AI SDK `components`, `rehypePlugins` and `remarkPlugins` are not offered: Blade owns the rendering.

**Message actions: reuse IconButton**

Upstream's `MessageActions` and `MessageAction` are a row of icon buttons under a reply. Blade already draws this row. The Chat Message component in Figma has it behind `showFooterActions`, and the Storybook "Full Chat Example" passes `IconButton`s into `footerActions`. So there is **no new `ChatMessageActions` or `ChatMessageAction` export**. Teams put `IconButton`s in `footerActions`.

| AI SDK `MessageAction` | Blade                                                     |
| ---------------------- | --------------------------------------------------------- |
| children (icon)        | `IconButton` `icon`                                       |
| `label`                | `accessibilityLabel`                                      |
| `tooltip`              | Wrap the `IconButton` in Blade `Tooltip`                  |
| `onClick`              | `onClick`                                                 |
| feedback toggles       | **New** `isPressed` on `IconButton` (sets `aria-pressed`) |
| `disabled`             | `isDisabled`                                              |
| `MessageActions` (row) | A `Box` with `display="flex"` and `gap="spacing.3"`       |

- Match the Figma footer: `size="medium"`, `emphasis="intense"` and `isHighlighted`, which gives each button a 32 px box. When they show follows `footerActionsVisibility` and `isStreaming` (see the assistant turn rules above). The timestamp sits at the far end of the row.
- `isPressed` is the only addition. It keeps the highlighted background while pressed, so a chosen thumbs up stays visible. Without it, `IconButton` can show feedback only through its icon.
- Spacing differs today: the Figma footer uses 8 px (`spacing.3`) between buttons and the Storybook story uses `spacing.4`. The story should switch to `spacing.3`.

**ChatMessageBranch** shows alternative versions of a reply.

| Blade prop           | Type                        | Default  | Maps to                         |
| -------------------- | --------------------------- | -------- | ------------------------------- |
| `children`           | One element per version     | required | `MessageBranchContent` children |
| `branchIndex`        | `number`                    | none     | (new: controlled)               |
| `defaultBranchIndex` | `number`                    | `0`      | `defaultBranch`                 |
| `onBranchChange`     | `({ branchIndex }) => void` | none     | `onBranchChange`                |

The selector is built in: previous and next buttons ("Previous version", "Next version") around "1 of 3". It wraps around at the ends and hides when there is one version. Covers `MessageBranchSelector`, `MessageBranchPrevious`, `MessageBranchNext` and `MessageBranchPage`.

### Marker

A line inside the conversation that isn't a message: a note ("Explored 4 files") or a divider ("Today"). A line that is still loading ("Thinking…") is a `ChatMessage` with `isLoading` and `loadingText`, not a Marker.

| Blade prop        | Type                                   | Default     | Maps to                           |
| ----------------- | -------------------------------------- | ----------- | --------------------------------- |
| `children`        | `string \| React.ReactNode`            | required    | `MarkerContent`                   |
| `variant`         | `'default' \| 'border' \| 'separator'` | `'default'` | `Marker variant`                  |
| `icon`            | `IconComponent`                        | none        | `MarkerIcon`                      |
| `href`, `onClick` | Link or press props                    | none        | `Marker render` as link or button |

- The `separator` variant is not `role="separator"`, so its label is still read out.

### Sources

A collapsible line listing the links a reply was based on.

| Blade prop                                          | Type                                | Default            | Maps to                     |
| --------------------------------------------------- | ----------------------------------- | ------------------ | --------------------------- |
| `sources`                                           | `{ url: string; title?: string }[]` | required           | `Source href`, `title`      |
| `title`                                             | `string`                            | "Used {n} sources" | `SourcesTrigger count`      |
| `isExpanded`, `defaultIsExpanded`, `onExpandChange` | Blade expand props                  | `false`            | `Sources` Collapsible props |

- Follows upstream: a `TraceItem` with `GlobeIcon`. Each row shows `GlobeIcon`, the title (or the hostname if there is none) and `ArrowUpRightIcon`. Duplicate URLs are removed.
- Links open in a new tab with `rel="noopener noreferrer"` and hidden text "(opens in a new tab)". Only `https` and `http` URLs become links; anything else shows as text.

### InlineCitation

A source pill inside a sentence. Hovering or focusing it shows the source.

| Blade prop | Type                                                                      | Default  | Maps to                                                                            |
| ---------- | ------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------- |
| `children` | `React.ReactNode`                                                         | none     | `InlineCitationText` (the cited words)                                             |
| `sources`  | `{ url: string; title?: string; description?: string; quote?: string }[]` | required | `InlineCitationCardTrigger sources`, `InlineCitationSource`, `InlineCitationQuote` |

- The pill shows the first source's hostname, plus "+N" when there are more (AI SDK trigger).
- The card shows title, URL and description (clamped to 3 lines) and the quote. With several sources it becomes a carousel with "Previous" and "Next" and "1 of 5". This covers all 7 carousel parts.
- Web: Blade `Popover` with `openInteraction="hover"`. It also opens on focus, and its content is reachable by keyboard, which upstream's hover card is not. Native: opens on press.
- Same link rules as `Sources`.

### Checkpoint

A divider after a turn that lets the user go back to that point.

| Blade prop    | Type            | Default        | Maps to                                               |
| ------------- | --------------- | -------------- | ----------------------------------------------------- |
| `label`       | `string`        | required       | `Checkpoint` children, `MarkerContent`                |
| `icon`        | `IconComponent` | `BookmarkIcon` | `CheckpointIcon`                                      |
| `onRestore`   | `() => void`    | none           | `CheckpointTrigger onClick`. Shows the Restore button |
| `restoreText` | `string`        | `'Restore'`    | `CheckpointTrigger` children                          |
| `tooltip`     | `string`        | none           | `CheckpointTrigger tooltip`                           |

Built on `Marker` with `variant="separator"`: the label centred with a line on each side, and a small secondary "Restore" button labelled "Restore to {label}". Restoring is the consumer's job (cut the message list back).

---

# Drawbacks/Constraints

- **Size.** 18 new exports is a lot to build, document and maintain. Phasing spreads the work, and phase 0 makes later phases mostly composition.
- **Not copy-paste compatible with upstream.** Code from upstream's docs won't run unchanged on Blade. The mapping tables make porting mechanical, but it is still porting.
- **Visual drift from upstream.** Blade's look (primary blue running state, Blade icons and type) is deliberately different. "Parity" means the same anatomy and states, not the same pixels.
- **No full syntax highlighting in v1.** Code in languages other than JSON looks plainer than upstream's.
- **Bundle size.** Markdown repair and ANSI parsing add weight. Each needs a bundle-size check (see `rfcs/2023-04-18-bundle-check.md`).

# Alternatives

**Mirror every AI SDK export.** Matching all ~150 export names (`ToolHeader`, `ToolContent`…) would let teams paste upstream examples with only import changes. It was rejected for v1: it goes against how Blade components are built (`StepItem`, `Card`), it lets each team assemble parts differently and drift visually, and it makes Blade's API surface hard to keep consistent. Props-first components with mapping tables keep wiring just as direct.

**Wrap a library.** Use assistant-ui or the AI SDK Elements source under the hood. Rejected: they bring their own state models, Tailwind styling and SDK assumptions, which conflict with "components first, SDK later" and with Blade's styling.

**Parity only for merchant-relevant items.** Skip the four developer tools. Rejected per the goal of full parity, but they are scheduled last.

**Keep the earlier Blade-specific names** (`ToolCall`, `ToolApproval`, `ChatThread`, `PromptSuggestion`). Rejected: matching AI SDK names makes mapping obvious. Upstream's `Confirmation` becomes `Questionnaire` with `type="approval"`, because it uses the same card and parts.

# Adoption strategy

- **Additive only.** Existing `ChatInput`, `ChatMessage` and `GenUI` usage keeps working.
- **Ship by phase.** Phase 0 first, since everything depends on it. Within a phase, components can be built in parallel by different people.
- **Porting guide.** A Storybook page lists every AI SDK Elements export and its Blade equivalent, taken from the "Maps to" columns here.
- **Svelte.** `blade-svelte` follows once the React APIs settle. Its `DotLoader` already exists.
- **SDK later.** A Blade SDK can turn SDK message parts into these props without changing any component API.

# How do we educate people?

- **"Patterns/AI Chat" story** that builds the [Basic Example](#basic-example) end to end, linked from every component's stories.
- **Porting guide** (above) for teams coming from upstream or AI SDK Elements.
- **Copy guidelines.** Trace titles are full sentences in the right tense: "Running…", "Ran…", "Failed to…", "Denied…". Approval titles are questions that name the amount and the target.
- **Terms:**

| Term         | Meaning                                                                                 |
| ------------ | --------------------------------------------------------------------------------------- |
| Trace        | A live list of what the agent did or is doing                                           |
| Tool call    | One action the agent ran, with input and output                                         |
| Approval     | A `Questionnaire` with `type="approval"`: a request to approve an action before it runs |
| Conversation | One chat thread. Teams build its scroll area                                            |
| Suggestion   | A ready-made prompt sent with one press                                                 |
| Marker       | A line in the conversation that isn't a message                                         |

# Open Questions

1. **D1 sign-off.** Props-first components with mapping tables, or mirror the AI SDK's export names?
2. **Names.** `ContextUsage` vs `Context`, `SuggestionGroup` vs `Suggestions`?
3. **Syntax highlighting.** Add a pluggable highlighter to `CodeBlock` later (lazy-loaded Shiki), or keep JSON and ANSI only?
4. **Tool states.** Is using the AI SDK's seven state strings acceptable for Razorpay's own agent backends?
5. **Designs.** The AI Elements page in Figma covers every component except `ModelSelector` and `ContextUsage`, which are designed next. Do the existing designs need review before phase 0 starts?
6. **Public Shimmer.** Should the shared shimmer also become a public `Shimmer` export for teams that need it outside chat?
7. **Step progress.** Should `TraceItem` and `QueueItem` take an optional `progress` value (0 to 1), so the running arc fills to show how far a step has got ("3 of 5 pages read") instead of only turning?
8. **Public compact chip.** Should `FileUploadItem`'s compact chip become public (as `isCompact`, or a `variant`) for teams that show attachments outside `ChatInput`? It is private today.

# References

- AI SDK Elements: https://elements.ai-sdk.dev/
- AI SDK Elements source: https://github.com/vercel/ai-elements
- Shipped so far: PR #4096 (`ChatInput`), PR #4134 (`FileUploadItem` compact chip)
- Existing Blade code: `ChatInput/`, `ChatMessage/ReasoningTraces.web.tsx`, `ChatMessage/DefaultMessageBubble.web.tsx`, `GenUI/GenUIComponents.web.tsx`, `GenUI/GenUISchemaRenderer.web.tsx`, `RollingText/RollingText.web.tsx`, `TreeView/`, `Popover/`, `Dropdown/`, `ProgressBar/`, `EmptyState/`, `LiveAnnouncer/`
- Security guidance applied: `genai/agent-authorization-governance`, `genai/model-input-output-controls`, `validation/untrusted-input`
