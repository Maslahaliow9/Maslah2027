# Maslah City

A free 3D game that runs in the browser, played sideways on a phone. Walk, drive, cycle or fly around, take delivery jobs, race and stop thieves. Go inside the mosque, school, shops, homes, hospital and car showroom. The car has a driver's seat view with a steering wheel and pedals. Money and level are saved on your device.

On a keyboard: arrows move, J punches, K kicks. Drag to turn the camera.

Twenty places to travel to (fly from the Travel map, or drive off the east or west end of any road): the home town, villages, the beach, the dunes, Dubai, Paris, London, New York, Rome and more.

The 3D engine is [three.js](https://threejs.org) (MIT licence, in `public/lib`).

## Your 2027 moments

Save the real moments of your 2027 and your city grows new places.

| You save | Your city gets |
|---|---|
| Something you learned | a school |
| Time with family | a home |
| Work you finished | a shop |
| A kind deed | a tree |
| A big dream | a star |

- Townspeople, goats and traffic move around. People scream and run from fights and crashes.
- Music and sounds are made in the browser.
- Add a photo or a voice note to any moment.
- Day and evening follow the time in Kenya.
- "Play the film of my year" tours your memories in date order.

## Privacy
Memories are private. Only dreams you choose to share show their title and your first name to others. The keeper can see names, emails, visit dates and memory counts, not memory contents. The app never shows private memories to the keeper, but whoever controls the database could technically read it. You can delete your account and everything in it from the menu.

## Run it
Cloudflare Workers with a D1 database. Apply `schema.sql`, set the `SETUP_CODE` secret, then deploy with `npx wrangler deploy`.
`node test/api.test.mjs` runs the tests.

Made by Maslah Aliow Abdow.
