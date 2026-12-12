# breachloop-web

The static site for the Breachloop repository review.

No backend, no build step. GitHub Pages serves these files directly:

- `index.html` — overview and interactive sample report
- `get-started.html` — setup walkthrough
- `docs.html` — documentation
- `checks.html` — coverage, hosted review vs full harness
- `pricing.html` — cost calculator
- `trust.html` — trust center
- `check.yml.txt` — the workflow users copy into their repository
- `assets/` — shared CSS, JS and icon

The review itself runs in the user's own GitHub Actions. See the workflow before committing it.

To preview locally:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.
