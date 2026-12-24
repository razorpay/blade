/* eslint-disable @typescript-eslint/no-unnecessary-type-assertion */
/* eslint-disable @typescript-eslint/require-await */
import { mockViewport } from 'jsdom-testing-mocks';
import { fireEvent } from '@testing-library/react';
import React from 'react';
import { Carousel } from '../Carousel';
import { CarouselItem } from '../CarouselItem';
import { useCarouselContext } from '../CarouselContext';
import renderWithTheme from '~utils/testing/renderWithTheme.web';

const TestimonialCard = (): React.ReactElement => {
  const { activeSlide } = useCarouselContext();
  return (
    <div>
      {/* A hack to get the internal state of the carousel so that i can assert the tests */}
      {/* Users won't be able to do this since useCarouselContext is not gonna be exported */}
      <p data-testid="active-slide">{activeSlide}</p>
    </div>
  );
};

beforeAll(() => {
  Object.defineProperty(window.Element.prototype, 'scroll', {
    writable: true,
    value: jest.fn(),
  });

  Object.defineProperty(window.Element.prototype, 'scrollLeft', {
    writable: false,
    value: 1,
  });
});

afterAll(() => {
  Object.defineProperty(window.Element.prototype, 'scroll', {
    writable: true,
    value: undefined,
  });

  Object.defineProperty(window.Element.prototype, 'scrollLeft', {
    writable: false,
    value: 0,
  });
});

describe('<Carousel />', () => {
  it('should render number of indicators basis visibleItems prop', () => {
    const onChange = jest.fn();
    const { queryAllByRole, queryAllByTestId } = renderWithTheme(
      <Carousel visibleItems={2} onChange={onChange}>
        <CarouselItem>
          <TestimonialCard />
        </CarouselItem>
        <CarouselItem>
          <TestimonialCard />
        </CarouselItem>
        <CarouselItem>
          <TestimonialCard />
        </CarouselItem>
        <CarouselItem>
          <TestimonialCard />
        </CarouselItem>
        <CarouselItem>
          <TestimonialCard />
        </CarouselItem>
      </Carousel>,
    );
    expect(queryAllByTestId('active-slide')[0]).toHaveTextContent('0');

    // assert indicator button count
    expect(queryAllByRole('tab').length).toBe(3);
  });

  test('when visibleItems:autofit & shouldAddStartEndSpacing is undefined then we hide the indicators since they are unnecessary', () => {
    const onChange = jest.fn();
    const { queryAllByRole } = renderWithTheme(
      <Carousel onChange={onChange} visibleItems="autofit">
        <CarouselItem>
          <TestimonialCard />
        </CarouselItem>
        <CarouselItem>
          <TestimonialCard />
        </CarouselItem>
        <CarouselItem>
          <TestimonialCard />
        </CarouselItem>
        <CarouselItem>
          <TestimonialCard />
        </CarouselItem>
      </Carousel>,
    );

    expect(queryAllByRole('tab').length).toBe(0);
  });
});

