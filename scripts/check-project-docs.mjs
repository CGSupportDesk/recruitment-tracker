import { existsSync, readFileSync } from 'node:fs';

const required = [
  'APPLICATION_AUDIT.md', 'FEATURE_INVENTORY.md', 'DESIGN_SYSTEM.md', 'BRAND_GUIDELINES.md',
  'UI_UX_AUDIT.md', 'QA_MASTER_PLAN.md', 'TEST_STRATEGY.md', 'TEST_CASES.csv',
  'TEST_DATA_INVENTORY.md', 'REQUIREMENTS_TRACEABILITY_MATRIX.csv', 'AUTOMATION_TEST_REPORT.md',
  'MANUAL_TEST_REPORT.md', 'DEFECT_REGISTER.csv', 'REGRESSION_TEST_REPORT.md',
  'SECURITY_AUDIT_REPORT.md', 'PERFORMANCE_TEST_REPORT.md', 'ACCESSIBILITY_AUDIT.md',
  'BROWSER_COMPATIBILITY_REPORT.md', 'DEVICE_COMPATIBILITY_REPORT.md', 'DEPLOYMENT_CHECKLIST.md',
  'PRODUCTION_READINESS_REPORT.md', 'KNOWN_ISSUES.md', 'CHANGELOG.md', 'FINAL_RELEASE_REPORT.md',
  'public/brand/truhyre-mark.svg', 'public/brand/truhyre-logo-horizontal.svg',
  'public/brand/truhyre-logo-stacked.svg', 'public/brand/truhyre-logo-monochrome.svg',
  'public/brand/truhyre-mark-16.png', 'public/brand/truhyre-mark-32.png',
  'public/brand/truhyre-mark-48.png', 'public/brand/truhyre-mark-192.png',
  'public/brand/truhyre-mark-512.png',
  'public/site.webmanifest',
  'public/robots.txt',
];

const missing = required.filter((file) => !existsSync(file));
const traceability = readFileSync('REQUIREMENTS_TRACEABILITY_MATRIX.csv', 'utf8').split(/\r?\n/).filter(Boolean);
const testCases = readFileSync('TEST_CASES.csv', 'utf8').split(/\r?\n/).filter(Boolean);
const requiredTestCaseFields = [
  'Test Case ID', 'Module', 'Submodule', 'Feature', 'Requirement Reference',
  'Scenario', 'Test Case Description', 'Testing Type', 'Priority', 'Severity',
  'Preconditions', 'Test Data', 'Execution Steps', 'Expected Result', 'Actual Result',
  'Execution Status', 'Environment', 'Browser or Device', 'Automation Status',
  'Execution Date', 'Defect Reference', 'Evidence or Screenshot', 'Additional Remarks',
];
const testCaseHeader = testCases[0]?.split(',') ?? [];
const missingTestCaseFields = requiredTestCaseFields.filter((field) => !testCaseHeader.includes(field));
const malformedTestCaseRows = testCases.slice(1).filter((row) => row.split(',').length !== testCaseHeader.length);

if (missing.length || traceability.length < 2 || testCases.length < 2 || missingTestCaseFields.length || malformedTestCaseRows.length) {
  if (missing.length) console.error(`Missing project artifacts: ${missing.join(', ')}`);
  if (traceability.length < 2) console.error('Requirements traceability matrix has no data rows.');
  if (testCases.length < 2) console.error('Test case repository has no data rows.');
  if (missingTestCaseFields.length) console.error(`Test case repository is missing required fields: ${missingTestCaseFields.join(', ')}`);
  if (malformedTestCaseRows.length) console.error(`Test case repository has ${malformedTestCaseRows.length} malformed row(s).`);
  process.exit(1);
}

console.log(`Project artifact check passed: ${required.length} files, ${testCases.length - 1} test cases, ${traceability.length - 1} traceability rows.`);
