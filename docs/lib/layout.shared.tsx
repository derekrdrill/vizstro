import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { appName, gitConfig } from './shared';

export function baseOptions(): BaseLayoutProps {
  return {
    githubUrl: `https://github.com/${gitConfig.user}/${gitConfig.repo}`,
    links: [
      {
        active: 'nested-url',
        text: 'Docs',
        url: '/docs',
      },
      {
        active: 'url',
        text: 'Live demo',
        url: '/demo/',
      },
    ],
    nav: {
      title: (
        <>
          <span aria-hidden='true'>👨‍🍳</span>
          <span>{appName}</span>
        </>
      ),
    },
  };
}
