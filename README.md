# Grok Chess

[Open the board](https://jengliang.github.io/grok-chess/) · [Example game](https://jengliang.github.io/grok-chess/?moves=e2e4,e7e5,g1f3)

While parked, try saying

> Grok, play chess with me. I’m White. Open https://jengliang.github.io/grok-chess/?moves= in the browser. Keep the full list of moves in lowercase UCI, separated by commas. After each move, including mine, reopen that URL with the entire list after the equals sign. Announce your move and wait for me.

Grok must be able to navigate to arbitrary URLs with query strings. If it can't, tap each side's moves on the board. The site doesn't connect to Grok, listen to audio or push updates to another tab.

## Protocol

Open the base URL with one of these query strings. Every link reconstructs an independent position. Anyone with the URL can see it. Query strings may appear in browser history or hosting logs.

- `?moves=e2e4,e7e5` replays from the starting position. Use king coordinates for castling and append q, r, b or n to promote.
- `?fen=rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR_b_KQkq_-_0_1&last=e2e4` loads a six-field FEN. Use underscores or URL-encoded spaces. Optional moves replay from that FEN. A snapshot omits previous repetition history.
- Append `&view=black` to rotate.

Once the landing page shows **Try POST**, browser form navigation to `POST /grok-chess/position` with content type `application/x-www-form-urlencoded` and body `moves=e2e4%2Ce7e5&view=black` uses a scoped service worker to issue a 303 redirect. The same fields work for FEN. This requires the same browser profile and service worker support. External HTTP clients cannot POST to GitHub Pages.

## Development

Serve this folder over localhost or HTTPS for POST support. Open index.html directly for URL-only use. No build step. Move validation uses chess.js 1.4.0 (CommonJS bundle with a browser exports shim, see chess.LICENSE.txt).
