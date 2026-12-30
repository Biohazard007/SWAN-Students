import 'vuetify/styles'
import { createVuetify } from 'vuetify'
import { aliases, mdi } from 'vuetify/iconsets/mdi-svg'

export default createVuetify({
  icons: { defaultSet: 'mdi', aliases, sets: { mdi } },
  theme: {
    defaultTheme: 'swan',
    themes: {
      swan: {
        dark: false,
        colors: {
          primary: '#17592a', // one step up from the logo green, #0e3e1a
          secondary: '#0e3e1a',
          error: '#a8321f',
          warning: '#8a5a00',
          success: '#17592a',
          background: '#ffffff',
          surface: '#ffffff',
          'on-surface': '#17251b',
          'on-background': '#17251b',
        },
        variables: { 'border-color': '#17251b', 'border-opacity': 0.14, 'medium-emphasis-opacity': 0.74 },
      },
    },
  },
  defaults: {
    VBtn: { variant: 'flat', rounded: 'md', height: 40 },
    VTextField: { variant: 'outlined', density: 'compact', hideDetails: 'auto', color: 'primary' },
    VSelect: { variant: 'outlined', density: 'compact', hideDetails: 'auto', color: 'primary' },
    VCombobox: { variant: 'outlined', density: 'compact', hideDetails: 'auto', color: 'primary' },
    VAutocomplete: { variant: 'outlined', density: 'compact', hideDetails: 'auto', color: 'primary' },
    VFileInput: { variant: 'outlined', density: 'compact', hideDetails: 'auto', color: 'primary' },
    VTooltip: { location: 'top' },
  },
})
