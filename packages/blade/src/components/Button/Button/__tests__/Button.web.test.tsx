/* eslint-disable @typescript-eslint/ban-ts-comment */
import { act, fireEvent, waitFor } from '@testing-library/react';
import { useRef } from 'react';
import type { ButtonProps } from '../Button';
import Button from '../Button';
import renderWithTheme from '~utils/testing/renderWithTheme.web';
import { ButtonGroup } from '~components/ButtonGroup';
import { BladeProvider } from '~components/BladeProvider';
import { bladeTheme } from '~tokens/theme';
import { CreditCardIcon } from '~components/Icons';

/**
 * A render that throws (a misuse, loud in development): React reports the error on console.error as well, silenced around it
 * alone, so anything else logged (an update outside act()) still shows
 */
const expectRenderToThrow = (ui: React.ReactElement, message: string): void => {
  const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  try {
    expect(() => renderWithTheme(ui)).toThrow(message);
  } finally {
    error.mockRestore();
  }
};

/** a device that can hover (a mouse): what the hover effects' layers wait for before they load. jsdom has no matchMedia */
const asHoverDevice = (): (() => void) => {
  const saved = window.matchMedia;
  window.matchMedia = (((query: string) => ({
    matches: query.includes('any-hover: hover'),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  })) as unknown) as typeof window.matchMedia;
  return () => {
    window.matchMedia = saved;
  };
};

/** the pointer (a mouse) onto a button: a hover effect's code is fetched only once it comes near, onto it, or a keyboard focuses it */
const sendPointer = (button: Element | null): void => {
  const event = new MouseEvent('pointerenter');
  Object.defineProperty(event, 'pointerType', { value: 'mouse' });
  button?.dispatchEvent(event);
};
const pointAt = (button: Element | null): void => {
  act(() => sendPointer(button));
};

/** whether a button has a hover effect layer in it */
const hasLayer = (button: HTMLElement): boolean =>
  Boolean(button.querySelector(':scope > span[aria-hidden="true"]'));

/**
 * A button that gives way keeps its own hover: checked once a button beside it, rendered with it, has its layer in (the layers
 * load on demand, so a layer that would show is in by then too)
 */
const expectGivesWay = async (gated: HTMLElement[], control: HTMLElement): Promise<void> => {
  // (the pointer onto every one: those that give way load nothing even then)
  [...gated, control].forEach(pointAt);
  await waitFor(() => expect(hasLayer(control)).toBe(true), { timeout: 10000 });
  gated.forEach((button) => expect(hasLayer(button)).toBe(false));
};

const variants: ButtonProps['variant'][] = ['primary', 'secondary', 'tertiary'];
const colors: ButtonProps['color'][] = ['primary', 'white', 'positive', 'negative', 'neutral'];

