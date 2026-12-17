# CounterInput

`CounterInput` (`components/counter-input/`) is Blade's: a number between
`min` (default 0) and `max`, stepped by its minus and plus buttons or typed.
Props: `label` / `accessibilityLabel`, `value` (bindable), `onChange` (`{ name, value }`), `min`,
`max`, `name` (the app's form collects it), `size` (`xsmall` … `large`: boxes 28/32/36/48px tall with their border, as Blade DSL's Counter Input in Figma), `emphasis`
(`subtle`, `intense`), `isLoading` (its field takes no input while it
lasts), `isDisabled`, `isInputReadOnly` (the field is read-only and opens no
on-screen keyboard; the buttons still step), `onFocus`, `onBlur`,
`testID`, `class`. The label is always on top.
