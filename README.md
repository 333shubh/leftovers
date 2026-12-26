# Leftovers

A house in the quiet days between Christmas and New Year. Live at https://leftovers-house.pages.dev

    npm start        # http://localhost:5180 and http://localhost:5180/system
    npm run bake     # re-render the rooms (needs Chrome and a decent graphics card)

- `src/` draws the street, the people, the sparkler and the fireworks, and plays the music. No dependencies.
- `render/` builds the rooms out of maths and path traces them into `rooms/`.
- `src/acts.js` is the small thing to put right in each room, and what it changes next year.
- `src/covers.js` finds books, films and songs as you type (Open Library, Apple, Wikipedia, Spotify). Only ids are kept.
- `src/gift.js` and `src/cards.js` are the things you leave for someone, and what they leave back. Anyone who has been round a house can also make a new one for somebody else.
- `src/dressing.js` is the crayon tin: colour in any part of the street or a room, and hang decorations. `src/parts.js` lists what can be coloured and `src/deco.js` draws the decorations. Coloured rooms keep their real light, because each one is also rendered with plain white parts (`rooms/*P.webp`) and maps of where those parts are (`rooms/*M.webp`).
- `src/house.js` makes the short link. The house is locked on your device with a new key, the locked copy is saved for 400 days, and the key stays in the link after the `#`, where no server ever sees it.
- `_worker.js` is the cupboard those locked copies sit in. It's the only thing that runs on a server.
- `src/slim.js` is the backup: if a copy can't be saved, everything is squeezed into one long link instead.
- `src/tokens.js` holds every colour, size and timing. The site and the design system both read it.

To jump around while reviewing: `/?at=street`, `/?at=living` (or any room), `/?at=midnight`, `/?at=next`.

To put it online, upload `leftovers-site.zip` to Cloudflare Pages (index.html, system.html, `_worker.js`, `_routes.json`, `src/` and `rooms/`). Make a fresh zip after any change. Short links need a KV namespace bound to the project under the name `HOUSES`.
