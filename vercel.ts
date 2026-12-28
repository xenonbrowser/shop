// Vercel evaluates this file before the build. Local and production defaults stay closed.
const preview = process.env.VERCEL_ENV === 'preview';
const policy = [
  "default-src 'none'",
  preview
    ? "img-src 'self' data: https://cdn.fourthwall.com"
    : "img-src 'self' https://imgproxy.fourthwall.dev https://cdn.fourthwall.com",
  "style-src 'self'",
  "font-src 'self'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
];
policy.push("script-src 'self'");
if (preview) policy.push("connect-src 'self'");

const headers = [
  {
    source: '/(.*)',
    headers: [
      { key: 'Content-Security-Policy', value: policy.join('; ') },
      { key: 'Referrer-Policy', value: 'no-referrer' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      ...(preview ? [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }] : []),
    ],
  },
];

export const config = {
  git: { deploymentEnabled: { main: false } },
  installCommand: 'pnpm install --frozen-lockfile',
  buildCommand: 'pnpm build:vercel',
  outputDirectory: 'dist/site',
  rewrites: preview
    ? [
        { source: '/', destination: '/api/preview' },
        { source: '/:folder(photos|small)/:file', destination: '/api/preview?asset=:folder/:file' },
      ]
    : [{ source: '/', destination: '/api/shop' }],
  headers,
};
