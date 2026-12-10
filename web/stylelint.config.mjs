export default {
  extends: ['stylelint-config-standard'],
  rules: {
    'import-notation': 'string',
    'color-no-hex': true,
    'color-named': 'never',
    'function-disallowed-list': ['rgb', 'rgba', 'hsl', 'hsla'],
    'declaration-property-value-allowed-list': {
      'font-size': ['/^var\\(/', 'inherit', '100%'],
      'font-family': ['/^var\\(/', 'inherit'],
    },
    'selector-class-pattern': '^[a-z][a-zA-Z0-9]*$',
    'selector-pseudo-class-no-unknown': [true, { ignorePseudoClasses: ['global'] }],
    'at-rule-no-unknown': [true, { ignoreAtRules: ['custom-media'] }],
    'media-query-no-invalid': null,
  },
  overrides: [
    {
      files: ['src/styles/tokens.css', 'src/styles/fonts.css'],
      rules: {
        'color-no-hex': null,
        'function-disallowed-list': null,
        'declaration-property-value-allowed-list': null,
      },
    },
  ],
}
