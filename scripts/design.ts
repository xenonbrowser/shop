import { defineDesignCheckConfig, runSourceAudit } from '@xenonbrowser/design/check';
const audit = runSourceAudit(
  defineDesignCheckConfig({
    consumer: 'shop',
    sourceAudit: { roots: ['src', 'public'], allowedVendoredDirs: ['vendor/xenon-design'], allowRootRelative: true },
  }),
);
for (const finding of audit.findings) console.error(finding.file, finding.rule, finding.message);
if (!audit.ok) process.exitCode = 1;
else console.log('Xenon Design checked', audit.scannedFiles, 'files');