describe('Carousel Snapshots', () => {
  it('should render', () => {
    const { container } = renderWithTheme(
      <Carousel>
        <CarouselItem>
          <TestimonialCard />
        </CarouselItem>
        <CarouselItem>
          <TestimonialCard />
        </CarouselItem>
      </Carousel>,
    );

    expect(container).toMatchSnapshot();
  });

  it('should render with visibleItems', () => {
    const { container } = renderWithTheme(
      <Carousel visibleItems={2}>
        <CarouselItem>
          <TestimonialCard />
        </CarouselItem>
        <CarouselItem>
          <TestimonialCard />
        </CarouselItem>
        <CarouselItem>
          <TestimonialCard />
        </CarouselItem>
      </Carousel>,
    );

    expect(container).toMatchSnapshot();
  });

  it('should render with shouldAddStartEndSpacing', () => {
    const { container } = renderWithTheme(
      <Carousel carouselItemWidth={{ base: '90%', m: '300px' }} shouldAddStartEndSpacing>
        <CarouselItem>
          <TestimonialCard />
        </CarouselItem>
        <CarouselItem>
          <TestimonialCard />
        </CarouselItem>
        <CarouselItem>
          <TestimonialCard />
        </CarouselItem>
      </Carousel>,
    );

    expect(container).toMatchSnapshot();
  });

  it('should render with showOverlay', () => {
    const { container } = renderWithTheme(
      <Carousel scrollOverlayColor="surface.background.gray.subtle" shouldAddStartEndSpacing>
        <CarouselItem>
          <TestimonialCard />
        </CarouselItem>
        <CarouselItem>
          <TestimonialCard />
        </CarouselItem>
        <CarouselItem>
          <TestimonialCard />
        </CarouselItem>
      </Carousel>,
    );

    expect(container).toMatchSnapshot();
  });

  it('should render with navigationButtonPosition=side', () => {
    const { container } = renderWithTheme(
      <Carousel visibleItems={1} navigationButtonPosition="side">
        <CarouselItem>
          <TestimonialCard />
        </CarouselItem>
        <CarouselItem>
          <TestimonialCard />
        </CarouselItem>
      </Carousel>,
    );

    expect(container).toMatchSnapshot();
  });

  // add this
  it('should not render overlay on mobile devices', () => {
    const viewport = mockViewport({ width: '320px', height: '568px' });

    const { container } = renderWithTheme(
      <Carousel scrollOverlayColor="surface.background.gray.subtle" shouldAddStartEndSpacing>
        <CarouselItem>
          <TestimonialCard />
        </CarouselItem>
        <CarouselItem>
          <TestimonialCard />
        </CarouselItem>
      </Carousel>,
    );

    expect(container).toMatchSnapshot();
    viewport.cleanup();
  });
  it('should support data-analytics attributes', () => {
    const { container } = renderWithTheme(
      <Carousel data-analytics-carousel="carousel">
        <CarouselItem data-analytics-carousel-slide="1">
          <TestimonialCard />
        </CarouselItem>
        <CarouselItem data-analytics-carousel-slide="2">
          <TestimonialCard />
        </CarouselItem>
      </Carousel>,
    );

    expect(container.querySelector('[data-analytics-carousel="carousel"]')).toBeInTheDocument();
    expect(container.querySelector('[data-analytics-carousel-slide="1"]')).toBeInTheDocument();
    expect(container.querySelector('[data-analytics-carousel-slide="2"]')).toBeInTheDocument();
  });
});

it('keeps rendering and counting slides when a conditional slide is hidden', () => {
  const ToggleCarousel = (): React.ReactElement => {
    const [showOptionalSlide, setShowOptionalSlide] = React.useState(true);
    return (
      <>
        <button type="button" onClick={() => setShowOptionalSlide(false)}>
          Hide optional slide
        </button>
        <Carousel visibleItems={1}>
          <CarouselItem>First slide</CarouselItem>
          {showOptionalSlide && <CarouselItem>Optional slide</CarouselItem>}
          <CarouselItem>Last slide</CarouselItem>
        </Carousel>
      </>
    );
  };
  const { getByRole, getByText, queryByText, queryAllByRole } = renderWithTheme(<ToggleCarousel />);

  expect(queryAllByRole('tab')).toHaveLength(3);
  fireEvent.click(getByRole('button', { name: 'Hide optional slide' }));

  expect(queryByText('Optional slide')).not.toBeInTheDocument();
  expect(getByText('First slide')).toBeInTheDocument();
  expect(getByText('Last slide')).toBeInTheDocument();
  expect(queryAllByRole('tab')).toHaveLength(2);
});

it('selects the last slide when hiding a conditional slide removes the active one', () => {
  const onChange = jest.fn();
  const ToggleCarousel = (): React.ReactElement => {
    const [showOptionalSlide, setShowOptionalSlide] = React.useState(true);
    return (
      <>
        <button type="button" onClick={() => setShowOptionalSlide(false)}>
          Hide optional slide
        </button>
        <Carousel visibleItems={1} defaultActiveSlide={2} onChange={onChange}>
          <CarouselItem>First slide</CarouselItem>
          {showOptionalSlide && <CarouselItem>Optional slide</CarouselItem>}
          <CarouselItem>Last slide</CarouselItem>
        </Carousel>
      </>
    );
  };
  const { getByRole, queryAllByRole } = renderWithTheme(<ToggleCarousel />);

  expect(queryAllByRole('tab')[2]).toHaveAttribute('aria-selected', 'true');
  fireEvent.click(getByRole('button', { name: 'Hide optional slide' }));

  expect(queryAllByRole('tab')).toHaveLength(2);
  expect(queryAllByRole('tab')[1]).toHaveAttribute('aria-selected', 'true');
  expect(onChange).toHaveBeenLastCalledWith(1);
});
