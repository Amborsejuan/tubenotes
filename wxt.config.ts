import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  manifest: {
    name: 'TubeNotes — YouTube Transcript & Markdown Notes',
    description:
      'Extract clean YouTube transcripts, click timestamps to jump, and export to Obsidian/Notion Markdown, SRT, or AI prompts locally.',
    icons: {
      16: 'icon/16.png',
      48: 'icon/48.png',
      128: 'icon/128.png',
    },
    permissions: ['activeTab', 'sidePanel', 'storage', 'scripting'],
    host_permissions: ['https://www.youtube.com/*', 'https://youtu.be/*'],
    action: {
      default_title: 'Open TubeNotes',
    },
    side_panel: {
      default_path: 'sidepanel.html',
    },
  },
});
