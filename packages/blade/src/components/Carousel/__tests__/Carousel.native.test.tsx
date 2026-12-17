/* eslint-disable @typescript-eslint/require-await */
import { act, fireEvent } from '@testing-library/react-native';
import { Carousel } from '../Carousel.native';
import { CarouselItem } from '../CarouselItem.native';
import { useCarouselContext } from '../CarouselContext';
import renderWithTheme from '~utils/testing/renderWithTheme.native';
import { Box } from '~components/Box';
import { Text } from '~components/Typography';

const TestimonialCard = (): React.ReactElement => {
  const { activeSlide } = useCarouselContext();
  return (
    <Box>
      {/* A hack to get the internal state of the carousel so that i can assert the tests */}
      {/* Users won't be able to do this since useCarouselContext is not gonna be exported */}
      <Text testID="active-slide">{activeSlide}</Text>
    </Box>
  );
};

describe('<Carousel />', () => {
  it('should go to next/previous slide', () => {
    const onChange = jest.fn();
    const { queryAllByTestId, queryAllByRole, getByRole } = renderWithTheme(
      <Carousel onChange={onChange}>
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
    expect(getByRole('tab', { selected: true })).toHaveProp('slideIndex', 0);

    const [previousButton, nextButton] = queryAllByRole('button');

    expect(previousButton.props.accessibilityLabel).toBe('Previous Slide');
    expect(nextButton.props.accessibilityLabel).toBe('Next Slide');

    fireEvent.press(nextButton);
    expect(onChange).toHaveBeenLastCalledWith(1);
    expect(getByRole('tab', { selected: true })).toHaveProp('slideIndex', 1);

    fireEvent.press(nextButton);
    expect(onChange).toHaveBeenLastCalledWith(2);
    expect(getByRole('tab', { selected: true })).toHaveProp('slideIndex', 2);

    fireEvent.press(previousButton);
    expect(onChange).toHaveBeenLastCalledWith(1);
    expect(getByRole('tab', { selected: true })).toHaveProp('slideIndex', 1);

    fireEvent.press(previousButton);
    expect(onChange).toHaveBeenLastCalledWith(0);
    expect(getByRole('tab', { selected: true })).toHaveProp('slideIndex', 0);

    expect(queryAllByRole('tab').length).toBe(4);
    expect(onChange).toBeCalledTimes(4);
  });

  it('should go to specific slide when clicking on indicator button', () => {
    const onChange = jest.fn();
    const { queryAllByRole, queryAllByTestId, getByRole } = renderWithTheme(
      <Carousel onChange={onChange}>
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
    expect(getByRole('tab', { selected: true })).toHaveProp('slideIndex', 0);

    fireEvent.press(queryAllByRole('tab')[2]);
    expect(onChange).toHaveBeenLastCalledWith(2);
    expect(getByRole('tab', { selected: true })).toHaveProp('slideIndex', 2);

    fireEvent.press(queryAllByRole('tab')[0]);
    expect(onChange).toHaveBeenLastCalledWith(0);
    expect(getByRole('tab', { selected: true })).toHaveProp('slideIndex', 0);
    expect(onChange).toBeCalledTimes(2);
  });

  it('should wrap around when reaching start or end slide', () => {
    const onChange = jest.fn();
    const { queryAllByRole, queryAllByTestId, getByRole } = renderWithTheme(
      <Carousel onChange={onChange}>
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
    expect(getByRole('tab', { selected: true })).toHaveProp('slideIndex', 0);

    const [previousButton, nextButton] = queryAllByRole('button');
    expect(previousButton.props.accessibilityLabel).toBe('Previous Slide');
    expect(nextButton.props.accessibilityLabel).toBe('Next Slide');

    fireEvent.press(previousButton);

    expect(onChange).toHaveBeenLastCalledWith(3);
    expect(getByRole('tab', { selected: true })).toHaveProp('slideIndex', 3);

    fireEvent.press(nextButton);
    expect(onChange).toHaveBeenLastCalledWith(0);
    expect(getByRole('tab', { selected: true })).toHaveProp('slideIndex', 0);
    expect(onChange).toBeCalledTimes(2);
  });

  it('should auto play', async () => {
    jest.useFakeTimers({ legacyFakeTimers: true });
    const onChange = jest.fn();
    const { queryAllByTestId, getByRole } = renderWithTheme(
      <Carousel autoPlay onChange={onChange}>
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
    expect(getByRole('tab', { selected: true })).toHaveProp('slideIndex', 0);

    await act(async () => {
      jest.advanceTimersByTime(6000);
    });

    expect(onChange).toHaveBeenLastCalledWith(1);
    expect(getByRole('tab', { selected: true })).toHaveProp('slideIndex', 1);

    await act(async () => {
      jest.advanceTimersByTime(6000);
    });

    expect(onChange).toHaveBeenLastCalledWith(2);
    expect(getByRole('tab', { selected: true })).toHaveProp('slideIndex', 2);

    await act(async () => {
      jest.advanceTimersByTime(6000);
    });

    expect(onChange).toHaveBeenLastCalledWith(0);
    expect(getByRole('tab', { selected: true })).toHaveProp('slideIndex', 0);
    expect(onChange).toBeCalledTimes(3);
  });

  it('should not auto play when user is scrolling', async () => {
    jest.useFakeTimers({ legacyFakeTimers: true });

    const onChange = jest.fn();
    const { getByLabelText, queryAllByTestId, getByRole } = renderWithTheme(
      <Carousel accessibilityLabel="My Carousel" autoPlay onChange={onChange}>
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
    expect(getByRole('tab', { selected: true })).toHaveProp('slideIndex', 0);

    await act(async () => {
      jest.advanceTimersByTime(6000);
    });
    expect(onChange).toHaveBeenLastCalledWith(1);
    expect(getByRole('tab', { selected: true })).toHaveProp('slideIndex', 1);

    fireEvent(getByLabelText('My Carousel'), 'onScrollBeginDrag');

    await act(async () => {
      jest.advanceTimersByTime(6000);
    });

    expect(onChange).toHaveBeenLastCalledWith(1);
    expect(getByRole('tab', { selected: true })).toHaveProp('slideIndex', 1);

    fireEvent(getByLabelText('My Carousel'), 'onScrollEndDrag');

    await act(async () => {
      jest.advanceTimersByTime(6000);
    });

    expect(onChange).toHaveBeenLastCalledWith(2);
    expect(getByRole('tab', { selected: true })).toHaveProp('slideIndex', 2);
    expect(onChange).toBeCalledTimes(2);
  });
});

describe('Carousel Snapshots', () => {
  it('should render', () => {
    const { toJSON } = renderWithTheme(
      <Carousel>
        <CarouselItem>
          <TestimonialCard />
        </CarouselItem>
        <CarouselItem>
          <TestimonialCard />
        </CarouselItem>
      </Carousel>,
    );

    expect(toJSON()).toMatchSnapshot();
  });

  it('should render with visibleItems but always renders 1 item only', () => {
    const { toJSON } = renderWithTheme(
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

    expect(toJSON()).toMatchSnapshot();
  });
});

it('renders indicators only for rendered slides', () => {
  const renderCarousel = (showOptionalSlide: boolean): React.ReactElement => (
    <Carousel>
      <CarouselItem>
        <Text>First slide</Text>
      </CarouselItem>
      {showOptionalSlide && (
        <CarouselItem>
          <Text>Optional slide</Text>
        </CarouselItem>
      )}
      <CarouselItem>
        <Text>Last slide</Text>
      </CarouselItem>
    </Carousel>
  );
  const { getByText, queryAllByRole, queryByText } = renderWithTheme(renderCarousel(false));

  expect(queryByText('Optional slide')).toBeNull();
  expect(getByText('First slide')).toBeTruthy();
  expect(getByText('Last slide')).toBeTruthy();
  expect(queryAllByRole('tab')).toHaveLength(2);
});
