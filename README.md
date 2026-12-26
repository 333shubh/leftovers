# Leftovers

A house in the quiet days between Christmas and New Year. Live at https://leftovers-house.pages.dev

    npm start        # http://localhost:5180 and http://localhost:5180/system
    npm run bake     # re-render the rooms (needs Chrome and a decent graphics card)

- `src/` draws the street, the people, the sparkler and the fireworks, and plays the music. No dependencies.
- `render/` builds the rooms out of maths and path traces them into `rooms/`.
- `src/acts.js` is the small thing to put right in each room, and what it changes next year.
- `src/covers.js` finds books, films and songs as you type (Open Library, Apple, Wikipedia, Spotify). Only ids are kept.
- `src/gift.js` and `src/cards.js` are the things you leave for someone, and what they leave back. They travel inside the link, after the `#`, so nothing is stored on a server.
- `src/slim.js` shrinks photos, drawings and voices when a link is copied, so the link stays as short as it can.
- `src/tokens.js` holds every colour, size and timing. The site and the design system both read it.

To jump around while reviewing: `/?at=street`, `/?at=living` (or any room), `/?at=midnight`, `/?at=next`.

To put it online, upload `leftovers-site.zip` (just index.html, system.html, `src/` and `rooms/`) to Cloudflare Pages. Make a fresh zip after any change.
