## What

This Pull Request refactor typo's name mounth and inicial day

## Why?

the old typo name could make confusion

## how to test

- `npm run check-types` No errors
- `npm test` Green
- `grep -rnE --exclude='20261208144411_weekly_schedules.ts' 'mounth|inicialDay|incialDay' src README.md` empty (new migration not include)
