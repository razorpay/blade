/* eslint-disable @typescript-eslint/no-empty-function */
import userEvents from '@testing-library/user-event';
import { waitFor } from '@testing-library/react';
import React from 'react';
import type { DrawerProps } from '../';
import { Drawer, DrawerBody, DrawerHeader, DrawerFooter } from '../';
import renderWithTheme from '~utils/testing/renderWithTheme.web';
import { Badge } from '~components/Badge';
import { Button } from '~components/Button';
import { IconButton } from '~components/Button/IconButton';
import { Link } from '~components/Link';
import { Text } from '~components/Typography';
import {
  AnnouncementIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
} from '~components/Icons';

const BasicDrawer = (props: Partial<DrawerProps>): React.ReactElement => {
  const [isOpen, setIsOpen] = React.useState(false);
  return (
    <>
      <Drawer
        {...props}
        isOpen={isOpen}
        onDismiss={() => {
          setIsOpen(false);
          props.onDismiss?.();
        }}
        accessibilityLabel="Test Drawer"
      >
        <DrawerHeader title="Drawer" />
        <DrawerBody>
          <Text>Test Content</Text>
        </DrawerBody>
      </Drawer>
      <Button onClick={() => setIsOpen(true)}>Toggle Drawer</Button>
    </>
  );
};

const StackedDrawer = (): React.ReactElement => {
  const [isL0Open, setIsL0Open] = React.useState(false);
  const [isL1Open, setIsL1Open] = React.useState(false);
  return (
    <>
      <Button onClick={() => setIsL0Open(true)}>Open L0</Button>
      <Drawer isOpen={isL0Open} onDismiss={() => setIsL0Open(false)} accessibilityLabel="L0 Drawer">
        <DrawerHeader title="L0 Drawer" />
        <DrawerBody>
          <Button onClick={() => setIsL1Open(true)}>Open L1</Button>
        </DrawerBody>
      </Drawer>
      <Drawer isOpen={isL1Open} onDismiss={() => setIsL1Open(false)} accessibilityLabel="L1 Drawer">
        <DrawerHeader title="L1 Drawer" />
        <DrawerBody>
          <Text>L1 Content</Text>
        </DrawerBody>
      </Drawer>
    </>
  );
};

