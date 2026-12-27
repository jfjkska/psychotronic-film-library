---
# Copy this file into _posts/ and name it  YYYY-MM-DD-film-title.md
# (the date is the day you post, not the film's year)
title: "Film Title"
aka: "Other titles it goes by"            # optional
date: 2026-01-31 12:00:00 +0000            # posting day; add a time so same-day posts keep their order
year: 1972
tmdb: 12345                                 # optional: TMDB film id, only if the poster fetch picks the wrong film
tmdb_poster: /abc123.jpg                    # optional: a specific TMDB poster path, from a candidates sheet
director: "Director Name"
country: Italy                              # optional
starring: "Lead One, Lead Two, Lead Three"  # optional
music: "Composer Name"                      # optional
runtime: "88 min"                           # optional
version: "Arrow Blu-ray, uncut"             # optional: the cut or copy you watched
genres: [giallo, horror]                    # one or more, in square brackets
rating: 3                                   # 0 to 5 eyes (0 hides the rating)
verdict: "Slay bells"                       # optional, stamped on the poster: a joke or an opinion, never just a description
poster: /assets/img/posters/film-title.jpg  # optional, drop the image in that folder
# Choose from the numbered stills sheet after the first artwork run.
# still_picks: [3, 1, 2, 5, 6]
# art_picks: [4]  # wide artwork goes last
watch:                                      # optional: where it can be seen
  - label: "88 Films Blu-ray"
    url: https://example.com                # url is optional
  - label: "Plex (free, with ads)"
watch_guide: https://www.justwatch.com/uk/movie/example # optional: only use a verified matching film/year
trailer: dQw4w9WgXcQ                        # optional: the YouTube video id (the bit after v= in the link)
tracks:                                     # optional: score tracks, same idea
  - title: "Main theme"
    youtube: dQw4w9WgXcQ
excerpt: >-
  One or two sentences shown on the front page and in the RSS feed.
# Optional: a short, specific search/social description. Defaults to the excerpt.
# description: "What makes this film worth finding, in one or two short sentences."
---

Write the review here. Plain paragraphs, one blank line between them.

**Bold** and *italics* work. So do [links](https://example.com).
