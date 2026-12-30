import type { StoryFn, Meta } from '@storybook/react-vite';
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ChatInput } from '../ChatInput';
import type { ChatInputProps } from '../types';
import type { BladeFileList } from '~components/FileUpload/types';
import { Box } from '~components/Box';
import { Heading, Text } from '~components/Typography';
import { getStyledPropsArgTypes } from '~components/Box/BaseBox/storybookArgTypes';
import StoryPageWrapper from '~utils/storybook/StoryPageWrapper';
import { Sandbox } from '~utils/storybook/Sandbox';
import { ChatMessage } from '~components/ChatMessage';
import { FileTextIcon, GlobeIcon, PaperclipIcon, RayIcon } from '~components/Icons';
import { Card, CardBody } from '~components/Card';
import { Radio, RadioGroup } from '~components/Radio';
import { Move } from '~components/Move';
import { Badge } from '~components/Badge';
import { isReactNative } from '~utils';
import { Tag } from '~components/Tag';
import { MenuDivider, MenuHeader, MenuItem, MenuOverlay } from '~components/Menu';

/** Native onFileChange fires before pick with the current list — simulate a picked file for Storybook. */
const createMockNativeAttachment = (index: number): BladeFileList[0] =>
  ({
    id: `native-mock-${Date.now()}-${index}`,
    name: `attachment-${index}.pdf`,
    size: 1024,
    status: 'success',
  } as BladeFileList[0]);

const handlePlatformFileChange = (
  setFiles: React.Dispatch<React.SetStateAction<BladeFileList>>,
): ((args: { fileList: BladeFileList }) => void) => {
  return ({ fileList }) => {
    if (isReactNative()) {
      setFiles((prev) => [...prev, createMockNativeAttachment(prev.length + 1)]);
      return;
    }
    setFiles(fileList);
  };
};

const Page = (): React.ReactElement => {
  return (
    <StoryPageWrapper
      componentName="ChatInput"
      componentDescription="ChatInput is an input component designed for AI chat interfaces. It combines a textarea, file upload, ghost suggestion autocomplete, and a submit action into a single composable input."
      apiDecisionLink={null}
      figmaURL="https://www.figma.com/design/QjSexUED296OBCwWwhYKQE/agenticSpark?node-id=116756-67218&m=dev"
    >
      <Heading size="large">Usage</Heading>
      <Sandbox showConsole>
        {`
        import { ChatInput } from '@razorpay/blade/components';
        
        function App() {
          return (
            <ChatInput
              placeholder="Ask a question..."
              onSubmit={({ value }) => console.log('Submitted:', value)}
            />
          )
        }

        export default App;
      `}
      </Sandbox>
    </StoryPageWrapper>
  );
};

export default {
  title: 'Components/ChatInput',
  component: ChatInput,
  tags: ['autodocs'],
  argTypes: {
    ...getStyledPropsArgTypes(),
  },
  parameters: {
    docs: {
      page: Page,
    },
  },
} as Meta<ChatInputProps>;

const ChatInputTemplate: StoryFn<typeof ChatInput> = (args) => {
  return (
    <Box maxWidth="600px">
      <ChatInput {...args} />
    </Box>
  );
};

export const Default = ChatInputTemplate.bind({});
Default.storyName = 'Default';
Default.args = {
  placeholder: 'Ask a question...',
};

export const WithPlaceholder = ChatInputTemplate.bind({});
WithPlaceholder.storyName = 'With Placeholder';
WithPlaceholder.args = {
  placeholder: 'Type your message here...',
};

export const Disabled = ChatInputTemplate.bind({});
Disabled.storyName = 'Disabled';
Disabled.args = {
  placeholder: 'Ask a question...',
  isDisabled: true,
};

export const WithGhostSuggestions: StoryFn<typeof ChatInput> = () => {
  return (
    <Box maxWidth="600px">
      <ChatInput
        placeholder="Ask a question..."
        suggestions={[
          'Ask Ray anything related to Razorpay',
          'Show me recent transactions',
          'Help me set up webhooks',
        ]}
        onSuggestionAccept={({ suggestion }) => {
          console.log('Accepted suggestion:', suggestion);
        }}
        onSubmit={({ value }) => console.log('Submitted:', value)}
      />
    </Box>
  );
};
WithGhostSuggestions.storyName = 'With Ghost Suggestions';

export const WithFileUpload: StoryFn<typeof ChatInput> = () => {
  const [files, setFiles] = useState<BladeFileList>([]);

  return (
    <Box maxWidth="600px" display="flex" flexDirection="column" gap="spacing.5">
      <ChatInput
        placeholder="Ask a question..."
        fileList={files}
        onFileChange={handlePlatformFileChange(setFiles)}
        onFileRemove={({ file }) => setFiles((prev) => prev.filter((f) => f.id !== file.id))}
        accept=".jpg,.png,.pdf,.xlsx"
        onSubmit={({ value, fileList }) => {
          console.log('Submitted:', value, 'Files:', fileList);
          setFiles([]);
        }}
      />
      <Text size="small" color="surface.text.gray.muted">
        Attached files: {files.length}
        {isReactNative()
          ? ' (native: tap upload to attach a mock file — wire your own picker in app code)'
          : ''}
      </Text>
    </Box>
  );
};
WithFileUpload.storyName = 'With File Upload';

