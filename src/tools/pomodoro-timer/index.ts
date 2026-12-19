import { Alarm } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Pomodoro timer',
  path: '/pomodoro-timer',
  description: 'Work in focus sessions with short breaks. With a notification sound and a session counter.',
  keywords: ['pomodoro', 'timer', 'focus', 'productivity', 'study', 'koha'],
  component: () => import('./pomodoro-timer.tool.vue'),
  icon: Alarm,
  createdAt: new Date('2026-12-13'),
});
