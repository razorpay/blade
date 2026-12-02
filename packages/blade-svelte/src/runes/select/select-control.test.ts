import { describe, it, expect, vi } from 'vitest';
import type { Mock } from 'vitest';
import { createField } from '../form/field.svelte';
import type { FieldModel } from '../form/field.svelte';
import { createSelect } from './select-control.svelte';

function monthField(
  props: Record<string, unknown> = {},
  onTouch = vi.fn(),
): { field: FieldModel; onTouch: Mock } {
  const field = createField(undefined, { kind: 'text', onTouch });
  field.updateProps({ name: 'expiry_month', ...props });
  return { field, onTouch };
}

describe('createSelect', () => {
  it('a pick updates the field, notifies and counts as a visit', () => {
    const { field, onTouch } = monthField();
    const select = createSelect(field);
    const onValue = vi.fn();

    expect(select.pick('08', onValue)).toBe('08');

    expect(field.record.value).toBe('08');
    expect(field.record.touched).toBe(true);
    expect(onValue).toHaveBeenCalledWith('08');
    expect(onTouch).toHaveBeenCalledTimes(1);
  });

  it('reads nothing picked as an empty value', () => {
    const { field } = monthField();
    expect(createSelect(field).selected()).toBe('');
  });

  it('starts from the value it is given', () => {
    const { field } = monthField({ value: '12' });
    expect(createSelect(field).selected()).toBe('12');
  });

  it('does not notify a pick of the value already picked', () => {
    const { field } = monthField({ value: '08' });
    const onValue = vi.fn();
    createSelect(field).pick('08', onValue);
    expect(onValue).not.toHaveBeenCalled();
  });

  it('refuses a pick while disabled and reports what to show', () => {
    const { field, onTouch } = monthField({ value: '01' });
    const select = createSelect(field, { disabled: () => true });
    const onValue = vi.fn();

    expect(select.pick('08', onValue)).toBe('01');

    expect(field.record.value).toBe('01');
    expect(onValue).not.toHaveBeenCalled();
    expect(onTouch).not.toHaveBeenCalled();
  });

  it('fails `required` while nothing is picked, as a text field', () => {
    const { field } = monthField({ required: true });
    expect(field.record.constraints).toMatchObject({ kind: 'text', required: true });
    expect(createSelect(field).selected()).toBe('');
  });
});
