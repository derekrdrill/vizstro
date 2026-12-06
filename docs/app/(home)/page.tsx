import Link from 'next/link';

export default function HomePage() {
  return (
    <div className='mx-auto flex max-w-3xl flex-1 flex-col justify-center px-6 py-16'>
      <p className='mb-3 text-sm font-medium text-fd-muted-foreground'>The visual testing bistro</p>
      <h1 className='mb-4 text-4xl font-bold tracking-tight'>Vizstro</h1>
      <p className='mb-8 text-lg text-fd-muted-foreground'>
        Local-first visual regression for Storybook — the same CLI on a laptop and in CI, no Vizstro
        cloud. Sync, diff, report. Built by Chef Vizcenzo, Sous Tess, and Diffany the Expo.
      </p>
      <div className='flex flex-wrap gap-3'>
        <Link
          className='rounded-lg bg-fd-primary px-4 py-2 text-sm font-semibold text-fd-primary-foreground'
          href='/docs'
        >
          Read the docs
        </Link>
        <Link
          className='rounded-lg border border-fd-border px-4 py-2 text-sm font-semibold'
          href='/demo/'
        >
          Try the live demo
        </Link>
        <Link
          className='rounded-lg border border-fd-border px-4 py-2 text-sm font-semibold'
          href='https://github.com/derekrdrill/vizstro'
        >
          GitHub
        </Link>
      </div>
    </div>
  );
}
