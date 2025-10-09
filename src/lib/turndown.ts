import TurndownService from 'turndown';

export const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
});

// Configure turndown to handle email-specific HTML better
turndown.addRule('removeStyles', {
  filter: ['style', 'script'],
  replacement: () => ''
});

turndown.addRule('preserveLineBreaks', {
  filter: 'br',
  replacement: () => '\n'
});