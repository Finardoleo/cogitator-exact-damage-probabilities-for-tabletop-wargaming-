# Cogitator

A damage probability calculator for Warhammer 40,000 (11th Edition), built with TypeScript and Vite.

Enter an attacking weapon and a defending target to get the expected number of unsaved attacks from an attack sequence.

## Features

- Hit and wound rolls (natural 1 always fails, natural 6 always succeeds)
- Strength vs. Toughness wound table
- Armour saves modified by Armour Penetration
- Optional invulnerable save (the better save for the defender is used automatically)
- Expected damage
- Feel No Pain
- Probability distribution and models destroyed
- Lethal Hits and Sustained Hits

### Planned

- Benefit of cover
- Devastating Wounds
- Random attacks and damage (D3, D6)

## Getting started

You need [Node.js](https://nodejs.org/) (LTS version).

```bash
npm install     # install dependencies (first time only)
npm run dev     # start the development server
```

Then open the address shown in the terminal, usually http://localhost:5173.

## Tests

```bash
npm test             # run the tests and watch for changes
npm test -- --run    # run the tests once
```

## Production build

```bash
npm run build      # type-check and build into dist/
npm run preview    # serve the built version locally
```

## Project structure

```
src/
├── engine/
│   ├── rules.ts     # individual game rules
│   ├── attack.ts    # full attack sequence
│   └── types.ts     # Weapon and Target
└── main.ts          # connects the page to the engine
tests/               # Vitest tests for the engine
index.html           # the form
```

## Disclaimer

This is an unofficial, non-commercial fan project. It is not affiliated with or endorsed by Games Workshop. Warhammer 40,000 is a trademark of Games Workshop Limited.