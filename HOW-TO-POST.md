# How to post a review

You never touch code. One file per film, and the site rebuilds itself in about a minute.

## 1. Add the poster (optional)

Put a JPEG in `assets/img/posters/`. Any size will do. Unless it is a big scan the site looks for the
same design in higher resolution and swaps it in, or failing that the best poster
it can find, and yours joins the row of other posters underneath. Name it something simple, all lowercase, dashes
for spaces: `emanuelle-e-francoise.jpg`. Around 900 pixels wide is plenty.

On GitHub: open the folder, **Add file → Upload files**, drag it in, **Commit changes**.

For editorial preparation, treat a supplied poster as the design reference. Look
for the sharpest genuine copy of that exact artwork first, and compare suitable
portrait alternatives. Check the actual image detail as well as its dimensions;
upscaling a small image does not improve its quality. Keep landscape posters and
other wide artwork in the gallery. If no better copy is available, keep the
supplied image and say so.

The verdict stamp is a joke or an opinion, never just a description. "Slay bells"
and "Walker's worst" work; "London coven" only says what the film is about. Take it
from what the review says, make sure it doesn't clash with the rating, and keep it
to two to four words (about 20 letters) so it fits the poster.

## 2. Write the review

Copy `_template/review-template.md` into `_posts/` and name it with today's date
followed by the film title:

```
_posts/2026-09-18-emanuelle-e-francoise.md
```

On GitHub: open `_posts/`, **Add file → Create new file**, type the name, paste the
template in, fill it out, **Commit changes**.

The block between the two `---` lines is the film's credits. Fill in what you know and
delete any line you don't want. The review goes underneath, as plain paragraphs.

Genres are free text. Whatever you type becomes a filter button on the front page and
a section on The Shelf, so spell them the same way each time (`giallo`, not `Giallo`
one week and `gialli` the next).

Rating is 0 to 5. It shows as eyes. 0 hides it, for when you can't decide.

## Trailer and score

Find the video on YouTube and copy the id from its address: in
`https://www.youtube.com/watch?v=dQw4w9WgXcQ` the id is `dQw4w9WgXcQ`. Put it on the
`trailer:` line. Score tracks go under `tracks:`, one `title` and `youtube` pair each.
Delete the lines you don't use. The page shows a thumbnail with a play button, and the
video only loads from YouTube when a reader presses it.

## Version seen

A `version:` line for the cut or copy you watched: "88 Films Blu-ray, uncut", "a worn
ex-rental VHS", "the BBFC-cut TV print". Shows in the credits block.

## Choosing stills

The artwork job prepares a numbered contact sheet in
`_poster_candidates/<slug>-stills.jpg` when a review has no stills. The review
can go up without a gallery. Only editorial selections appear on the page.
Use the stills refresh option to request a fresh sheet for a particular slug.

Check the film and year. Look for a face, a sense of place, a moment of tension
and something distinctive about the film. Vary the framing, avoid spoilers and
near-duplicates, and use fewer when the choices are poor. Check the mobile crops.

Enter the numbers in display order in the review's front matter, for example

```yaml
still_picks: [3, 6, 1, 9, 2]
art_picks: [4, 5]
```

The first four film frames appear in the strip. Further frames and then any
wide artwork appear in the viewer. Omit art_picks to keep existing artwork.
The artwork job saves the chosen files as stills and wide_art and removes the
temporary picks. Direct lists of local image paths also work. Refreshing a sheet
never replaces a published gallery. Check the result before signing off.

IMDb links and share cards are generated separately.

## Where to watch

Under `watch:` list the disc label or streaming home, one `label` per line with an
optional `url`. It shows in the credits block. Delete the lines if you don't know.

Add `checked: YYYY-MM-DD` to a verified source to show when its link was checked.
Label archive access and disc regions accurately. Keep any viewing link in the
review's body if it is part of the review itself.

Every review also offers a UK JustWatch search, labelled as a lookup rather than
a promise that the film is available. If you have verified the matching UK film
page and year, set `watch_guide:` to that page's URL to avoid a title search.

## Browsing and related films

The finder searches `title`, `aka`, `starring`, `director`, `year`, `country` and
`genres`. Separate co-production countries with `/`, for example `Italy / France`,
so the film appears under either country. Readers can combine filters and share
the resulting search URL.

Related reviews use shared directors, cast and genre tags and show the connection
on each card. They are automatic connections, not hand-picked recommendations from
Darren. Curated collections can be added separately when Darren has supplied them.

## 3. Wait a minute

GitHub rebuilds the site on every commit. If the page doesn't change, hard-refresh
(Ctrl+Shift+R). If it still doesn't, check the **Actions** tab on the repo for a red
cross and read the error, which is nearly always a missing quote mark in the credits.

## Fixing a review

Open the file in `_posts/`, click the pencil, edit, commit. Same for deleting: the
bin icon on the file page.
