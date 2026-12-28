const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([globalIgnores(['.expo/*', 'dist*/*', 'src/lib/database.types.ts']), expoConfig]);
