# Maslah City

A free 3D game that runs in the browser, played sideways on a phone. Walk, drive, cycle or fly around, take delivery jobs, race and stop thieves. Go inside the mosque, school, shops, homes, hospital and car showroom. The car has a driver's seat view with a steering wheel and pedals. Money and level are saved on your device.

On a keyboard: arrows move, J punches, K kicks. Drag to turn the camera.

Twenty places to travel to (fly from the Travel map, or drive off the east or west end of any road): the home town, villages, the beach, the dunes, Dubai, Paris, London, New York, Rome and more.

The 3D engine is [three.js](https://threejs.org) (MIT licence, in `public/lib`).

## Your 2027 moments

- Townspeople, goats and traffic move around. People scream and run from fights and crashes.
- Talk to townspeople, who remember if you hurt them. Keep a dog. Your home has a gym and a swimming pool, and you can swim in the sea.
- Original music stations, nature sounds and rain, all chosen in Settings.
- People are built from the [MakeHuman community](https://github.com/makehumancommunity/mpfb2) model (CC0) by `tools/bodies.py`.
- "My story" keeps a record of what you have done, on your own phone.

## Privacy
Memories are private. Only dreams you choose to share show their title and your first name to others. The keeper can see names, emails, visit dates and memory counts, not memory contents. The app never shows private memories to the keeper, but whoever controls the database could technically read it. You can delete your account and everything in it from the menu.

## Run it
Cloudflare Workers with a D1 database. Apply `schema.sql`, set the `SETUP_CODE` secret, then deploy with `npx wrangler deploy`.
`node test/api.test.mjs` runs the tests.

Made by Maslah Aliow Abdow.
