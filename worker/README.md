# TraderLab shared features

The static site runs from `docs/` on GitHub Pages. The standalone HTML embeds the same simulator. Both support local practice, decision replay, goals and device history. The connected site also stores signed-in players’ ranked weekly attempts, journals and feedback.

Use Node.js 24 or later to run the simulator and SQLite checks with `node --test tests/*.test.cjs`. Run `node worker/build.cjs` to build the connected site. The build reads the browser assets from `docs/` in this repository or `dist/` in a Sites checkout and emits the Worker at `dist/server/index.js`.

On ChatGPT Sites, bind D1 as `DB`, include the `drizzle/` migrations in the deployment, and use the authenticated user identity supplied by the hosting platform. An authenticated gateway must set this identity if you deploy the Worker elsewhere. Configure the gateway to strip incoming client identity headers before supplying its own.

Each weekly challenge rolls over on Monday at 00:00 UTC. The server calculates ranked scores from the twelve submitted allocations. The leaderboard shows pseudonyms, scores and net profit. Feedback and reports accept optional simulation context. Journals belong to the account that submitted them.
