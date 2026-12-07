import { awscdk } from 'projen';
import { GithubCredentials, PullRequestLintTrigger } from 'projen/lib/github';
import { NodePackageManager, TrailingComma, Transform } from 'projen/lib/javascript';
const project = new awscdk.AwsCdkConstructLibrary({
  author: 'go-to-k',
  authorAddress: '24818752+go-to-k@users.noreply.github.com',
  majorVersion: 2,
  cdkVersion: '2.178.1',
  defaultReleaseBranch: 'main',
  projenCredentials: GithubCredentials.fromApp(),
  jsiiVersion: '~5.9.0',
  name: 'image-scanner-with-trivy',
  projenrcTs: true,
  repositoryUrl: 'https://github.com/go-to-k/image-scanner-with-trivy',
  description: 'Scan container images with Trivy in CDK deployment',
  prettier: true,
  prettierOptions: {
    settings: {
      singleQuote: true,
      jsxSingleQuote: true,
      trailingComma: TrailingComma.ALL,
      semi: true,
      printWidth: 100,
    },
  },
  eslintOptions: {
    dirs: ['src'],
    prettier: true,
    ignorePatterns: [
      'example/**/*',
      'lambda/**/*',
      'test/assets/**/*',
      'test/*.snapshot/**/*',
      '*.d.ts',
    ],
  },
  jestOptions: {
    configFilePath: 'jest.config.json',
    jestConfig: {
      testEnvironment: 'node',
      roots: ['<rootDir>/test', '<rootDir>/assets/lambda/test'],
      testMatch: ['**/*.test.ts'],
      transform: {
        '^.+\\.tsx?$': new Transform('ts-jest'),
      },
      snapshotSerializers: ['<rootDir>/test/snapshot-plugin.ts'],
    },
  },
  license: 'Apache-2.0',
  keywords: [
    'aws',
    'cdk',
    'aws-cdk',
    'docker',
    'trivy',
    'ecs',
    'ecr',
    'fargate',
    'container',
    'security',
  ],
  gitignore: [
    '*.js',
    '*.d.ts',
    'cdk.out/',
    '.DS_Store',
    'test/cdk-integ.*.snapshot/**/*',
    '!test/integ.*.snapshot/**/*',
  ],
  githubOptions: {
    pullRequestLintOptions: {
      // pull_request_target is restricted on public repos by default; the lint needs no write token
      trigger: PullRequestLintTrigger.PULL_REQUEST,
      semanticTitleOptions: {
        types: ['feat', 'fix', 'chore', 'docs', 'test', 'refactor', 'ci'],
      },
    },
  },
  tsconfigDev: {
    // tests (incl. assets/lambda, whose package.json is "type": "module") run as CommonJS under
    // ts-jest / ts-node, as with the former tsconfig.dev.json; jsii keeps node16 for src
    compilerOptions: { module: 'CommonJS' },
    exclude: ['test/integ.*.snapshot', 'test/cdk-integ.*.snapshot'],
  },
  devDeps: [
    '@aws-cdk/integ-runner@2.178.1-alpha.0',
    '@aws-cdk/integ-tests-alpha@2.178.1-alpha.0',
    'aws-sdk-client-mock',
  ],
  packageManager: NodePackageManager.PNPM,
  workflowNodeVersion: '24',
  npmTrustedPublishing: true,
  releaseEnvironment: 'npm-publish',
  jsiiReleaseVersion: '0.3.16',
  // deps: [],                /* Runtime dependencies of this module. */
  // description: undefined,  /* The description is just a string that helps people understand the purpose of the package. */
  // packageName: undefined,  /* The "name" in package.json. */
});
project.setScript('cdk', 'cdk');
// Integ tests run from TypeScript (ts-node) via `--language typescript`, so nothing emits
// integ.*.js and the committed snapshots are integ.*.ts.snapshot.
const integLambda = project.addTask('integ:lambda', {
  description: 'Build the Lambda bundle used by the integ tests',
  cwd: 'assets/lambda',
  exec: 'pnpm install --frozen-lockfile && pnpm build',
});
const integ = project.addTask('integ', { description: 'Run integ snapshot tests' });
integ.spawn(integLambda);
integ.exec('integ-runner --language typescript', { receiveArgs: true });
const integUpdate = project.addTask('integ:update', {
  description: 'Run integ tests and deploy on snapshot failure',
});
integUpdate.spawn(integLambda);
integUpdate.exec('integ-runner --language typescript --update-on-failed', { receiveArgs: true });
project.projectBuild.compileTask.prependExec('pnpm install --frozen-lockfile && pnpm build', {
  cwd: 'assets/lambda',
});
project.projectBuild.testTask.spawn(integ);

project.synth();
