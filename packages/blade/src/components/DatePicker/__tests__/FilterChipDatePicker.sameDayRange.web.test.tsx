import dayjs from 'dayjs';
import { FilterChipDatePicker } from '..';
import renderWithTheme from '~utils/testing/renderWithTheme.web';

describe('<FilterChipDatePicker/> range value text', () => {
  it('should show a single date when the range starts and ends on the same day', () => {
    const { queryByText } = renderWithTheme(
      <FilterChipDatePicker
        label="Date"
        selectionType="range"
        defaultValue={[
          dayjs('1999-04-22').startOf('day').toDate(),
          dayjs('1999-04-22').endOf('day').toDate(),
        ]}
      />,
    );

    expect(queryByText('22/04/1999')).toBeTruthy();
    expect(queryByText('22/04/1999 - 22/04/1999')).toBeFalsy();
  });

  it('should show both dates when the range spans two different days', () => {
    const { queryByText } = renderWithTheme(
      <FilterChipDatePicker
        label="Date"
        selectionType="range"
        defaultValue={[dayjs('1999-04-22').toDate(), dayjs('1999-04-23').toDate()]}
      />,
    );

    expect(queryByText('22/04/1999 - 23/04/1999')).toBeTruthy();
    expect(queryByText('22/04/1999')).toBeFalsy();
  });

  it('should show a single humanised date for a same-day range when displayFormat is compact', () => {
    const { queryByText } = renderWithTheme(
      <FilterChipDatePicker
        label="Date"
        selectionType="range"
        displayFormat="compact"
        defaultValue={[dayjs('1999-04-22').toDate(), dayjs('1999-04-22').toDate()]}
      />,
    );

    expect(queryByText('22 Apr 1999')).toBeTruthy();
    expect(queryByText('22-22 Apr 1999')).toBeFalsy();
  });
});
