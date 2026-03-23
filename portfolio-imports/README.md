# Personal Portfolio Imports

Place your private portfolio JSON files in this folder and import them explicitly.

Example command:

```bash
npm run import:portfolio -- portfolio-imports/my-portfolio.json
```

Rules:
- this repository ignores `portfolio-imports/*.json` at the root of this folder
- keep your real personal imports there so they do not get committed
- committed examples live under `portfolio-imports/examples/`
- import files are intended for first-time or empty-database setup

Format:

```json
[
  {
    "symbol": "NVDA",
    "name": "NVIDIA Corporation",
    "quantity": 10,
    "assetType": "equity"
  },
  {
    "symbol": "BTC",
    "name": "Bitcoin",
    "quantity": 0.1,
    "assetType": "crypto"
  }
]
```

`assetType` is optional if the symbol is covered by the built-in crypto symbol map.
