/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-var-requires */
// The GPU check on its own: a hover that only asks whether anything can animate imports gpuCheck, and FreshStage and the engine's
// other modules don't come with it (the PR review: in an app's split build they shared one ~6 KB gzipped chunk)

const ENGINE_MODULES = [
  '../FreshStage',
  '../runFreshStage',
  '../startQueue',
  '../loadFreshEngine',
  '../freshEngine',
];

describe('gpuCheck', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.resetModules();
  });

  it('loads without FreshStage or any other engine module', () => {
    jest.isolateModules(() => {
      ENGINE_MODULES.forEach((name) =>
        jest.doMock(name, () => {
          throw new Error(`${name} was loaded with the GPU check`);
        }),
      );
      expect(() => require('../gpuCheck')).not.toThrow();
    });
  });

  it('says why nothing can animate: no WebGL2, then a page found too slow or stalled', () => {
    const getContext = jest.spyOn(HTMLCanvasElement.prototype, 'getContext');
    let check: any;
    jest.isolateModules(() => {
      getContext.mockImplementation((() => null) as any);
      check = require('../gpuCheck');
    });
    expect(check.whyCantAnimate()).toBe('webgl2');

    jest.isolateModules(() => {
      getContext.mockImplementation(((type: string) =>
        type === 'webgl2' ? { getExtension: () => null, getParameter: () => '' } : null) as any);
      check = require('../gpuCheck');
    });
    expect(check.whyCantAnimate()).toBeNull();
    check.markStalled();
    expect(check.whyCantAnimate()).toBe('stalled');
    check.markSlow();
    expect(check.wasSlow()).toBe(true);
    expect(check.whyCantAnimate()).toBe('slow');
  });
});
