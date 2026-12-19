import { World } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Currency converter',
  path: '/currency-converter',
  description: 'Convert between world currencies, including the Albanian lek, with daily rates.',
  keywords: ['currency', 'exchange', 'rate', 'lek', 'all', 'eur', 'usd', 'kurs', 'monedha'],
  component: () => import('./currency-converter.tool.vue'),
  icon: World,
  createdAt: new Date('2026-12-14'),
});
