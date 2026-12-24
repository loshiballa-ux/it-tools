import type { GlobalThemeOverrides } from 'naive-ui';

export const lightThemeOverrides: GlobalThemeOverrides = {
  common: {
    primaryColor: '#12916bFF',
    primaryColorHover: '#1fa27aFF',
    primaryColorPressed: '#0c7a5aFF',
    primaryColorSuppl: '#1fa27aFF',
  },

  Menu: {
    itemHeight: '32px',
  },

  Layout: { color: '#f4f6f9', siderColor: '#ffffff', siderBorderColor: '#e5e9f0' },

  AutoComplete: {
    peers: {
      InternalSelectMenu: { height: '500px' },
    },
  },
};

export const darkThemeOverrides: GlobalThemeOverrides = {
  common: {
    primaryColor: '#12916bFF',
    primaryColorHover: '#1fa27aFF',
    primaryColorPressed: '#0c7a5aFF',
    primaryColorSuppl: '#1fa27aFF',
  },

  Notification: {
    color: '#1b2431',
  },

  AutoComplete: {
    peers: {
      InternalSelectMenu: { height: '500px', color: '#18202c' },
    },
  },

  Menu: {
    itemHeight: '32px',
  },

  Layout: {
    color: '#10151d',
    siderColor: '#151c26',
    siderBorderColor: 'transparent',
  },

  Card: {
    color: '#18202c',
    borderColor: '#253042',
  },

  Table: {
    tdColor: '#18202c',
    thColor: '#222c3b',
  },
};
