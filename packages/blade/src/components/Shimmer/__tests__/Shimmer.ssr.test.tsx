import React from 'react';
import { Shimmer } from '../index';
import renderWithSSR from '~utils/testing/renderWithSSR.web';
import { Link } from '~components/Link';

describe('<Shimmer />', () => {
  it('should render on the server', () => {
    const { container, getByText } = renderWithSSR(
      <Shimmer>
        <Link href="#">Big amount? Collect in instalments</Link>
      </Shimmer>,
    );
    expect(getByText('Big amount? Collect in instalments')).toBeInTheDocument();
    expect(container).toMatchSnapshot();
  });

  it('should render plain text on the server when waiting for the text to scroll into view', () => {
    const { container } = renderWithSSR(
      <Shimmer motionTriggers={['in-view']}>
        <Link href="#">Big amount? Collect in instalments</Link>
      </Shimmer>,
    );
    expect(container).toMatchSnapshot();
  });
});
