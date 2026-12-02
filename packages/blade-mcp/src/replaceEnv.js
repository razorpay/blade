// scripts/replace-env.js
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import * as dotenv from 'dotenv';

// Get the directory of the current module
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Define the paths to the files to be replaced
const SENTRY_UTILS_JS_PATH = path.resolve(__dirname, '../dist/utils/sentryUtils.js');
const FIGMA_TO_CODE_JS_PATH = path.resolve(__dirname, '../dist/tools/getFigmaToCode.js');
const ANALYTICS_UTILS_JS_PATH = path.resolve(__dirname, '../dist/utils/analyticsUtils.js');

// Empty Sentry DSN and Segment key are allowed so local builds work without release secrets.
const ENV_VALUE_FORMATS = {
  NODE_ENV: /^[a-z]+$/,
  BLADE_MCP_SENTRY_DSN: /^(https:\/\/[\w.@:/-]+)?$/,
  BLADE_SEGMENT_KEY: /^[\w-]*$/,
};

function readEnvValue(name) {
  const value = process.env[name] || '';
  if (!ENV_VALUE_FORMATS[name].test(value)) {
    // The value is not printed because it can be a release secret.
    throw new Error(`${name} does not match the expected format`);
  }
  return value;
}

// TODO: we should run this recursively for all files in dist folder
function replaceInFileSync(filePath, replacements) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');

    for (const { from, value } of replacements) {
      /*
       * JSON.stringify emits a valid JS string literal, and the replacer function
       * stops String.replace from expanding `$&`-style patterns inside the value.
       */
      const literal = JSON.stringify(value);
      content = content.replace(from, () => literal);
    }

    fs.writeFileSync(filePath, content, 'utf8');
  } catch (error) {
    console.error(`Error processing file ${filePath}:`, error);
    throw error;
  }
}

async function replaceEnvironmentVariables() {
  try {
    // Load env variables from .env file (if exists) or use process.env
    dotenv.config();
    const NODE_ENV = readEnvValue('NODE_ENV');

    // Replace NODE_ENV and SENTRY_DSN in server.js
    replaceInFileSync(SENTRY_UTILS_JS_PATH, [
      {
        from: /process\.env\.NODE_ENV\s*\?\?\s*['"]development['"]/g,
        value: NODE_ENV,
      },
      {
        from: /process\.env\.BLADE_MCP_SENTRY_DSN/g,
        value: readEnvValue('BLADE_MCP_SENTRY_DSN'),
      },
    ]);

    // Replace BLADE_SEGMENT_KEY in analytics utils
    replaceInFileSync(ANALYTICS_UTILS_JS_PATH, [
      {
        from: /process\.env\.BLADE_SEGMENT_KEY/g,
        value: readEnvValue('BLADE_SEGMENT_KEY'),
      },
    ]);

    // Replace NODE_ENV in figma-to-code.js
    replaceInFileSync(FIGMA_TO_CODE_JS_PATH, [
      {
        from: /process\.env\.NODE_ENV/g,
        value: NODE_ENV,
      },
    ]);

    console.log('Environment variables replaced successfully');
  } catch (error) {
    console.error('Error during environment variables replacement:', error);
    process.exit(1);
  }
}

/*
 * Only rewrite dist when run as the build step, not when imported by tests.
 * realpath matches import.meta.url, which Node resolves through symlinks.
 */
if (fs.realpathSync(process.argv[1]) === __filename) {
  replaceEnvironmentVariables();
}

export { replaceInFileSync };