export const WithValidationError: StoryFn<typeof ChatInput> = () => {
  const [validationState, setValidationState] = useState<'error' | 'none'>('none');
  const [errorText, setErrorText] = useState('Something went wrong. Please try again.');

  return (
    <Box
      maxWidth="600px"
      paddingTop="spacing.8"
      display="flex"
      flexDirection="column"
      gap="spacing.5"
    >
      <ChatInput
        placeholder="Ask a question..."
        validationState={validationState}
        errorText={errorText}
        onErrorDismiss={() => setValidationState('none')}
        onSubmit={({ value }) => {
          console.log('value', value);
          setErrorText(`"${value}"? What is even that. Ask better questions`);
          setValidationState('error');
        }}
      />
    </Box>
  );
};
WithValidationError.storyName = 'With Validation Error';

export const StopGeneration: StoryFn<typeof ChatInput> = () => {
  const [isGenerating, setIsGenerating] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  return (
    <Box maxWidth="600px" display="flex" flexDirection="column" gap="spacing.5">
      <ChatInput
        placeholder="Ask a question..."
        status={isGenerating ? 'streaming' : 'ready'}
        onSubmit={({ value }) => {
          console.log('Submitted:', value);
          const controller = new AbortController();
          abortRef.current = controller;
          setIsGenerating(true);
          setTimeout(() => {
            setIsGenerating(false);
          }, 5000);
        }}
        onStop={() => {
          console.log('Stopped generation');
          abortRef.current?.abort();
          setIsGenerating(false);
        }}
      />
      <Text size="small" color="surface.text.gray.muted">
        {isGenerating ? 'Generating... (auto-stops in 5s)' : 'Ready'}
      </Text>
    </Box>
  );
};
StopGeneration.storyName = 'Stop Generation';

export const FullFeatured: StoryFn<typeof ChatInput> = () => {
  const [text, setText] = useState('');
  const [files, setFiles] = useState<BladeFileList>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const handleSubmit = ({ value, fileList }: { value: string; fileList: BladeFileList }): void => {
    console.log('Submitted:', value, 'Files:', fileList);
    const controller = new AbortController();
    abortRef.current = controller;
    setIsGenerating(true);
    setText('');
    setFiles([]);

    setTimeout(() => {
      setIsGenerating(false);
    }, 3000);
  };

  return (
    <Box maxWidth="600px">
      <ChatInput
        value={text}
        onChange={({ value }) => setText(value)}
        onSubmit={handleSubmit}
        placeholder="Ask a question..."
        status={isGenerating ? 'streaming' : 'ready'}
        onStop={() => {
          abortRef.current?.abort();
          setIsGenerating(false);
        }}
        fileList={files}
        onFileChange={handlePlatformFileChange(setFiles)}
        onFileRemove={({ file }) => setFiles((prev) => prev.filter((f) => f.id !== file.id))}
        accept=".jpg,.png,.pdf,.xlsx"
        suggestions={[
          'How do I integrate payment gateway?',
          'Show me recent transactions',
          'Help me set up webhooks',
        ]}
        onSuggestionAccept={({ suggestion }) => {
          setText(suggestion);
        }}
      />
    </Box>
  );
};
FullFeatured.storyName = 'Full Featured';

export const PasteImageUpload: StoryFn<typeof ChatInput> = () => {
  const [files, setFiles] = useState<BladeFileList>([]);

  return (
    <Box maxWidth="600px" display="flex" flexDirection="column" gap="spacing.8">
      <ChatInput
        placeholder="Try pasting an image here..."
        fileList={files}
        onFileChange={handlePlatformFileChange(setFiles)}
        onFileRemove={({ file }) => setFiles((prev) => prev.filter((f) => f.id !== file.id))}
        accept="image/*"
        onSubmit={({ value, fileList }) => {
          console.log('Submitted:', value, 'Files:', fileList);
          setFiles([]);
        }}
      />
      {!isReactNative() && (
        <Box display="flex" flexDirection="column" gap="spacing.3">
          <Text size="small" color="surface.text.gray.muted">
            Right-click the image below and copy it, then paste (Ctrl/Cmd+V) into the input above.
          </Text>
          <img
            src="https://picsum.photos/300/200"
            alt="Sample"
            style={{ width: 300, borderRadius: 8 }}
          />
        </Box>
      )}
    </Box>
  );
};
PasteImageUpload.storyName = 'Paste Image Upload';

// ─── AI Elements: compact variant, status, context, menu, commands, files, ambient border ───

