import JSZip from 'jszip';

const srcModules = import.meta.glob('/src/**/*.{ts,tsx,css,json}', {
  query: '?raw',
  import: 'default',
}) as Record<string, () => Promise<string>>;

const rootModules = import.meta.glob(
  [
    '/index.html',
    '/package.json',
    '/tsconfig.json',
    '/vite.config.ts',
    '/metadata.json',
  ],
  {
    query: '?raw',
    import: 'default',
  }
) as Record<string, () => Promise<string>>;

const PUBLIC_ASSET_FILES = [
  'icon.svg',
  'apple-touch-icon.png',
  'pwa-192x192.png',
  'pwa-512x512.png',
  'pwa-maskable-512x512.png',
];

const PUBLIC_MANIFEST_JSON = JSON.stringify(
  {
    id: '/',
    name: 'CDBPRO — Concert Design Builder Pro',
    short_name: 'CDBPRO',
    description:
      'Concert Design Builder Pro (CDBPRO) — Interactive 3D concert stage lighting, photorealistic touring hardware, Timecode Show Timeline, RGB laser & pyro visualizer.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    display_override: ['fullscreen', 'standalone'],
    orientation: 'any',
    background_color: '#05080f',
    theme_color: '#05080f',
    categories: ['entertainment', 'music', 'graphics', 'productivity'],
    icons: [
      {
        src: '/pwa-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  },
  null,
  2
);

function ensureIndexHasManifestLink(html: string): string {
  if (html.includes('rel="manifest"') || html.includes("rel='manifest'")) {
    return html;
  }
  const manifestTag = '    <link rel="manifest" href="/manifest.json" />';
  if (html.includes('</head>')) {
    return html.replace('</head>', `${manifestTag}\n  </head>`);
  }
  return `${html}\n${manifestTag}`;
}

export async function exportProjectSourceZip(): Promise<{ fileCount: number }> {
  const zip = new JSZip();
  let fileCount = 0;

  const allTextLoaders: Array<[string, () => Promise<string>]> = [
    ...Object.entries(rootModules),
    ...Object.entries(srcModules),
  ];

  await Promise.all(
    allTextLoaders.map(async ([absPath, loader]) => {
      try {
        const zipPath = absPath.replace(/^\/+/, '');
        let content = await loader();
        if (typeof content !== 'string') return;
        if (zipPath === 'index.html') {
          content = ensureIndexHasManifestLink(content);
        }
        zip.file(zipPath, content);
        fileCount += 1;
      } catch {
        // Skip restricted or unavailable module paths cleanly
      }
    })
  );

  // Include explicit public/manifest.json for standalone landscape iPhone display
  zip.file('public/manifest.json', `${PUBLIC_MANIFEST_JSON}\n`);
  fileCount += 1;

  // Fetch public icon assets so the exported project builds cleanly out of the box
  await Promise.all(
    PUBLIC_ASSET_FILES.map(async (filename) => {
      try {
        const res = await fetch(`/${filename}`);
        if (!res.ok) return;
        const buf = await res.arrayBuffer();
        zip.file(`public/${filename}`, buf);
        fileCount += 1;
      } catch {
        // Ignore offline/missing optional icon asset
      }
    })
  );

  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'beyond3d-stage-app.zip';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Delay URL revocation so iOS Safari and mobile browsers finish reading the blob
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 10000);

  return { fileCount };
}
