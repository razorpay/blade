/**
 * @jest-environment node
 */
/* eslint-disable @typescript-eslint/no-var-requires */
/**
 * Icon artwork comes from a Figma payload and ends up in a committed component, so its attribute
 * values and text must stay text in the generated source.
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
// eslint-disable-next-line import/no-commonjs
const registerIconGenerators = require('../../../../scripts/icons/plopfile');

type Action = ((...args: Array<unknown>) => unknown) | ModifyAction;
type ModifyAction = { type: string; transform: (fileContents: string) => string };
type Generator = { actions: (answers: Record<string, string>) => Array<Action> };

const BLADE_ROOT = path.resolve(__dirname, '../..');
const ICONS_DIRECTORY = path.join(BLADE_ROOT, 'src/components/Icons');
const FIXTURE = path.join(BLADE_ROOT, 'scripts/__fixtures__/uploadIconsUnsafeSvg.json');
const TEMPLATE = fs.readFileSync(
  path.resolve(BLADE_ROOT, '../../scripts/icons/plop/icon/{{name}}Icon.tsx.hbs'),
  'utf8',
);
const GENERATOR_EXPRESSIONS = ['{...styledProps}', '{width}', '{height}', '{iconColor}'];

const [attributesSvg, textSvg] = JSON.parse(fs.readFileSync(FIXTURE, 'utf8')).map(
  (entry: Record<string, string>) => Object.values(entry)[0],
);

const getIconActions = (svgContents: string): Array<Action> => {
  const generators: Record<string, Generator> = {};
  registerIconGenerators({
    setGenerator: (name: string, generator: Generator) => {
      generators[name] = generator;
    },
  });
  return generators['generate-icons'].actions({ iconName: 'Fixture', svgContents });
};

const generateIconSource = (svgContents: string): string => {
  const modifyAction = getIconActions(svgContents).find(
    (action): action is ModifyAction => typeof action !== 'function' && action.type === 'modify',
  )!;
  return modifyAction.transform(TEMPLATE.replace(/\{\{name\}\}/g, 'Fixture'));
};

// quoted attribute values are text, so only braces outside them are expressions
const collectJsxExpressions = (source: string): Array<string> =>
  /return \(([\s\S]*?)\);/
    .exec(source)![1]
    .replace(/"[^"]*"|'[^']*'/g, '""')
    .match(/\{[^{}]*\}/g) ?? [];

describe('icon generator', () => {
  it('writes artwork attribute values as escaped text', () => {
    const source = generateIconSource(attributesSvg);

    expect(
      collectJsxExpressions(source).filter(
        (expression) => !GENERATOR_EXPRESSIONS.includes(expression),
      ),
    ).toEqual([]);
    expect(source).toContain('d="{1 + 1}"');
    expect(source).toContain('id="{iconColor}"');
    // the parser keeps entities as written, so they stay literal text too
    expect(source).toContain('clipPath="&amp;#123;width&amp;#125;"');
    // prettier switches to single quotes rather than keep `&quot;`
    expect(source).toContain(`data-note='a "b" &amp; &lt;c&gt; d'`);
  });

  it('refuses artwork that contains text, before writing any file', () => {
    const actions = getIconActions(textSvg);

    expect(actions).toHaveLength(1);
    expect(actions[0]).toThrow(/text/);
  });

  it('keeps `$` replacement patterns in artwork as literal text', () => {
    const source = generateIconSource(
      '<svg viewBox="0 0 24 24"><path d="M0 0$&amp;$`$\'" /></svg>',
    );

    expect(source).toContain('<Path d="M0 0$&amp;amp;$`$\'" />');
  });
});

describe('uploadIcons.mjs', () => {
  it('blocks SVG content that could be read as code, without generating a component', () => {
    const upload = spawnSync(
      'node',
      ['./scripts/uploadIcons.mjs', FIXTURE, '--targets=react', '--dry-run'],
      { cwd: BLADE_ROOT, encoding: 'utf8' },
    );

    expect(upload.status).toBe(1);
    expect(upload.stderr).toContain('`BraceAttributesIcon` was not generated');
    expect(upload.stderr).toContain('`BraceTextIcon` was not generated');
    expect(fs.existsSync(path.join(ICONS_DIRECTORY, 'BraceAttributesIcon'))).toBe(false);
    expect(fs.existsSync(path.join(ICONS_DIRECTORY, 'BraceTextIcon'))).toBe(false);
  });
});
