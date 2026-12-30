# Maslah 2027: your year as a living village

Save the real moments of your 2027 and watch a desert village grow from them.

| You save | The village grows |
|---|---|
| Something you learned | a school |
| Time with family | a home |
| Work you finished | a market stall |
| A kind deed | a tree |
| A big dream | a star |

- Walk with the round pad, the arrow keys, or by tapping the ground.
- Add a photo or a voice note to any moment.
- Day and night follow the time in Kenya.
- "Play the film of my year" tours your memories in date order.

## Privacy
Memories are private. Only dreams you choose to share show their title and your first name to others. The keeper can see names, emails, visit dates and memory counts, not memory contents. The app never shows private memories to the keeper, but whoever controls the database could technically read it. You can delete your account and everything in it from the menu.

## Run it
Cloudflare Workers with a D1 database. Apply `schema.sql`, set the `SETUP_CODE` secret, then deploy with `npx wrangler deploy`.
`node test/api.test.mjs` runs the tests.

Made by Maslah Aliow Abdow.