export const CompactSize: StoryFn<typeof ChatInput> = () => {
  const [value, setValue] = useState('');
  return (
    <Box maxWidth="360px">
      <ChatInput
        variant="compact"
        placeholder="Ask Ray anything"
        value={value}
        onChange={({ value: newValue }) => setValue(newValue)}
        onSubmit={() => setValue('')}
        accessibilityLabel="Compact chat input"
      />
      <Text marginTop="spacing.3" size="small" color="surface.text.gray.muted">
        Starts as one 44 px row and opens into the full layout once the text wraps.
      </Text>
    </Box>
  );
};
CompactSize.storyName = 'Compact Size';

export const Variants: StoryFn<typeof ChatInput> = () => {
  const looks: { title: string; description: string; props: Partial<ChatInputProps> }[] = [
    {
      title: 'Default',
      description: 'Text above a toolbar. Empty: 96 px.',
      props: { variant: 'default' },
    },
    {
      title: 'Compact',
      description: 'One 44 px row with 28 px buttons. Opens into default once the text wraps.',
      props: { variant: 'compact' },
    },
    {
      title: 'Floating',
      description:
        'One 56 px row with 32 px buttons and the high raised shadow. Grows a little on focus.',
      props: { variant: 'floating' },
    },
  ];
  return (
    <Box display="flex" flexDirection="column" gap="spacing.8" maxWidth="622px">
      {looks.map(({ title, description, props }) => (
        <Box key={title} display="flex" flexDirection="column" gap="spacing.3">
          <Box>
            <Text weight="semibold">{title}</Text>
            <Text size="small" color="surface.text.gray.muted">
              {description}
            </Text>
          </Box>
          <ChatInput
            {...props}
            placeholder="Ask Ray anything"
            accessibilityLabel={`${title} chat input`}
          />
        </Box>
      ))}
      <Text size="small" color="surface.text.gray.muted">
        Send always shows: disabled secondary while the box is empty, black once there is text. The
        paperclip sits on the left of its own toolbar row, and on the right when it shares the row
        with the text. With reduced motion the floating bar does not grow. The deprecated size prop
        still works: size=&quot;small&quot; is the compact variant.
      </Text>
    </Box>
  );
};
Variants.storyName = 'Variants';

export const SendIconDirection: StoryFn<typeof ChatInput> = () => {
  return (
    <Box display="flex" flexDirection="column" gap="spacing.8" maxWidth="622px">
      <Box display="flex" flexDirection="column" gap="spacing.3">
        <Text size="small" weight="semibold">
          Starts a chat
        </Text>
        <ChatInput
          sendIconDirection="right"
          defaultValue="Why is my payout on hold?"
          placeholder="Ask Ray anything"
          accessibilityLabel="Chat input that starts a chat"
        />
      </Box>
      <Box display="flex" flexDirection="column" gap="spacing.3">
        <Text size="small" weight="semibold">
          Inside a chat
        </Text>
        <ChatInput
          variant="floating"
          defaultValue="And last week?"
          placeholder="Ask a follow-up"
          accessibilityLabel="Chat input inside a chat"
        />
      </Box>
      <Text size="small" color="surface.text.gray.muted">
        sendIconDirection=&quot;right&quot; when the input starts a chat, for example on a home
        page. The default &quot;up&quot; inside a chat, where the message goes up into the thread.
      </Text>
    </Box>
  );
};
SendIconDirection.storyName = 'Send Icon Direction';

export const VoiceInputAndHelpText: StoryFn<typeof ChatInput> = () => {
  const [value, setValue] = useState('');
  const [isListening, setIsListening] = useState(false);
  const helpText = 'Ray is AI and can make mistakes. Please check important information';
  const listen = (): void => {
    // a real product would record here and turn the speech into text
    setIsListening(true);
    setTimeout(() => {
      setValue('Why is ₹46K on hold?');
      setIsListening(false);
    }, 1200);
  };
  return (
    <Box display="flex" flexDirection="column" gap="spacing.8" maxWidth="600px">
      <ChatInput
        placeholder="Ask Ray about orders, failures or reports"
        accessibilityLabel="Chat input with voice"
        value={value}
        onChange={({ value: newValue }) => setValue(newValue)}
        onSubmit={() => setValue('')}
        onVoiceInput={listen}
      />
      <Box maxWidth="360px">
        <ChatInput
          variant="compact"
          placeholder="Ask anything..."
          accessibilityLabel="Compact chat input with voice and help text"
          onVoiceInput={listen}
          helpText={helpText}
        />
      </Box>
      <Text size="small" color="surface.text.gray.muted">
        {isListening
          ? 'Listening...'
          : 'onVoiceInput adds a mic just before Send. helpText adds a muted line under the box.'}
      </Text>
    </Box>
  );
};
VoiceInputAndHelpText.storyName = 'Voice Input and Help Text';

