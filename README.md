# Voice Chess

[Open the board](https://jengliang.github.io/voice-chess/) · [Example game](https://jengliang.github.io/voice-chess/?moves=e2e4,e7e5,g1f3)

Play with an AI agent that can open URLs and hear spoken moves through a microphone. Try saying

> Open https://jengliang.github.io/voice-chess/ and start checking the live tab immediately, then every five seconds. Ask which color I want while you keep checking. My color selection or my first White move is my answer. If I’ve played White’s opening move, keep it and play one legal Black reply without asking again.

Use Play White or Play Black to keep roles visible. Preserve `human=white` or `human=black` in every link. Board orientation is independent of color. The Legal moves section lists valid UCI moves for the current side. When a player taps a legal move, the browser reads it aloud if speech synthesis is available. Repeat replays the latest move, even with automatic voice off. Loading links, flipping and undoing do not trigger announcements. Your agent may miss audio or lack access to the current page. Confirm the move verbally if needed.

The agent needs to open URLs with query strings in your browser. If it can’t, you can tap both sides’ moves. The board uses browser speech synthesis. It never requests microphone access or connects directly to an AI provider. In a vehicle, play only while parked.

[Instructions for AI agents](https://jengliang.github.io/voice-chess/#agent-instructions) are embedded in the board HTML. The guide opens on the color selection screen and folds away during play.

## Protocol

Open the base URL with one of these query strings. Every link reconstructs an independent position. Anyone with the URL can see it. Query strings may appear in browser history or hosting logs.

- `?moves=e2e4,e7e5` replays from the starting position. Use king coordinates for castling and append q, r, b or n to promote.
- `?fen=rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR_b_KQkq_-_0_1&last=e2e4` loads a six-field FEN. Use underscores or URL-encoded spaces. Optional moves replay from that FEN. A snapshot omits previous repetition history.
- Append `&view=black` to rotate.

Once the service worker is active, browser form navigation to `POST ./position` with content type `application/x-www-form-urlencoded` and body `moves=e2e4%2Ce7e5&view=black` uses a scoped service worker to issue a 303 redirect. The same fields work for FEN. This requires the same browser profile and service worker support. External HTTP clients cannot POST to GitHub Pages.

## Development

Serve this folder over localhost or HTTPS for POST support. Open index.html directly for URL-only use. No build step. Move validation uses chess.js 1.4.0 (CommonJS bundle with a browser exports shim, see chess.LICENSE.txt).
