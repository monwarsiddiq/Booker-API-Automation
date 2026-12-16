# Booker API Automation

Automated tests for a hotel booking API in the style of Restful-Booker, written with Playwright and TypeScript. The repository also has a Postman collection that can be run from the command line with Newman, k6 scripts for load testing and a GitHub Actions workflow that runs the suite in CI.

## Repository layout

```
Booker-API-Automation/
├── .github/workflows/   # CI workflow
├── data/                # test data
├── fixtures/            # Playwright fixtures
├── helpers/             # shared helper functions
├── perf/                # k6 performance scripts
├── postman/             # Postman collection and environment files
├── reports/             # generated test reports
├── tests/               # Playwright API specs
├── .env                 # environment configuration
├── playwright.config.ts
├── tsconfig.json
└── package.json
```

## Prerequisites

You need a current LTS release of Node.js and npm. Git is needed to clone the repository. k6 and Newman are installed separately, as described below.

## Install the project

```bash
git clone https://github.com/monwarsiddiq/Booker-API-Automation.git
cd Booker-API-Automation
npm install
```

If Playwright asks for browsers, run `npx playwright install`. API tests use Playwright's request client and usually do not need them.

## Configure the environment

Open `.env` in the project root and set the values for the API you are testing, such as the base URL and login credentials. Check the file for the exact variable names. Keep real credentials out of version control, and store them as repository secrets when the CI workflow needs them.

## Run the Playwright tests

```bash
npx playwright test                       # whole suite
npx playwright test tests/<spec>.ts       # one spec
npx playwright test --reporter=html       # HTML report
npx playwright show-report                # open the last report
```

## Set up k6

k6 is a standalone load testing tool. It is not an npm package, so it has to be installed on the machine that runs the scripts in `perf/`.

### macOS

```bash
brew install k6
```

### Install @types/k6 as a Dev Dependency

```Bash
npm install --save-dev @types/k6
```

### Check the install and run a script

```bash
k6 version
k6 run perf/<script>.js
```

Execute the k6 with passing the environment value and write a machine-readable summary:

```bash
dotenv -e .env -- node -e "const { spawnSync } = require('child_process'); const r = spawnSync('k6', ['run', '-e', 'BASE_URL=' + (process.env.BASE_URL || ''), 'perf/booking-load.ts'], { stdio: 'inherit', shell: true }); process.exit(r.status ?? 1);
```

## Set up Postman and Newman

Postman is the desktop and web app for building and running API requests. Newman is its command-line runner, which is what you want for scripts and CI.

### Postman app (optional)

Download Postman from [postman.com/downloads](https://www.postman.com/downloads/), install it, and sign in. To work with the collection by hand, choose Import and select the collection file from `postman/`.

### Install Newman

Newman runs on Node.js:

```bash
npm install -g newman
newman --version
```

### Install the HTML reporter

The `htmlextra` reporter produces a readable HTML report:

```bash
npm install -g newman-reporter-htmlextra
```

For a local install, use `npm install --save-dev newman-reporter-htmlextra`.

### Run the collection

When running the Playwright script Postman collection will run automatically as per the setup 


## Continuous integration

The workflow in `.github/workflows` runs the test suite on GitHub Actions. Add any values the tests need from `.env` as repository secrets or variables, and add steps for k6 or Newman if you want them to run in the same pipeline.

## License

MIT. See [LICENSE](./LICENSE).