export const RequestStatus: StoryFn<typeof ChatInput> = () => {
  const statuses: NonNullable<ChatInputProps['status']>[] = [
    'ready',
    'submitted',
    'streaming',
    'error',
  ];
  return (
    <Box display="flex" flexDirection="column" gap="spacing.7" maxWidth="600px">
      {statuses.map((status) => (
        <Box key={status} display="flex" flexDirection="column" gap="spacing.3">
          <Text size="small" weight="semibold">
            status=&quot;{status}&quot;
          </Text>
          <ChatInput
            status={status}
            defaultValue={status === 'ready' || status === 'error' ? 'Refund pay_Qx81Lm2' : ''}
            placeholder="Ask a follow-up"
            accessibilityLabel={`Chat input, ${status}`}
            onSubmit={({ value }) => console.log('Submitted:', value)}
            onStop={() => console.log('Stopped')}
          />
        </Box>
      ))}
    </Box>
  );
};
RequestStatus.storyName = 'Request Status';

export const ContextAndActionMenu: StoryFn<typeof ChatInput> = () => {
  const [contexts, setContexts] = useState(['pay_Qx81Lm2', 'Settlements · Oct 2026']);
  return (
    <Box maxWidth="600px">
      <ChatInput
        placeholder="Ask Ray anything about your payments"
        accessibilityLabel="Chat input with context"
        header={
          contexts.length ? (
            <>
              {contexts.map((context) => (
                <Tag
                  key={context}
                  onDismiss={() => setContexts((items) => items.filter((item) => item !== context))}
                >
                  {context}
                </Tag>
              ))}
            </>
          ) : undefined
        }
        actionMenu={({ openFilePicker }) => (
          <MenuOverlay>
            <MenuItem title="Upload files" leading={<PaperclipIcon />} onClick={openFilePicker} />
            <MenuItem title="Add a payment, order or settlement" leading={<FileTextIcon />} />
            <MenuDivider />
            <MenuHeader title="Tools" />
            <MenuItem title="Web search" leading={<GlobeIcon />} trailing="Off" />
          </MenuOverlay>
        )}
      />
    </Box>
  );
};
ContextAndActionMenu.storyName = 'Context Chips and + Menu';

export const SlashCommands: StoryFn<typeof ChatInput> = () => {
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <Box maxWidth="600px" paddingTop="200px">
      <ChatInput
        placeholder="Type / for commands"
        accessibilityLabel="Chat input with commands"
        commands={[
          {
            value: 'refund',
            title: 'refund',
            description: 'Refund a payment, in full or in part',
          },
          {
            value: 'report',
            title: 'report',
            description: 'Download a payments or settlements report',
          },
          { value: 'resend-link', title: 'resend-link', description: 'Send a payment link again' },
        ]}
        onCommandSelect={({ value }) => setPicked(value)}
      />
      <Text marginTop="spacing.3" size="small" color="surface.text.gray.muted">
        {picked
          ? `Picked: ${picked}`
          : 'Type / to open the list. Arrow keys move, Enter picks, Esc closes.'}
      </Text>
    </Box>
  );
};
SlashCommands.storyName = 'Slash Commands';

export const FileLimitsAndDrop: StoryFn<typeof ChatInput> = () => {
  const [files, setFiles] = useState<BladeFileList>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  return (
    <Box maxWidth="600px">
      <ChatInput
        placeholder="Drop files anywhere on this page"
        accessibilityLabel="Chat input with file limits"
        accept="image/*,.pdf"
        maxCount={3}
        maxSize={5 * 1024 * 1024}
        dropTarget="page"
        fileList={files}
        onFileChange={({ fileList }) => {
          setFileError(null);
          setFiles(fileList);
        }}
        onFileRemove={({ file }) => setFiles((items) => items.filter((f) => f.id !== file.id))}
        onFileError={({ message }) => setFileError(message)}
      />
      <Text
        marginTop="spacing.3"
        size="small"
        color={fileError ? 'feedback.text.negative.intense' : 'surface.text.gray.muted'}
      >
        {fileError ??
          'Images and PDFs, up to 3 files of 5 MB each. These checks only guide people; the server must check every file too.'}
      </Text>
    </Box>
  );
};
FileLimitsAndDrop.storyName = 'File Limits and Drop';

export const AmbientBorder: StoryFn<typeof ChatInput> = () => {
  return (
    <Box display="flex" flexDirection="column" gap="spacing.7" maxWidth="600px">
      <ChatInput
        showAmbientBorder
        placeholder="Ask Ray anything about your payments"
        accessibilityLabel="Chat input with ambient border"
      />
      <ChatInput
        showAmbientBorder
        variant="compact"
        placeholder="Ask Ray anything"
        accessibilityLabel="Compact chat input with ambient border"
      />
      <Text size="small" color="surface.text.gray.muted">
        The streak goes around once every 15 seconds. Point at a box or click into it and the light
        fades out, so hover and focus show only their own border. With reduced motion, nothing
        moves.
      </Text>
    </Box>
  );
};
AmbientBorder.storyName = 'Ambient Border';

