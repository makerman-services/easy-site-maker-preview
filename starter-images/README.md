# Starter pictures (Easy Site Maker)

`manifest.json` says which picture each starting point and each trade shows by default.
- `templates.<id>.hero` / `.section`: one per starting point (12 ids).
- `trades.<trade>.hero` / `.section`: used by "describe it" when the words match the trade's `keywords`; otherwise the starting point's picture is used.
- `interim: true` = an existing Content cover (or a crop of it) shown until the real pictures arrive.

Content Creator: drop Grok Imagine files in the project's `starter-images/incoming/` (outside the published app/) named
`<template-or-trade>-hero.jpg` and `<template-or-trade>-section.jpg`
(ids: shop booking linkbio business event portfolio cafe quote salon coach realestate club;
trades: electrician plumber cleaner landscaper builder mechanic beauty office).
Then run `python3 tools/import_starter_images.py`. It resizes (hero <=1600px wide, section <=1000px, JPEG ~q80, <300KB), strips metadata, writes to `starter-images/img/` and updates this manifest.  The originals in `incoming/` are never published. Keep the Grok mark; don't crop it.
Only pictures made by Content Creator go in. Never draw or generate pictures in code.
