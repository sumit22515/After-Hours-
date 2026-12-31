# After Hours

An original cooperative 3D campus game for one to eight players. Open the bundled HTML in a recent desktop browser with WebGL 2. Use Chrome or Edge for the most complete media support. The game itself works offline.

## First night

* Click Find a hangout to walk toward the LHC or open the map with M and select another destination. The route may cross a patrol.
* WASD moves, dragging turns the camera, Shift runs, and C toggles crouching. The joystick and on-screen buttons work on touch screens. Crouch in a hedge to hide. Getting caught sends you back to the quad and costs up to 25 points.
* Press E near the LHC or Old Boys’ Hostel lift and press E again on the roof. At the other five destinations, use E at ground level. Tap the same prompt on mobile.
* Save a line at four stops to finish the story. Each chapter earns 100 points. Finish without getting caught for a 50-point bonus. Optional virtual avatar actions last 20 seconds. Enter opens chat.
* Use the gear menu for Surprise mode or Director mode. Director lets the host plan and save prompts before a game, choose destinations, and revise upcoming scenes.

## Co-op

Give each friend the same After Hours HTML file. Each player opens it locally. Choose Invite friends, enter a name and host a night. Wait for Online and share the seven-character code with trusted friends. They can enter the code in Invite friends and select Join room. Keep the host's tab open.

Online setup uses PeerJS signaling and WebRTC. Connections depend on network conditions and can expose network addresses to other peers. Tabs in the same browser can connect through BroadcastChannel. Room codes are invitations, not account authentication. Guests can read and save shared chat, notes and chapters. Start a fresh night before hosting if you wish to keep prior notes private.

## Journal and privacy

J opens the journal. Paste from any notes app or load a .txt or .md file. Choose Document to download Markdown or Make video to render a silent 3D recap with excerpts. Keep the game in view until the video finishes. Current progress and up to 12 past nights use local browser storage. Download anything you want to keep before clearing site data or switching devices.

Microphone recording is optional and requires consent from everyone nearby. It captures the device microphone only. Clips use IndexedDB and can be downloaded or deleted individually. Optional English or Hindi speech recognition depends on browser support and may send audio to the browser's speech provider. If that is unavailable, edit the transcript manually. Key words and highlights use local word frequency and sentence ranking. Only text explicitly added to the shared story is shared with peers. Files are not automatically synced with external apps.

## Source

With Node.js installed, run `npm ci`, `node test.cjs`, then `node build.cjs`. The resulting `dist/index.html` embeds scripts, fonts and third-party license notices.

The campus design takes inspiration from the [illustrated IIIT Delhi campus plan, page 50](https://iiitd.ac.in/sites/default/files/docs/about/2024/Informationbrochure2024-252425.pdf#page=50). The geometry, distances, hangouts, lifts, characters and patrols are fictional. This game is unaffiliated with the institute.

