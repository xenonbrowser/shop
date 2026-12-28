// Vercel evaluates this file before the build. Local and production defaults stay closed.
const preview = process.env.VERCEL_ENV === 'preview';
const policy = [
  "default-src 'none'",
  preview ? "img-src 'self'" : "img-src 'self' https://imgproxy.fourthwall.dev https://cdn.fourthwall.com",
  "style-src 'self'",
  "font-src 'self'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
];
if (preview) policy.push("script-src 'self'", "connect-src 'self'");

export const config = {
  git: { deploymentEnabled: { main: false } },
  installCommand: 'pnpm install --frozen-lockfile',
  ...(preview ? { buildCommand: 'pnpm build:preview' } : {}),
  outputDirectory: preview ? 'dist/preview' : 'public',
  functions: { 'api/preview.ts': { includeFiles: 'public/vendor/xenon-design/styles/tokens.css' } },
  rewrites: [{ source: '/', destination: preview ? '/api/preview' : '/api/shop' }],
  headers: [
    {
      source: '/(.*)',
      headers: [
        { key: 'Content-Security-Policy', value: policy.join('; ') },
        { key: 'Referrer-Policy', value: 'no-referrer' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        ...(preview ? [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }] : []),
      ],
    },
  ],
};
