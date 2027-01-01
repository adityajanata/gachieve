# Genshin Achievement Extractor: Instructions

> Read these instructions together with the attached screen recording or screenshots of the Genshin Impact Achievements menu.
> "Video" below means whichever was attached. The game UI can be in **Indonesian or English**.
> Do the job straight away without asking questions, and output JSON in the format below.

## Task

Go through every achievement category opened in the video and list:

1. Every achievement that is **already completed**, and
2. Every achievement that is **not completed yet but already has progress** (at least 1 lit star).

Unfinished achievements with **0 lit stars** are skipped (not started / not obtained yet).

## Reading the row

| Right-hand column | Meaning |
|---|---|
| Stamp `Tercapai` (ID) / `Achieved` (EN) + date | Completed |
| Progress number, e.g. `0/1`, `7/10`, `379/500` | Not completed |

Inside each category, unfinished achievements are listed first and completed ones come after. Since completed achievements now count too, **scroll coverage matters**: every row in the video has to be read, not just the top ones.

## Stars and stage (badge on the left of the name)

Work in this order for every row:

1. Count the star **slots** on the badge, lit and unlit together: always 1 or 3.
2. Look at the right-hand column: completed stamp or progress number.
3. Count the lit stars **only** if the badge has 3 slots and the row shows a progress number. Lit star = bright white. Unlit star = dark, blends into the badge background.

| Star slots | Right-hand column | Stage |
|---|---|---|
| 1 | Completed stamp | 1 |
| 1 | Progress number | skip |
| 3 | Completed stamp | **always 3**, whatever the stars look like |
| 3 | Progress number, 2 lit | 2 |
| 3 | Progress number, 1 lit | 1 |
| 3 | Progress number, 0 lit | skip |

The stamp only appears once all stars are earned, so a stamped badge with 3 slots is never stage 1 or 2.

Before writing `stage: 1` for a stamped row, look at its badge enlarged and make sure it really has 1 slot, not 3 small stars that blur together.

Sanity check, only for badges with 3 star slots that are still in progress: the primogem reward of the tier being worked on is usually 5 → 10 → 20. A reward of 10 usually means 1 star is lit; a reward of 20 usually means 2 stars are lit. Do not use this for 1-star badges, which can also give 10 or 20. If the reward and the stars disagree, look at the badge again and trust the stars.

## When something is unclear

- **Never guess a name or complete it from memory.** If a name cannot be read in full in any frame, skip that row.
- If the number of lit stars on an **unfinished** row is still unclear after checking other frames, use the **lower** count. If it may be 0, skip the row. Never lower the stage of a stamped row this way.

## Output format

A JSON array, in the order the achievements appear in the video (several arrays for a long list, see below):

```json
[
  { "name": "Lilin Menyala di Tengah Angin", "stage": 1 },
  { "name": "Petualang Belantara Berkilauan", "stage": 2 }
]
```

- Only two fields per item: `name` and `stage`. **No extra fields.**
- Write the name **exactly** as it appears in the game, in the video's language. Keep every dot, comma, exclamation mark and question mark: `Sentuhan Terakhir` and `Sentuhan Terakhir?` are two different achievements.
- Escape quotes inside names: `"\"Pembunuhan Feng Shui!\""`.
- No duplicates (the video scrolls, so the same row shows up in many frames).
- Output **only** JSON: no introduction, summary or notes.
- For a long list, write several complete arrays of at most 200 achievements each, one after another. Every array must be closed with `]`.
- If you run out of room, stop after a closed array and add one last line: `NOT FINISHED: reply "continue" for the rest.` When asked to continue, start a new array with the next achievement. This line is the only text allowed outside the JSON.

## Technical workflow (only if you can run code)

If you cannot run code, read the video or screenshots directly and follow the rules above. For screenshots, skip steps 1, 2 and 5.

1. Run `ffprobe` to check duration and resolution.
2. Extract 1 frame per second with `ffmpeg -vf fps=1`.
3. Look at one full frame first to find the right-hand panel, since its position depends on the resolution and aspect ratio. Crop to that panel (for example, about `crop=1120:860:730:140` for 1920x1080) and stack 2 frames vertically to read them faster.
4. Read every frame and record every row with its progress or stamp.
5. **Watch for rows cut off at the top or skipped by fast scrolling**, especially when switching categories. If a category's percentage doesn't add up, or a row is cut off, extract dense frames (`fps=5`) around that moment.
6. For badges that are hard to read, crop the badge (for example, ~110x110 px at x≈745 for 1920x1080) and scale it 3x to count slots and lit stars.
7. Compare the result with the frames once more, and check that every stamped row with 3 star slots has `stage: 3`. Then answer as described in "Output format".
