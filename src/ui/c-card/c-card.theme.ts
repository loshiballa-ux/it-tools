import { defineThemes } from '../theme/theme.models';

export const { useTheme } = defineThemes({
  dark: {
    backgroundColor: '#141f30',
    borderColor: '#1e2f49',
  },
  light: {
    backgroundColor: '#ffffff',
    borderColor: '#e5e9f0',
  },
});