describe('<Button />', () => {
  it('should render button with default properties', () => {
    const buttonText = 'Pay Now';
    const { container, getByText, getByRole } = renderWithTheme(<Button>{buttonText}</Button>);
    expect(container).toMatchSnapshot();
    expect(getByRole('button')).toBeInTheDocument();
    expect(getByText('Pay Now')).toBeInTheDocument();
  });

  it('should render xsmall size button', () => {
    const buttonText = 'Pay Now';
    const { container } = renderWithTheme(<Button size="xsmall">{buttonText}</Button>);
    expect(container).toMatchSnapshot();
  });

  it('should render small size button', () => {
    const buttonText = 'Pay Now';
    const { container } = renderWithTheme(<Button size="small">{buttonText}</Button>);
    expect(container).toMatchSnapshot();
  });

  it('should render medium size button', () => {
    const buttonText = 'Pay Now';
    const { container } = renderWithTheme(<Button size="medium">{buttonText}</Button>);
    expect(container).toMatchSnapshot();
  });

  it('should render large size button', () => {
    const buttonText = 'Pay Now';
    const { container } = renderWithTheme(<Button size="large">{buttonText}</Button>);
    expect(container).toMatchSnapshot();
  });

  it('should render button with icon with default iconPosition', () => {
    const buttonText = 'Pay Now';
    const { container } = renderWithTheme(<Button icon={CreditCardIcon}>{buttonText}</Button>);
    expect(container).toMatchSnapshot();
  });

  it('should render button with icon with right iconPosition', () => {
    const buttonText = 'Pay Now';
    const { container } = renderWithTheme(
      <Button icon={CreditCardIcon} iconPosition="right">
        {buttonText}
      </Button>,
    );
    expect(container).toMatchSnapshot();
  });

  it('should render button with full width', () => {
    const buttonText = 'Pay Now';
    const { container } = renderWithTheme(<Button isFullWidth={true}>{buttonText}</Button>);
    expect(container).toMatchSnapshot();
  });

  it('should render disabled button', () => {
    const buttonText = 'Pay Now';
    const onClick = jest.fn();
    const { container, getByRole } = renderWithTheme(
      <Button isDisabled={true} onClick={onClick}>
        {buttonText}
      </Button>,
    );
    expect(container).toMatchSnapshot();
    const button = getByRole('button');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(0);
    expect(button).toBeDisabled();
  });

  colors.forEach((color) => {
    variants.forEach((variant) => {
      // We support only white and default color for tertiary variant
      if (variant === 'tertiary' && color !== 'white' && color !== 'primary') return;
      // Neutral is only available with the primary variant
      if (color === 'neutral' && variant !== 'primary') return;

      it(`should render ${color} color ${variant} button`, () => {
        const buttonText = 'Pay Now';
        const { container } = renderWithTheme(
          <Button color={color} variant={variant}>
            {buttonText}
          </Button>,
        );
        expect(container).toMatchSnapshot();
      });

      it(`should render disabled ${color} color ${variant} button`, () => {
        const buttonText = 'Pay Now';
        const { container } = renderWithTheme(
          <Button color={color} variant={variant} isDisabled={true}>
            {buttonText}
          </Button>,
        );
        expect(container).toMatchSnapshot();
      });
    });
  });

  it('should render loading neutral color primary button', () => {
    const { container } = renderWithTheme(
      <Button color="neutral" isLoading>
        Pay Now
      </Button>,
    );
    expect(container).toMatchSnapshot();
  });

  describe('hoverEffect on a device that can hover', () => {
    let restoreDevice = (): void => undefined;
    beforeEach(() => {
      restoreDevice = asHoverDevice();
    });
    afterEach(() => restoreDevice());

    it('should render the RazorSense hover layer only on the neutral primary button', async () => {
      // the layer is loaded on demand: loaded here first, a cold load can outlast waitFor's default
      await import('~components/Spark/ButtonRazorSense/ButtonRazorSenseLayer');
      const { container: neutral } = renderWithTheme(
        <Button color="neutral" hoverEffect="razorsense">
          Ask Ray
        </Button>,
      );
      // nothing of it is fetched as the button mounts (its code is already here, so a load would be in by now): it's loaded once
      // the pointer comes onto it
      await act(
        () => new Promise<void>((resolve) => setTimeout(resolve, 50)),
      );
      expect(neutral.querySelector('button > span[aria-hidden="true"]')).toBeNull();
      pointAt(neutral.querySelector('button'));
      // the watcher is attached in an effect: the pointer is sent again on each check, so one that landed just before it still
      // loads the layer (once it's in, and the watcher has gone, this does nothing)
      await waitFor(
        () => {
          sendPointer(neutral.querySelector('button'));
          expect(neutral.querySelector('button > span[aria-hidden="true"]')).toBeInTheDocument();
        },
        { timeout: 20000 },
      );
      // on another colour it's a mistake, loud in development
      expectRenderToThrow(
        <Button hoverEffect="razorsense">Ask Ray</Button>,
        '[Blade: BaseButton]: hoverEffect="razorsense" can only be used with variant "primary" and color "neutral"',
      );
    }, 20000);

    it('should never load a hover effect on a disabled or loading button (Ray down or the merchant offline: the app disables it)', async () => {
      await Promise.all([
        import('~components/Spark/ButtonRazorSense/ButtonRazorSenseLayer'),
        import('~components/Spark/ButtonRay/ButtonRayLayer'),
      ]);
      const { getByTestId } = renderWithTheme(
        <>
          <Button color="neutral" hoverEffect="razorsense" isDisabled testID="razorsense-disabled">
            Ask Ray
          </Button>
          <Button
            variant="secondary"
            hoverEffect="ray-investigate"
            isDisabled
            testID="ray-disabled"
          >
            Investigate
          </Button>
          <Button color="neutral" hoverEffect="razorsense" isLoading testID="razorsense-loading">
            Ask Ray
          </Button>
          <Button variant="secondary" hoverEffect="ray-investigate" isLoading testID="ray-loading">
            Investigate
          </Button>
          <Button color="neutral" hoverEffect="razorsense" testID="control">
            Ask Ray
          </Button>
        </>,
      );
      await expectGivesWay(
        [
          getByTestId('razorsense-disabled'),
          getByTestId('ray-disabled'),
          getByTestId('razorsense-loading'),
          getByTestId('ray-loading'),
        ],
        getByTestId('control'),
      );
    }, 20000);

    it('should never load a hover effect on a link Button with isDisabled, though Blade keeps a link enabled', async () => {
      await Promise.all([
        import('~components/Spark/ButtonRazorSense/ButtonRazorSenseLayer'),
        import('~components/Spark/ButtonRay/ButtonRayLayer'),
      ]);
      const { getByTestId } = renderWithTheme(
        <>
          <Button
            href="/ask"
            color="neutral"
            hoverEffect="razorsense"
            isDisabled
            testID="razorsense-link"
          >
            Ask Ray
          </Button>
          <Button
            href="/investigate"
            variant="secondary"
            hoverEffect="ray-investigate"
            isDisabled
            testID="ray-link"
          >
            Investigate
          </Button>
          <Button href="/ask" color="neutral" hoverEffect="razorsense" testID="control">
            Ask Ray
          </Button>
        </>,
      );
      // (still a link, as Blade keeps it: only its hover effect is off)
      expect(getByTestId('razorsense-link').tagName).toBe('A');
      await expectGivesWay(
        [getByTestId('razorsense-link'), getByTestId('ray-link')],
        getByTestId('control'),
      );
    }, 20000);

    it('should keep the full-width neutral button on its own hover, without RazorSense', async () => {
      await import('~components/Spark/ButtonRazorSense/ButtonRazorSenseLayer');
      const { getByTestId } = renderWithTheme(
        <>
          <Button color="neutral" hoverEffect="razorsense" isFullWidth testID="gated">
            Ask Ray
          </Button>
          <Button color="neutral" hoverEffect="razorsense" testID="control">
            Ask Ray
          </Button>
        </>,
      );
      await expectGivesWay([getByTestId('gated')], getByTestId('control'));
    }, 20000);

    it('should throw for a Ray hoverEffect on a non-secondary variant, and skip it on an icon-only button', async () => {
      expectRenderToThrow(
        <Button hoverEffect="ray-investigate">Investigate</Button>,
        '[Blade: BaseButton]: hoverEffect="ray-investigate" can only be used with variant "secondary" and color "primary"',
      );
      // (and only on the default secondary: its text wash is made for that ink)
      expectRenderToThrow(
        <Button variant="secondary" color="positive" hoverEffect="ray-investigate">
          Investigate
        </Button>,
        'but received "secondary" and "positive"',
      );
      await import('~components/Spark/ButtonRay/ButtonRayLayer');
      const { getByTestId } = renderWithTheme(
        <>
          <Button
            variant="secondary"
            hoverEffect="ray-investigate"
            icon={CreditCardIcon}
            accessibilityLabel="Investigate"
            testID="gated"
          />
          <Button variant="secondary" hoverEffect="ray-investigate" testID="control">
            Investigate
          </Button>
        </>,
      );
      await expectGivesWay([getByTestId('gated')], getByTestId('control'));
    }, 20000);

    it('should keep a Ray button of another color on its own hover in production', async () => {
      await import('~components/Spark/ButtonRay/ButtonRayLayer');
      const globals = (globalThis as unknown) as { __DEV__: boolean };
      const dev = globals.__DEV__;
      // (production: no throw for the wrong color)
      globals.__DEV__ = false;
      try {
        const { getByTestId } = renderWithTheme(
          <>
            <Button variant="secondary" color="white" hoverEffect="ray-investigate" testID="gated">
              Investigate
            </Button>
            <Button variant="secondary" hoverEffect="ray-investigate" testID="control">
              Investigate
            </Button>
          </>,
        );
        await expectGivesWay([getByTestId('gated')], getByTestId('control'));
      } finally {
        globals.__DEV__ = dev;
      }
    }, 20000);

    it('should throw for a hoverEffect it does not know', () => {
      expectRenderToThrow(
        // @ts-expect-error: not a value hoverEffect takes (a JavaScript app can still pass one)
        <Button variant="secondary" hoverEffect="ray">
          Investigate
        </Button>,
        '[Blade: BaseButton]: hoverEffect must be one of "razorsense", "ray-investigate" but received "ray"',
      );
    });

    it('should keep hover effect buttons on their own hover in a ButtonGroup, without throwing', async () => {
      await import('~components/Spark/ButtonRazorSense/ButtonRazorSenseLayer');
      await import('~components/Spark/ButtonRay/ButtonRayLayer');
      const { getAllByTestId, getByTestId } = renderWithTheme(
        <>
          {(['primary', 'secondary'] as const).map((variant) => (
            <ButtonGroup key={variant} variant={variant}>
              <Button hoverEffect="ray-investigate" testID="gated">
                Investigate
              </Button>
              <Button color="neutral" hoverEffect="razorsense" testID="gated">
                Ask Ray
              </Button>
              <Button>Other</Button>
            </ButtonGroup>
          ))}
          <Button color="neutral" hoverEffect="razorsense" testID="control">
            Ask Ray
          </Button>
        </>,
      );
      await expectGivesWay(getAllByTestId('gated'), getByTestId('control'));
    }, 20000);

    it('should render Ray on the secondary button at any size', async () => {
      // Ray's layer (his runtime) is loaded on demand: loaded here first, a cold load can outlast waitFor's default
      await import('~components/Spark/ButtonRay/ButtonRayLayer');
      const { container, getByRole } = renderWithTheme(
        <Button variant="secondary" size="large" hoverEffect="ray-investigate">
          Investigate
        </Button>,
      );
      pointAt(getByRole('button'));
      await waitFor(
        () =>
          expect(container.querySelector('button > span[aria-hidden="true"]')).toBeInTheDocument(),
        { timeout: 10000 },
      );
      expect(getByRole('button')).toHaveTextContent('Investigate');
    }, 20000);

    it('should keep a RazorSense button of another variant or color on its own hover in production', async () => {
      await import('~components/Spark/ButtonRazorSense/ButtonRazorSenseLayer');
      const globals = (globalThis as unknown) as { __DEV__: boolean };
      const dev = globals.__DEV__;
      // (production: no throw for the wrong button)
      globals.__DEV__ = false;
      try {
        const { getAllByTestId, getByTestId } = renderWithTheme(
          <>
            <Button hoverEffect="razorsense" testID="gated">
              Ask Ray
            </Button>
            <Button variant="secondary" hoverEffect="razorsense" testID="gated">
              Ask Ray
            </Button>
            <Button color="neutral" hoverEffect="razorsense" testID="control">
              Ask Ray
            </Button>
          </>,
        );
        await expectGivesWay(getAllByTestId('gated'), getByTestId('control'));
      } finally {
        globals.__DEV__ = dev;
      }
    }, 20000);

    it('should say once in development where a hover effect gives way, and nothing in production', () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
      try {
        const giveWays = (
          <>
            <Button color="neutral" hoverEffect="razorsense" isFullWidth>
              Ask Ray
            </Button>
            <ButtonGroup variant="secondary">
              <Button hoverEffect="razorsense">Ask Ray</Button>
            </ButtonGroup>
            <Button variant="secondary" hoverEffect="ray-investigate" isFullWidth>
              Investigate
            </Button>
            <Button
              variant="secondary"
              hoverEffect="ray-investigate"
              icon={CreditCardIcon}
              accessibilityLabel="Investigate"
            />
          </>
        );
        const { rerender, unmount } = renderWithTheme(giveWays);
        const said = (): string[] => warn.mock.calls.map(([message]) => String(message));
        expect(said()).toEqual([
          '[Blade: Button]: hoverEffect="razorsense" is for a button sized to its content, not a full-width one; the button keeps its own hover.',
          `[Blade: Button]: hoverEffect="razorsense" isn't supported inside a ButtonGroup (it has no neutral color); the button keeps its own hover.`,
          '[Blade: Button]: hoverEffect="ray-investigate" needs a labelled secondary button that can widen (not in a ButtonGroup, not full width, not icon-only); this one keeps its own hover.',
          '[Blade: Button]: hoverEffect="ray-investigate" needs a labelled secondary button that can widen (not in a ButtonGroup, not full width, not icon-only); this one keeps its own hover.',
        ]);
        // (said once: not again as it renders again unchanged)
        rerender(
          <BladeProvider themeTokens={bladeTheme} colorScheme="light">
            {giveWays}
          </BladeProvider>,
        );
        expect(warn).toHaveBeenCalledTimes(4);
        unmount();

        warn.mockClear();
        const globals = (globalThis as unknown) as { __DEV__: boolean };
        const dev = globals.__DEV__;
        globals.__DEV__ = false;
        try {
          renderWithTheme(giveWays).unmount();
        } finally {
          globals.__DEV__ = dev;
        }
        expect(warn).not.toHaveBeenCalled();
      } finally {
        warn.mockRestore();
      }
    });
  });

  it('should load nothing of a hover effect where nothing can hover (no matchMedia, as in a test), so it logs nothing', async () => {
    const error = jest.spyOn(console, 'error');
    try {
      const { getByRole } = renderWithTheme(
        <Button color="neutral" hoverEffect="razorsense">
          Ask Ray
        </Button>,
      );
      // (a layer that loaded would have come in by now: an update outside act())
      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(hasLayer(getByRole('button'))).toBe(false);
      expect(error).not.toHaveBeenCalled();
    } finally {
      error.mockRestore();
    }
  });

  it('should call function on click', () => {
    const buttonText = 'Pay Now';
    const onClick = jest.fn();
    const { getByRole } = renderWithTheme(<Button onClick={onClick}>{buttonText}</Button>);
    const button = getByRole('button');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it(`should expose native element methods via ref`, () => {
    const label = 'Hello';
    const focusButtonLabel = 'Focus';

    const Example = (): React.ReactElement => {
      const ref = useRef<HTMLInputElement>(null);

      return (
        <>
          <Button ref={ref}>{label}</Button>
          <Button
            onClick={() => {
              ref.current?.focus();
            }}
          >
            {focusButtonLabel}
          </Button>
        </>
      );
    };
    const { getByRole } = renderWithTheme(<Example />);

    const button = getByRole('button', { name: label });
    const buttonTrigger = getByRole('button', { name: focusButtonLabel });

    expect(button).not.toHaveFocus();

    fireEvent.click(buttonTrigger);
    expect(button).toHaveFocus();
  });

  it('should accept testID', () => {
    const buttonText = 'Pay Now';
    const { getByTestId } = renderWithTheme(<Button testID="button-test">{buttonText}</Button>);
    expect(getByTestId('button-test')).toBeInTheDocument();
  });

  it('should render button as link', () => {
    const { getByRole } = renderWithTheme(
      <Button href="https://youtu.be/iPaBUhIsslA" target="_blank" rel="noreferrer noopener">
        I am Anchor Tag!
      </Button>,
    );
    expect(getByRole('link').tagName).toBe('A');
    expect(getByRole('link')).toHaveAttribute('href', 'https://youtu.be/iPaBUhIsslA');
    expect(getByRole('link')).toHaveAttribute('target', '_blank');
    expect(getByRole('link')).toHaveAttribute('rel', 'noreferrer noopener');
  });

  it('should be able to override rel prop', () => {
    const { getByRole } = renderWithTheme(
      <Button href="https://youtu.be/iPaBUhIsslA" target="_blank" rel="noopener">
        I am Anchor Tag!
      </Button>,
    );
    expect(getByRole('link')).toHaveAttribute('rel', 'noopener');
  });
  it('should support data-analytics attribute ', () => {
    const buttonText = 'Pay Now';
    const { getByRole } = renderWithTheme(
      <Button data-analytics-button="pay-now">{buttonText}</Button>,
    );
    const button = getByRole('button');
    expect(button).toHaveAttribute('data-analytics-button', 'pay-now');
  });
});