export const AIComposer: StoryFn<typeof ChatInput> = () => {
  const [status, setStatus] = useState<NonNullable<ChatInputProps['status']>>('ready');
  const [lastMessage, setLastMessage] = useState<string | null>(null);
  const [hasContext, setHasContext] = useState(true);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  return (
    <Box maxWidth="640px" paddingTop="200px">
      {lastMessage ? (
        <Text marginBottom="spacing.5" size="medium">
          You: {lastMessage}
        </Text>
      ) : null}
      <ChatInput
        showAmbientBorder
        status={status}
        placeholder="Ask Ray anything about your payments"
        accessibilityLabel="AI composer"
        header={
          hasContext ? <Tag onDismiss={() => setHasContext(false)}>pay_Qx81Lm2</Tag> : undefined
        }
        actionMenu={
          <MenuOverlay>
            <MenuItem title="Upload files" leading={<PaperclipIcon />} />
            <MenuItem title="Add a payment, order or settlement" leading={<FileTextIcon />} />
          </MenuOverlay>
        }
        commands={[
          {
            value: 'refund',
            title: 'refund',
            description: 'Refund a payment, in full or in part',
          },
          {
            value: 'report',
            title: 'report',
            description: 'Download a payments or settlements report',
          },
        ]}
        clearOnSubmit
        onSubmit={({ value }) =>
          new Promise<void>((resolve) => {
            setLastMessage(value);
            setStatus('submitted');
            timers.current.push(
              setTimeout(() => {
                setStatus('streaming');
                resolve();
              }, 800),
              setTimeout(() => setStatus('ready'), 3200),
            );
          })
        }
        onStop={() => setStatus('ready')}
      />
    </Box>
  );
};
AIComposer.storyName = 'AI Composer';

// ─── Product Usecase: Chat Experience ───────────────────────────────────────

type ChatMsg = {
  id: string;
  senderType: 'self' | 'other';
  content: string | React.ReactNode;
  messageType?: 'default' | 'last';
  isLoading?: boolean;
  isStreaming?: boolean;
  loadingTexts?: string[];
  validationState?: 'error' | 'none';
  errorText?: string;
};

type MockResponseResult =
  | { type: 'text'; text: string }
  | { type: 'rich'; content: React.ReactNode }
  | { type: 'error' };

const simulateStream = (
  text: string,
  signal: AbortSignal,
  onChunk: (partial: string) => void,
  onDone: () => void,
): void => {
  const words = text.split(' ');
  let i = 0;
  const tick = (): void => {
    if (signal.aborted) return;
    if (i < words.length) {
      onChunk(words.slice(0, i + 1).join(' '));
      i++;
      setTimeout(tick, 45);
    } else {
      onDone();
    }
  };
  tick();
};

const INITIAL_MESSAGES: ChatMsg[] = [
  {
    id: 'msg-agent-1',
    senderType: 'other',
    content:
      'Hello! This is a basic demo with ChatInput and ChatMessage components of Blade design system. You can accept the suggestions with tab in input to see different types of responses. Try adding more than 3 files in FileUpload to see error from file upload.',
  },
];

const LOADING_TEXTS = [
  'Analyzing your request...',
  'Fetching relevant details...',
  'Preparing your response...',
  'Almost there...',
];

const WebhookResponseCard = (): React.ReactElement => (
  <Card>
    <CardBody>
      <Box display="flex" gap="spacing.4" flexDirection="column">
        <Text variant="body" size="medium" weight="semibold">
          Set up your webhook endpoint
        </Text>
        <Text variant="body" size="small" color="surface.text.gray.muted">
          Choose where to receive Razorpay webhook events:
        </Text>
        <RadioGroup label="Webhook destination">
          <Radio value="existing">Use an existing server endpoint</Radio>
          <Radio value="serverless">Deploy a serverless function</Radio>
          <Radio value="ngrok">Use ngrok for local testing</Radio>
        </RadioGroup>
        <Text variant="body" size="small" color="surface.text.gray.muted">
          After selecting, I&apos;ll walk you through the configuration steps.
        </Text>
      </Box>
    </CardBody>
  </Card>
);

const TransactionsCard = (): React.ReactElement => (
  <Box display="flex" flexDirection="column" gap="spacing.3">
    <Text variant="body" size="medium">
      Here are your last 3 transactions:
    </Text>
    {[
      { id: 'pay_PQR123', amount: '₹2,499', status: 'positive' as const, label: 'Captured' },
      { id: 'pay_ABC456', amount: '₹750', status: 'positive' as const, label: 'Captured' },
      { id: 'pay_XYZ789', amount: '₹12,000', status: 'negative' as const, label: 'Failed' },
    ].map((txn) => (
      <Box
        key={txn.id}
        display="flex"
        justifyContent="space-between"
        alignItems="center"
        paddingX="spacing.3"
        paddingY="spacing.2"
      >
        <Box display="flex" flexDirection="column">
          <Text variant="body" size="small" weight="semibold">
            {txn.id}
          </Text>
          <Text variant="body" size="small" color="surface.text.gray.muted">
            {txn.amount}
          </Text>
        </Box>
        <Badge color={txn.status}>{txn.label}</Badge>
      </Box>
    ))}
  </Box>
);

