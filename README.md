# Maslah City

A free 3D game that runs in the browser. Walk or drive around the town, take delivery jobs, race, and stop thieves. Money and level are saved on your device. On a keyboard: arrows move, J punches, K kicks.

## Your 2027 moments

Save the real moments of your 2027 and watch a desert village grow from them.

| You save | The village grows |
|---|---|
| Something you learned | a school |
| Time with family | a home |
| Work you finished | a market stall |
| A kind deed | a tree |
| A big dream | a star |

- A 3D town with tarmac roads. Walk or drive with the round pad or arrow keys, drag to look around, or tap the ground.
- Music and sounds are made in the browser: footsteps, engine, horn, crashes, birds and goats.
- Cars and people stop at walls, trees, lamps, people and animals.
- Add a photo or a voice note to any moment.
- Day and night follow the time in Kenya.
- "Play the film of my year" tours your memories in date order.

The pictures in `public/pics` are illustrations made to look like northern Kenya, not photographs of real people or places.

## Privacy
Memories are private. Only dreams you choose to share show their title and your first name to others. The keeper can see names, emails, visit dates and memory counts, not memory contents. The app never shows private memories to the keeper, but whoever controls the database could technically read it. You can delete your account and everything in it from the menu.

## Run it
Cloudflare Workers with a D1 database. Apply `schema.sql`, set the `SETUP_CODE` secret, then deploy with `npx wrangler deploy`.
`node test/api.test.mjs` runs the tests.

Made by Maslah Aliow Abdow.
