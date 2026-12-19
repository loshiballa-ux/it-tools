import { ArrowsShuffle } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'CSV ⇄ JSON converter',
  path: '/csv-json-converter',
  description: 'Convert CSV to JSON and JSON to CSV. Detects the delimiter, handles quotes and downloads the result.',
  keywords: ['csv', 'json', 'convert', 'excel', 'table', 'tabelë'],
  component: () => import('./csv-json-converter.tool.vue'),
  icon: ArrowsShuffle,
  createdAt: new Date('2026-12-14'),
});
