import type { Attachment } from 'svelte/attachments';
import { createFieldShell } from '../form/field.svelte';
import type { FieldModel, FieldShell } from '../form/field.svelte';
import type { HintProps } from '../form/hint';

function toText(value: unknown): string {
  return value === null || value === undefined ? '' : String(value);
}

export interface SelectModel {
  /**
   * One user pick: `value` is the option the control now shows. The field
   * pipeline runs (parse → compare → store → notify) and the field counts
   * as visited. Returns what the control must show; it differs from `value`
   * when the pick was refused, and the anatomy writes it back.
   */
  pick(value: string, onValue?: (value: unknown) => void): string;
  /** The picked value, '' while nothing is picked. Tracked by whatever reads it. */
  selected(): string;
}

/**
 * The single-choice model over a form field (a native `<select>`). The
 * platform suppresses changes on a disabled control, synthetic dispatch does
 * not — the gate here mirrors the platform.
 */
export function createSelect(
  field: FieldModel,
  options: { disabled?: () => boolean } = {},
): SelectModel {
  const selected = (): string => toText(field.record.value);
  return {
    selected,
    pick(value, onValue) {
      if (options.disabled?.()) {
        return selected();
      }
      field.updateValue(value, onValue);
      field.touch();
      return selected();
    },
  };
}

export interface SelectControlOptions {
  /** The host's `$props.id()`: the label and hint ids hang off it. */
  id: string;
  /** The field props (`name`, `value`, `required`, `disabled`); read again on every change. */
  props: () => Record<string, unknown>;
  /** The host's state and line; see `createFieldLine`. */
  line: () => HintProps;
  /** Every accepted value, user pick or not — the bindable write. */
  onValue: (value: string) => void;
  /** A user pick changed the value. */
  onChange: (value: string) => void;
  onFocus?: (event: FocusEvent) => void;
  onBlur?: (event: FocusEvent) => void;
}

export interface SelectControl extends FieldShell {
  /** The picked value, '' while nothing is picked (the placeholder option shows). */
  value: () => string;
  readonly isEmpty: boolean;
  readonly isFocused: boolean;
  handleChange: (event: Event) => void;
  handleFocus: (event: FocusEvent) => void;
  /** Focus left the control. */
  handleBlur: (event: FocusEvent) => void;
  /** For a host that moves focus itself (an error, a step change). */
  focus: () => void;
  /** On the `<select>`: the field's element, kept in step with the field. */
  readonly attach: Attachment<HTMLSelectElement>;
}

/**
 * The behaviour of a single-choice field drawn as a native `<select>`: the
 * field shell (registration, the line, the ids), the pick cycle and the
 * control kept in step with the field. The options and the look stay the
 * host's. Constraints are a text field's: `required` fails on ''.
 * Call during component initialisation.
 */
export function createSelectControl(options: SelectControlOptions): SelectControl {
  let node: HTMLSelectElement | undefined;
  let isFocused = $state(false);

  const shell = createFieldShell({
    id: options.id,
    kind: 'text',
    props: options.props,
    onValue: (next) => options.onValue(toText(next)),
    line: options.line,
    element: () => node,
  });
  const { field } = shell;
  const model = createSelect(field, {
    disabled: () => Boolean(options.props().disabled),
  });

  // Pre-effect: the first run lands before the template reads `value()`, so
  // the first paint is already right; later runs follow prop changes and
  // write the control when the value changed from the outside.
  $effect.pre(() => {
    shell.syncProps();
    const shown = model.selected();
    if (node && node.value !== shown) {
      node.value = shown;
    }
  });

  return {
    ...shell,
    get hint() {
      return shell.hint;
    },
    get isInvalid() {
      return shell.isInvalid;
    },
    value: model.selected,
    get isEmpty() {
      return model.selected() === '';
    },
    get isFocused() {
      return isFocused;
    },
    handleChange(event) {
      const target = event.target as HTMLSelectElement;
      const shown = shell.edit(
        (onValue) => model.pick(target.value, onValue),
        (next) => {
          options.onValue(toText(next));
          options.onChange(toText(next));
        },
        event,
      );
      if (target.value !== shown) {
        target.value = shown;
      }
    },
    handleFocus(event) {
      isFocused = true;
      options.onFocus?.(event);
    },
    handleBlur(event) {
      isFocused = false;
      field.touch();
      shell.blur();
      options.onBlur?.(event);
    },
    focus() {
      node?.focus();
    },
    attach(element) {
      node = element;
      if (node.value !== model.selected()) {
        node.value = model.selected();
      }
      return () => {
        node = undefined;
      };
    },
  };
}
