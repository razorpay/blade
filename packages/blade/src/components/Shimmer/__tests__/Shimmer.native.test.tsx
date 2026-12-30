import React from 'react';
import * as Reanimated from 'react-native-reanimated';
import { Shimmer } from '../index';
import renderWithTheme from '~utils/testing/renderWithTheme.native';
import { Text } from '~components/Typography';

// `react-native-reanimated` is mocked in jest-setup.native.js, where useReducedMotion is a jest mock
const mockUseReducedMotion = Reanimated.useReducedMotion as jest.MockedFunction<
  typeof Reanimated.useReducedMotion
>;
let mockWithRepeat: jest.SpyInstance;

describe('<Shimmer /> (native)', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation();
    mockWithRepeat = jest.spyOn(Reanimated, 'withRepeat');
  });

  afterEach(() => {
    mockUseReducedMotion.mockReturnValue(false);
    jest.restoreAllMocks();
  });

  it('should render its children', () => {
    const { getByText, toJSON } = renderWithTheme(
      <Shimmer>
        <Text>Big amount? Collect in instalments</Text>
      </Shimmer>,
    );
    expect(getByText('Big amount? Collect in instalments')).toBeTruthy();
    expect(toJSON()).toMatchSnapshot();
  });

  it('should pulse the text the requested number of times', () => {
    renderWithTheme(
      <Shimmer repeat={3}>
        <Text>Pulsing</Text>
      </Shimmer>,
    );
    expect(mockWithRepeat).toHaveBeenCalledWith(expect.anything(), 3);
  });

  it('should keep pulsing for an infinite repeat', () => {
    renderWithTheme(
      <Shimmer repeat="infinite">
        <Text>Thinking…</Text>
      </Shimmer>,
    );
    expect(mockWithRepeat).toHaveBeenCalledWith(expect.anything(), -1);
  });

  it('should not pulse when the user asked for reduced motion', () => {
    mockUseReducedMotion.mockReturnValue(true);
    renderWithTheme(
      <Shimmer>
        <Text>Still text</Text>
      </Shimmer>,
    );
    expect(mockWithRepeat).not.toHaveBeenCalled();
  });

  it('should leave text plain when isActive is false', () => {
    renderWithTheme(
      <Shimmer isActive={false}>
        <Text>Still text</Text>
      </Shimmer>,
    );
    expect(mockWithRepeat).not.toHaveBeenCalled();
  });
});