const getMockResponse = (userMessage: string): MockResponseResult => {
  const lower = userMessage.toLowerCase();

  if (/webhook/i.test(lower)) {
    return { type: 'rich', content: <WebhookResponseCard /> };
  }

  if (/transaction|payment history|recent/i.test(lower)) {
    return { type: 'rich', content: <TransactionsCard /> };
  }

  if (/error|fail|broken|not working/i.test(lower)) {
    return { type: 'error' };
  }

  if (/integrate|integration|sdk|api key/i.test(lower)) {
    return {
      type: 'text',
      text:
        'To integrate Razorpay, start by signing up and grabbing your API keys from the Dashboard. Then install the SDK by running npm install razorpay in your project. Next, initialize the SDK with your key_id and key_secret. After that, create an Order using the Orders API, and finally open the Razorpay Checkout on your frontend to accept payments. Would you like a code snippet for a specific language or framework?',
    };
  }

  return {
    type: 'text',
    text:
      "That's a great question! Razorpay provides comprehensive APIs, SDKs, and a developer dashboard to help you build and manage payments seamlessly. Is there a specific area you'd like to dive deeper into — like subscriptions, refunds, or settlements?",
  };
};

const startResponse = (
  responseId: string,
  userMsgId: string | null,
  value: string,
  signal: AbortSignal,
  setMessages: React.Dispatch<React.SetStateAction<ChatMsg[]>>,
  setIsGenerating: (v: boolean) => void,
): void => {
  if (signal.aborted) return;
  const result = getMockResponse(value);

  if (result.type === 'error') {
    setMessages((prev) =>
      prev
        .filter((msg) => msg.id !== responseId)
        .map((msg) =>
          msg.id === userMsgId
            ? {
                ...msg,
                validationState: 'error' as const,
                errorText: 'Message failed to send. Tap to retry.',
              }
            : msg,
        ),
    );
    setIsGenerating(false);
    return;
  }

  if (result.type === 'rich') {
    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === responseId
          ? { ...msg, isLoading: false, loadingTexts: undefined, content: result.content }
          : msg,
      ),
    );
    setIsGenerating(false);
    return;
  }

  // Text response — transition loading → streaming
  setMessages((prev) =>
    prev.map((msg) =>
      msg.id === responseId
        ? { ...msg, isLoading: false, loadingTexts: undefined, isStreaming: true, content: '' }
        : msg,
    ),
  );

  simulateStream(
    result.text,
    signal,
    (partial) => {
      setMessages((prev) =>
        prev.map((msg) => (msg.id === responseId ? { ...msg, content: partial } : msg)),
      );
    },
    () => {
      if (signal.aborted) return;
      setMessages((prev) =>
        prev.map((msg) => (msg.id === responseId ? { ...msg, isStreaming: false } : msg)),
      );
      setIsGenerating(false);
    },
  );
};