describe('Drawer', () => {
  it('renders a Drawer', () => {
    const { getByRole } = renderWithTheme(
      <Drawer isOpen={true} onDismiss={() => {}} accessibilityLabel="Test Drawer">
        <DrawerHeader
          leading={<AnnouncementIcon size="large" />}
          title="Address Details"
          subtitle="Saving addresses will improve your checkout experience"
          trailing={<Button icon={DownloadIcon} />}
          titleSuffix={<Badge color="positive">NEW</Badge>}
        />
        <DrawerBody>
          <Text>Test Content</Text>
        </DrawerBody>
      </Drawer>,
    );
    expect(getByRole('dialog')).toMatchSnapshot();
  });

  it('lets a long subtitle wrap inside the header instead of widening it', () => {
    const subtitle =
      'https://llmrouter.razorpay.com/acc_35ab3e93fa0aba8cd89fbd0a4c244375/mcp-service-tree-mcp';
    const { getByText } = renderWithTheme(
      <Drawer isOpen={true} onDismiss={() => {}} accessibilityLabel="Test Drawer">
        <DrawerHeader title="service-tree-mcp" subtitle={subtitle} />
        <DrawerBody>
          <Text>Test Content</Text>
        </DrawerBody>
      </Drawer>,
    );

    const subtitleElement = getByText(subtitle);
    // The subtitle breaks its own words, as the title already does.
    expect(getComputedStyle(subtitleElement).wordBreak).toBe('break-word');
    // Both boxes that hold the title column can shrink below their content's
    // min-content width, which is what a long unbroken value would otherwise pin.
    expect(getComputedStyle(subtitleElement.parentElement!).minWidth).toBe('0px');
    expect(getComputedStyle(subtitleElement.parentElement!.parentElement!).minWidth).toBe('0px');
  });

  it('should open and close drawer', async () => {
    const user = userEvents.setup();

    const onDismiss = jest.fn();

    const { getByRole, queryByRole } = renderWithTheme(<BasicDrawer onDismiss={onDismiss} />);
    await user.click(getByRole('button', { name: 'Toggle Drawer' }));
    await waitFor(() => expect(getByRole('dialog')).toBeVisible());
    await user.click(getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(queryByRole('dialog')).not.toBeInTheDocument());
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('should dismiss on overlay click', async () => {
    const user = userEvents.setup();
    const onDismiss = jest.fn();

    const { getByRole, getByTestId } = renderWithTheme(
      <BasicDrawer showOverlay={true} onDismiss={onDismiss} />,
    );
    await user.click(getByRole('button'));
    await user.click(getByTestId('drawer-overlay'));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('should throw error when invalid children are passed', () => {
    const mockConsoleError = jest.spyOn(console, 'error').mockImplementation();
    const Example = (): React.ReactElement => {
      return (
        <Drawer isOpen={true} onDismiss={() => {}}>
          <Text>I am not supposed to be here</Text>
        </Drawer>
      );
    };
    expect(() => renderWithTheme(<Example />)).toThrow(
      '[Blade: Drawer]: Only `DrawerHeader, DrawerBody, DrawerFooter` components are accepted in `Drawer` children',
    );
    mockConsoleError.mockRestore();
  });

  it('renders a Drawer with custom zIndex', async () => {
    const { getByTestId } = renderWithTheme(
      <Drawer
        isOpen={true}
        onDismiss={() => {}}
        accessibilityLabel="Test Drawer"
        testID="drawer"
        zIndex={9999}
      >
        <DrawerBody>
          <Text>Test Content</Text>
        </DrawerBody>
      </Drawer>,
    );
    await waitFor(() =>
      expect(getByTestId('drawer')).toHaveStyle({
        position: 'fixed',
        zIndex: 9999,
      }),
    );
  });

  it('Should support adding data-analytics attribute', () => {
    const { getByTestId } = renderWithTheme(
      <Drawer
        isOpen={true}
        onDismiss={() => {}}
        accessibilityLabel="Test Drawer"
        testID="drawer"
        data-analytics-drawer="drawer-analytics"
      >
        <DrawerBody>
          <Text>Test Content</Text>
        </DrawerBody>
      </Drawer>,
    );
    expect(getByTestId('drawer')).toHaveAttribute('data-analytics-drawer', 'drawer-analytics');
  });

  it('should render a Drawer with a custom header', () => {
    const { getByText, getByRole } = renderWithTheme(
      <Drawer isOpen={true} onDismiss={() => {}}>
        <DrawerHeader>
          <Text>Custom Header</Text>
        </DrawerHeader>
        <DrawerBody>
          <Text>Custom Content</Text>
        </DrawerBody>
      </Drawer>,
    );
    expect(getByText('Custom Header')).toBeInTheDocument();
    expect(getByText('Custom Content')).toBeInTheDocument();
    expect(getByRole('dialog')).toMatchSnapshot();
  });

  describe('trailing actions', () => {
    it('renders two icon-only trailing actions before the close button', async () => {
      const user = userEvents.setup();
      const onPrevious = jest.fn();
      const onNext = jest.fn();
      const { getByRole, getAllByRole } = renderWithTheme(
        <Drawer isOpen={true} onDismiss={() => {}} accessibilityLabel="Test Drawer">
          <DrawerHeader
            title="Nisha Batra"
            trailing={[
              <IconButton
                key="previous"
                icon={ChevronLeftIcon}
                accessibilityLabel="Previous"
                onClick={onPrevious}
              />,
              <Button
                key="next"
                icon={ChevronRightIcon}
                accessibilityLabel="Next"
                onClick={onNext}
              />,
            ]}
          />
          <DrawerBody>
            <Text>Test Content</Text>
          </DrawerBody>
        </Drawer>,
      );
      await waitFor(() => expect(getByRole('button', { name: 'Previous' })).toBeInTheDocument());
      const headerButtons = getAllByRole('button').map((button) =>
        button.getAttribute('aria-label'),
      );
      expect(headerButtons.slice(-3)).toEqual(['Previous', 'Next', 'Close']);

      await user.click(getByRole('button', { name: 'Previous' }));
      await user.click(getByRole('button', { name: 'Next' }));
      expect(onPrevious).toHaveBeenCalledTimes(1);
      expect(onNext).toHaveBeenCalledTimes(1);
    });

    it('throws when more than two trailing elements are passed', () => {
      const mockConsoleError = jest.spyOn(console, 'error').mockImplementation();
      expect(() =>
        renderWithTheme(
          <Drawer isOpen={true} onDismiss={() => {}}>
            <DrawerHeader
              title="Drawer"
              trailing={[
                <IconButton
                  key="1"
                  icon={ChevronLeftIcon}
                  accessibilityLabel="One"
                  onClick={() => {}}
                />,
                <IconButton
                  key="2"
                  icon={ChevronRightIcon}
                  accessibilityLabel="Two"
                  onClick={() => {}}
                />,
                <IconButton
                  key="3"
                  icon={DownloadIcon}
                  accessibilityLabel="Three"
                  onClick={() => {}}
                />,
              ]}
            />
            <DrawerBody>
              <Text>Test Content</Text>
            </DrawerBody>
          </Drawer>,
        ),
      ).toThrow('[Blade: Header]: Header accepts at most 2 elements as trailing, but received 3');
      mockConsoleError.mockRestore();
    });

    it('throws when two trailing elements are not both icon-only', () => {
      const mockConsoleError = jest.spyOn(console, 'error').mockImplementation();
      expect(() =>
        renderWithTheme(
          <Drawer isOpen={true} onDismiss={() => {}}>
            <DrawerHeader
              title="Drawer"
              trailing={[
                <IconButton
                  key="1"
                  icon={ChevronLeftIcon}
                  accessibilityLabel="One"
                  onClick={() => {}}
                />,
                <Link key="2" href="#">
                  View
                </Link>,
              ]}
            />
            <DrawerBody>
              <Text>Test Content</Text>
            </DrawerBody>
          </Drawer>,
        ),
      ).toThrow(
        '[Blade: Header]: When passing two elements as trailing, both must be icon-only actions',
      );
      mockConsoleError.mockRestore();
    });
  });

  describe('trailing actions in production', () => {
    it('renders every trailing element instead of silently dropping extras', async () => {
      const globalWithDev = global as typeof global & { __DEV__: boolean };
      const originalDev = globalWithDev.__DEV__;
      globalWithDev.__DEV__ = false;
      try {
        const { findByRole, getByRole } = renderWithTheme(
          <Drawer isOpen={true} onDismiss={() => {}} accessibilityLabel="Test Drawer">
            <DrawerHeader
              title="Drawer"
              trailing={[
                <IconButton
                  key="1"
                  icon={ChevronLeftIcon}
                  accessibilityLabel="One"
                  onClick={() => {}}
                />,
                <IconButton
                  key="2"
                  icon={ChevronRightIcon}
                  accessibilityLabel="Two"
                  onClick={() => {}}
                />,
                <IconButton
                  key="3"
                  icon={DownloadIcon}
                  accessibilityLabel="Three"
                  onClick={() => {}}
                />,
              ]}
            />
            <DrawerBody>
              <Text>Test Content</Text>
            </DrawerBody>
          </Drawer>,
        );
        expect(await findByRole('button', { name: 'Three' })).toBeInTheDocument();
        expect(getByRole('button', { name: 'One' })).toBeInTheDocument();
        expect(getByRole('button', { name: 'Two' })).toBeInTheDocument();
      } finally {
        globalWithDev.__DEV__ = originalDev;
      }
    });
  });

  describe('trailing actions accessibility', () => {
    it('throws when an icon-only Button in a pair has no accessibilityLabel', () => {
      const mockConsoleError = jest.spyOn(console, 'error').mockImplementation();
      expect(() =>
        renderWithTheme(
          <Drawer isOpen={true} onDismiss={() => {}}>
            <DrawerHeader
              title="Drawer"
              trailing={[
                <IconButton
                  key="1"
                  icon={ChevronLeftIcon}
                  accessibilityLabel="Previous"
                  onClick={() => {}}
                />,
                <Button key="2" icon={ChevronRightIcon} onClick={() => {}} />,
              ]}
            />
            <DrawerBody>
              <Text>Test Content</Text>
            </DrawerBody>
          </Drawer>,
        ),
      ).toThrow(
        '[Blade: Header]: When passing two elements as trailing, an icon-only Button must have an `accessibilityLabel`',
      );
      mockConsoleError.mockRestore();
    });
  });

  describe('stacked drawers', () => {
    it('should not show back button on L0 drawer after closing all drawers via close button', async () => {
      const user = userEvents.setup();
      const { getByRole, getByLabelText, getAllByLabelText, queryByLabelText } = renderWithTheme(
        <StackedDrawer />,
      );

      // Open L0
      await user.click(getByRole('button', { name: 'Open L0' }));
      await waitFor(() => expect(getByRole('button', { name: 'Open L1' })).toBeInTheDocument());

      // Open L1 (stacked on top of L0) — Back button should appear in L1's header
      await user.click(getByRole('button', { name: 'Open L1' }));
      await waitFor(() => expect(getByLabelText('Back')).toBeInTheDocument());

      // Close all via the Close button on L1 (not Back) — closeAllDrawers dismisses both drawers
      const closeButtons = getAllByLabelText('Close');
      await user.click(closeButtons[closeButtons.length - 1]);
      await waitFor(() => expect(queryByLabelText('L0 Drawer')).not.toBeInTheDocument());
      await waitFor(() => expect(queryByLabelText('L1 Drawer')).not.toBeInTheDocument());

      // Reopen L0 — back button must NOT appear (regression check for stale closure bug)
      await user.click(getByRole('button', { name: 'Open L0' }));
      await waitFor(() => expect(getByRole('button', { name: 'Open L1' })).toBeInTheDocument());
      expect(queryByLabelText('Back')).not.toBeInTheDocument();
    });
  });

  describe('DrawerFooter', () => {
    it('renders a Drawer with footer', () => {
      const { getByRole, getByText } = renderWithTheme(
        <Drawer isOpen={true} onDismiss={() => {}}>
          <DrawerHeader>
            <Text>Custom Header</Text>
          </DrawerHeader>
          <DrawerBody>
            <Text>Custom Content</Text>
          </DrawerBody>
          <DrawerFooter>
            <Button>Footer Button</Button>
          </DrawerFooter>
        </Drawer>,
      );
      expect(getByRole('dialog')).toMatchSnapshot();
      expect(getByText('Footer Button')).toBeInTheDocument();
    });

    it('hides footer when conditionally rendered', () => {
      const showFooter = false;
      const { queryByText } = renderWithTheme(
        <Drawer isOpen={true} onDismiss={() => {}}>
          <DrawerHeader>
            <Text>Custom Header</Text>
          </DrawerHeader>
          <DrawerBody>
            <Text>Custom Content</Text>
          </DrawerBody>
          {showFooter && (
            <DrawerFooter>
              <Button>Footer Button</Button>
            </DrawerFooter>
          )}
        </Drawer>,
      );

      expect(queryByText('Footer Button')).not.toBeInTheDocument();
    });
  });
});
