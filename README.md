# anime.radio (iOS 6 Web App)

A faithful interactive web recreation inspired by Yimeng Wang's classic **Moe FM v2.0.1** iOS 6 client (`https://moe-fm.appstor.io/`), featuring live imported web radio streaming with real-time song/artist/artwork updates.

## iOS App Screens Included
1. **Full-Screen Artwork Player (Hidden Controls)** — pure portrait album cover with black iOS 6 status bar and translucent bottom metadata gradient (`Title`, `Artist`, `Album`).
2. **Full-Screen Artwork Player (Revealed Controls)** — swipe left/right from either edge (or tap) to slide up the brushed dark-gray skeuomorphic toolbar (`Play/Pause`, `Favorite ♥`, `Trash`, `Next`, `List`) with a thin scrub bar at the top seam.
3. **Favorite Songs (`喜爱的歌曲`)** — glossy royal-blue iOS 6 navigation bar, crisp white `UITableView` rows with bold navy titles & gray album subtitles, `Edit` mode delete circles via the `All` action sheet, and the glossy blue bottom station bar (`Pastoral`).
4. **Album Details (`专辑详情`)** — pointed iOS 6 `< Albums` back button, square album cover header (`Release Date`, `Artist`, catalog code, album favorite heart), clean tracklist rows, and bottom `Pastoral` bar.
5. **Albums (`专辑`)** — clean cover-thumbnail list pushing directly into `Album Details`.
6. **Radio (`电台`) & Account (`帐号`)** — authentic iOS 6 pinstripe grouped tables for switching stations, importing local MP3/WAV/OGG/M4A files, switching `EN / 中文`, binding/signing out of a local Moe FM account, tuning the **3-band Web Audio Equalizer**, switching the **5 backdrop themes** (`Default`, `Sandy`, `Gray`, `Woody`, `Graphited`), testing custom compatible API endpoints, and inspecting live **`moefou4j` `PlaylistItem` JSON**.

## Reference Architecture (`mariotaku/moe.fm`)
- [moefou-api.js](moefou-api.js) mirrors the `moefou4j` `PlaylistItem` schema (`up_id`, `sub_id`, `sub_type`, `wiki_id`, `wiki_type`, `cover: { small, medium, square, large }`, `favorite_sub` with `fav_type = 1` for love and `fav_type = 2` for ignore/trash), `logListened`, `getRadioPlaylist`, and `NoDuplicatesArrayList` queue semantics without embedding any third-party OAuth secrets.
- [audio.js](audio.js) adds a real 3-band Web Audio API Equalizer (`120 Hz` Bass / `1 kHz` Mid / `7.5 kHz` High) modeled on `mariotaku/moe.fm`'s equalizer menu.
- Player metadata titles scroll cleanly via marquee animation when longer than the frame, inspired by `MarqueeTextView`.

## Run Locally
Double-click `index.html`, or run:
```powershell
powershell -ExecutionPolicy Bypass -File .\serve.ps1 -Port 8770
```
Then open `http://localhost:8770/`. On mobile viewports (`≤ 520px`), the iPhone frame automatically drops away for a native edge-to-edge experience.