export const ProductUsecaseChatExperience: StoryFn<typeof ChatInput> = () => {
  const [messages, setMessages] = useState<ChatMsg[]>(INITIAL_MESSAGES);
  const [text, setText] = useState('');
  const [files, setFiles] = useState<BladeFileList>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [inputErrorText, setInputErrorText] = useState<string | undefined>(undefined);
  const abortRef = useRef<AbortController | null>(null);
  const scrollAnchorRef = useRef<HTMLDivElement | null>(null);

  const suggestions = [
    'Set up webhooks',
    'Invalid PAN Number',
    'Show me Error',
    'How do I integrate payments?',
    'Show recent transactions',
  ];

  useEffect(() => {
    if (!isReactNative()) {
      scrollAnchorRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const handleRetry = useCallback((failedMsgId: string, originalContent: string) => {
    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === failedMsgId ? { ...msg, validationState: 'none', errorText: undefined } : msg,
      ),
    );
    const responseId = `msg-response-${Date.now()}`;
    const controller = new AbortController();
    abortRef.current = controller;
    setIsGenerating(true);
    setMessages((prev) => [
      ...prev,
      {
        id: responseId,
        senderType: 'other',
        isLoading: true,
        loadingTexts: LOADING_TEXTS,
        content: '',
      },
    ]);
    setTimeout(() => {
      startResponse(
        responseId,
        failedMsgId,
        originalContent,
        controller.signal,
        setMessages,
        setIsGenerating,
      );
    }, 1200);
  }, []);

  const handleSubmit = useCallback(
    ({ value, fileList }: { value: string; fileList: BladeFileList }) => {
      if (value.trim().toLowerCase() === 'invalid pan number') {
        setInputErrorText(
          `"${value.trim()}" is not a valid PAN number. Please enter a valid 10-character PAN.`,
        );
        return;
      } else {
        setInputErrorText(undefined);
      }

      const userMsgId = `msg-user-${Date.now()}`;
      const responseId = `msg-response-${Date.now() + 1}`;

      setMessages((prev) => [
        ...prev,
        {
          id: userMsgId,
          senderType: 'self',
          content: fileList.length > 0 ? `${value} [+${fileList.length} file(s)]` : value,
          messageType: 'last',
          validationState: 'none',
        },
        {
          id: responseId,
          senderType: 'other',
          isLoading: true,
          loadingTexts: LOADING_TEXTS,
          content: '',
        },
      ]);

      setText('');
      setFiles([]);

      const controller = new AbortController();
      abortRef.current = controller;
      setIsGenerating(true);

      setTimeout(() => {
        startResponse(
          responseId,
          userMsgId,
          value,
          controller.signal,
          setMessages,
          setIsGenerating,
        );
      }, 1200);
    },
    [],
  );

  const handleStop = useCallback(() => {
    abortRef.current?.abort();
    setMessages((prev) =>
      prev.map((msg) =>
        msg.isLoading || msg.isStreaming
          ? {
              ...msg,
              isLoading: false,
              isStreaming: false,
              loadingTexts: undefined,
              content: msg.isStreaming
                ? `${msg.content as string} [stopped]`
                : 'Generation was stopped.',
            }
          : msg,
      ),
    );
    setIsGenerating(false);
  }, []);

  return (
    <Box
      display="flex"
      flexDirection="column"
      height="640px"
      width="720px"
      marginX="auto"
      overflow="hidden"
      backgroundColor="surface.background.gray.intense"
    >
      {/* Header */}
      <Box
        display="flex"
        alignItems="center"
        gap="spacing.3"
        padding="spacing.4"
        borderBottomWidth="thin"
        borderBottomColor="surface.border.gray.muted"
      >
        <RayIcon size="xlarge" color="surface.icon.onSea.onSubtle" />
        <Box display="flex" flexDirection="column">
          <Text variant="body" size="medium" weight="semibold">
            Ray
          </Text>
          <Text variant="body" size="small" color="surface.text.gray.muted">
            {isGenerating ? 'Typing...' : 'Razorpay AI Assistant'}
          </Text>
        </Box>
      </Box>

      {/* Messages area */}
      <Box
        flex="1"
        overflow="auto"
        padding="spacing.5"
        display="flex"
        flexDirection="column"
        gap="spacing.4"
      >
        {messages.map((msg) => (
          <Move isVisible motionTriggers={['mount']} type="inout" key={msg.id}>
            <Box
              display="flex"
              flexDirection="column"
              alignItems={msg.senderType === 'self' ? 'flex-end' : 'flex-start'}
            >
              <ChatMessage
                senderType={msg.senderType}
                messageType={msg.messageType}
                isLoading={msg.isLoading}
                loadingText={msg.loadingTexts}
                validationState={msg.validationState ?? 'none'}
                errorText={msg.errorText}
                onClick={
                  msg.validationState === 'error'
                    ? () => handleRetry(msg.id, msg.content as string)
                    : undefined
                }
                leading={
                  msg.senderType === 'other' ? (
                    <RayIcon size="xlarge" color="surface.icon.onSea.onSubtle" />
                  ) : undefined
                }
              >
                {msg.isLoading ? undefined : msg.content}
              </ChatMessage>
            </Box>
          </Move>
        ))}
        <Box ref={scrollAnchorRef} />
      </Box>

      {/* Input area */}
      <Box padding="spacing.4">
        <ChatInput
          value={text}
          onChange={({ value }) => {
            setText(value);
          }}
          onSubmit={handleSubmit}
          validationState={inputErrorText ? 'error' : 'none'}
          errorText={inputErrorText}
          onErrorDismiss={() => setInputErrorText(undefined)}
          status={isGenerating ? 'streaming' : 'ready'}
          onStop={handleStop}
          fileList={files}
          onFileChange={({ fileList }) => {
            if (isReactNative()) {
              setFiles((prev) => {
                if (prev.length >= 3) {
                  setInputErrorText('You can attach a maximum of 3 files.');
                  return prev;
                }
                return [...prev, createMockNativeAttachment(prev.length + 1)];
              });
              return;
            }
            if (fileList.length > 3) {
              setInputErrorText('You can attach a maximum of 3 files.');
              return;
            }
            setFiles(fileList);
          }}
          onFileRemove={({ file }) => setFiles((prev) => prev.filter((f) => f.id !== file.id))}
          accept=".jpg,.jpeg,.png,.pdf"
          suggestions={suggestions}
          onSuggestionAccept={({ suggestion }) => setText(suggestion)}
          placeholder="Ask Ray anything about Razorpay..."
        />
      </Box>
    </Box>
  );
};
ProductUsecaseChatExperience.storyName = 'Product Usecase: Chat Experience';

export const WithFileDismissDuringUpload: StoryFn<typeof ChatInput> = () => {
  const [files, setFiles] = React.useState<BladeFileList>([
    {
      name: 'report.pdf',
      size: 204800,
      status: 'uploading',
      uploadPercent: 45,
      id: 'file-uploading-1',
    } as BladeFileList[0],
    {
      name: 'screenshot.png',
      size: 76160,
      status: 'success',
      id: 'file-success-1',
    } as BladeFileList[0],
  ]);

  return (
    <Box maxWidth="600px" display="flex" flexDirection="column" gap="spacing.5">
      <ChatInput
        placeholder="Ask a question..."
        fileList={files}
        onFileChange={handlePlatformFileChange(setFiles)}
        onFileRemove={({ file }) => {
          console.log('onFileRemove (✕ on an uploaded file):', file.name);
          setFiles((prev) => prev.filter((f) => f.id !== file.id));
        }}
        onFileDismiss={({ file }) => {
          console.log('onFileDismiss (✕ on uploading file):', file.name);
          // Cancel your in-flight upload here, e.g. abortController.abort()
          setFiles((prev) => prev.filter((f) => f.id !== file.id));
        }}
        onSubmit={({ value, fileList }) => {
          console.log('Submitted:', value, 'Files:', fileList);
          setFiles([]);
        }}
      />
      <Text size="small" color="surface.text.gray.muted">
        ✕ on the uploading file fires{' '}
        <Text as="span" size="small" weight="semibold">
          onFileDismiss
        </Text>
        . ✕ on the uploaded file fires{' '}
        <Text as="span" size="small" weight="semibold">
          onFileRemove
        </Text>
        . Check the console.
      </Text>
    </Box>
  );
};
WithFileDismissDuringUpload.storyName = 'With File Dismiss During Upload';

export const WithFileReupload: StoryFn<typeof ChatInput> = () => {
  const [files, setFiles] = React.useState<BladeFileList>([
    {
      name: 'screenshot.png',
      size: 76160,
      status: 'error',
      // shown in a Tooltip on hover, keyboard focus or tap
      errorText: 'This file is larger than 5 MB',
      id: 'file-1',
    } as BladeFileList[0],
  ]);

  return (
    <Box maxWidth="600px">
      <ChatInput
        placeholder="Ask a question..."
        fileList={files}
        onFocus={() => console.log('Focus')}
        onBlur={() => console.log('Blur')}
        onFileRemove={({ file }) => setFiles((prev) => prev.filter((f) => f.id !== file.id))}
        onFileReupload={({ file }) => {
          console.log('Re-upload clicked for:', file.name);
          setFiles((prev) =>
            prev.map((f) =>
              f.id === file.id ? { ...f, status: 'uploading', errorText: undefined } : f,
            ),
          );
          // Simulate re-upload completing after 2s
          setTimeout(() => {
            setFiles((prev) =>
              prev.map((f) => (f.id === file.id ? { ...f, status: 'success' } : f)),
            );
          }, 2000);
        }}
      />
    </Box>
  );
};
WithFileReupload.storyName = 'With File Reupload';

export const WithManyFiles: StoryFn<typeof ChatInput> = () => {
  const [files, setFiles] = React.useState<BladeFileList>([
    { name: 'document-1.pdf', size: 102400, status: 'success', id: 'file-1' } as BladeFileList[0],
    { name: 'report-q1.xlsx', size: 204800, status: 'success', id: 'file-2' } as BladeFileList[0],
    { name: 'screenshot.png', size: 76160, status: 'success', id: 'file-3' } as BladeFileList[0],
    { name: 'invoice.pdf', size: 512000, status: 'success', id: 'file-4' } as BladeFileList[0],
    {
      name: 'presentation.pptx',
      size: 1048576,
      status: 'success',
      id: 'file-5',
    } as BladeFileList[0],
  ]);

  return (
    <Box maxWidth="600px" display="flex" flexDirection="column" gap="spacing.5">
      <ChatInput
        placeholder="Ask a question..."
        fileList={files}
        onFileChange={handlePlatformFileChange(setFiles)}
        onFileRemove={({ file }) => setFiles((prev) => prev.filter((f) => f.id !== file.id))}
        accept=".jpg,.png,.pdf,.xlsx,.pptx"
        onSubmit={({ value, fileList }) => {
          console.log('Submitted:', value, 'Files:', fileList);
          setFiles([]);
        }}
      />
      <Text size="small" color="surface.text.gray.muted">
        Each file is as wide as its name, with up to 120px of name before an ellipsis. The list
        autoscrolls to the latest file when a new file is added.
      </Text>
    </Box>
  );
};
WithManyFiles.storyName = 'With Many Files (Autoscroll)';
