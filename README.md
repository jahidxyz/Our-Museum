# Our Museum
A 3D flower garden and gallery for two. Upload photos, pick two characters, send one link. No login.
English and Russian: the host picks the language the partner sees.

The story: the host meets the guest in the garden, takes their hand, walks them through the flowers
and the gate into the museum, tours the photos, then a kiss and a night-sky ending.

## Run locally
    npm install
    npm start          # http://localhost:3000   (without MONGO_URL, saves to ./data)

## Deploy: Railway (server + database) and Cloudflare (site)
1. Railway: New project -> Deploy from GitHub repo.
2. In the same project: + New -> Database -> MongoDB.
3. On the server service, Variables: add `MONGO_URL` = `${{MongoDB.MONGO_URL}}`.
4. Server service, Settings -> Networking -> Generate Domain.
5. Put that address in `public/config.js`.
6. Cloudflare: Workers & Pages -> Create -> import this repo. For Pages, output directory is `public` and there is no build command.
7. Optional: on Railway set `ALLOWED_ORIGIN` to the Cloudflare address.

## Editing
Open your own link and tap **Edit museum**: names, photos (add, replace, reorder, remove), captions and tour words. The partner link stays the same.

## The visit
She hugs him, receives a bouquet and a chocolate basket (tap 🧺 to look inside), and watches New Year fireworks with her head on his shoulder, and tours hand in hand. Kiss, hug, dance, classic dance and short messages work in the garden too. Your own link has **Her visits**; she is told you can see what she does.

## Music
Upload your own song (MP3/M4A, up to 8 MB) on the create or edit page; it loops during the visit.

## The story
Five chapters: garden, New Year fireworks, museum, a sealed love letter, and a wish with sky lanterns. The letter and the "together since" date are set on the create or edit page.

## Gifts
`gifts.js` models the bouquet and basket; `avatar.js` passes them from hand to hand. `public/choco/` holds rendered chocolate pictures; the host can add own photos on the create or edit page.

## Picture
`erosion.js` (erosion noise for mountains, ground and stone), `sky.js` (atmospheric scattering, volumetric clouds), `garden.js` (lake waves), `gl.js` (PBR materials, anime shading for the couple), `post.js` (motion blur, bloom, colour grading; lowers resolution by itself on slow phones).

## Links
- Partner link: `/m/<id>`
- Your own link: `/m/<id>#me=<key>` (walk in as the host; live together with your partner)
