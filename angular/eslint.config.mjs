import tseslint from 'typescript-eslint';
import angular from 'angular-eslint';

export default tseslint.config(
  { files: ['**/*.ts'], extends: [...tseslint.configs.recommended, ...angular.configs.tsRecommended], processor: angular.processInlineTemplates },
  { files: ['**/*.html'], ignores: ['**/index.html'], extends: [...angular.configs.templateRecommended] },
);
