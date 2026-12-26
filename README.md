<div align="center">

[![Skyflow Rush · Prism Falls](media/cover.jpg)](https://skyflow-rush.vercel.app/)

# Skyflow Rush

**Ride the glass above the clouds. At the purple fork, throw yourself off the right edge.**

[**▶ Play in your browser**](https://skyflow-rush.vercel.app/)　 ·　 [**Download the offline game**](https://github.com/thatsavant/skyflow-rush/releases/download/v1.0.0/Skyflow-Rush.html)　 ·　 [**Get the 4K film**](https://github.com/thatsavant/skyflow-rush/releases/download/v1.0.0/Skyflow-Rush-4K.mp4)

**1,474 m** of course　 /　 **2** routes　 /　 **26** gold rings　 /　 **6** sky rings

</div>

## The split at Prism Falls

Halfway down the course, a purple strip appears on the right bank. Stay in the channel and you'll face the third gap. Take the strip and the sled sails out over open air. Look down for **Undercurrent**, a second glass slide winding through a row of rainbow arches. A jump at the far end carries you back to the upper pool.

<div align="center">

[![The sled leaves the upper bank and lands on Undercurrent](media/undercurrent.gif)](https://github.com/thatsavant/skyflow-rush/releases/tag/v1.0.0)

**The complete run · 42 seconds**  
[Download 1080p · 85 MB](https://github.com/thatsavant/skyflow-rush/releases/download/v1.0.0/Skyflow-Rush-X.mp4)　 ·　 [Download 4K · 303 MB](https://github.com/thatsavant/skyflow-rush/releases/download/v1.0.0/Skyflow-Rush-4K.mp4)

</div>

The film follows one automated run from the starting lip to the checkered arch. The camera changes and slow motion are part of the edit. The sled runs the same simulation you play. [See the driving inputs and camera cuts](rush/film.js).

## Your first run

1. **Choose Race.** Hold **W** on the first drop. Aim through the center ring and let the glowing ramp launch you across the gap.
2. **Ride the blue bank.** Climb high, then turn back into the water for a carve boost. Red stripes mark shallow edges. If you clear the lip, steer back while airborne.
3. **Pick your line.** Press **E** when the purple prompt appears to arm the assisted transfer, or steer over the marked right edge yourself. Keep to the main channel for all four gaps.
4. **Bring it home.** Jump dark whirlpools and tuck for the last gap. A fall sends you to a checkpoint and adds two seconds. Your best finish stays in your browser.

For a slower look at the waterfalls, switch to **Scenic ride**. The gaps close, race markers disappear and the camera dips through the waterline.

<table>
<tr><td width="50%"><img src="media/race.jpg" alt="Chase view on a banked glass turn"><br><b>01　The racing line</b> · Catch the gold rings.</td><td width="50%"><img src="media/waterline.jpg" alt="Surface view under a suspended rainbow tube"><br><b>02　The pools</b> · Switch to first person.</td></tr>
<tr><td><img src="media/transfer.jpg" alt="The two slides at different elevations"><br><b>03　Undercurrent</b> · Take the purple fork.</td><td><img src="media/flight.jpg" alt="The orange racing sled airborne above the clouds"><br><b>04　Final approach</b> · Line up before takeoff.</td></tr>
</table>

## Controls

| Action | Keyboard |
| --- | --- |
| Steer on water, glass or in the air | A / D or ← / → |
| Tuck / brake | W / S or ↑ / ↓ |
| Jump | Space |
| Arm the lower route at the fork | E |
| Switch between chase and first person | V |
| Look back | Hold C |
| Hide the HUD / fullscreen / sound | H / F / M |
| Pause / restart | Esc / R |

On touchscreens, drag to steer and use the on-screen jump, brake and tuck buttons. Tap the purple prompt for Undercurrent. Settings include reduced camera motion and resolution presets up to 4K.

## Inside the glass

| System | How it works |
| --- | --- |
| [Course](rush/course.js) | Each bank has its own height and width. The mesh and contact solver sample the same curved cross section. |
| [Handling](rush/race.js) | Steering, gravity, drag and bend forces determine whether you carve down or fly off the lip. Normal jumps allow air steering. The two route transfers follow guided arcs. |
| [Water](rush/flume.js) | A [baked wave field](bake.cjs) drives animated ripples and caustics. The shaders combine reflected sky, tinted glass and sunlight. |
| [World](rush/world.js) | The track is built from pitch and heading samples. A second spline carries the lower course. Custom generated sky and cloud textures give the scene depth. |
| [Sled](rush/sled.js) | The hull, pilot and skids are assembled from geometry. Spray follows both skids and cuts out in flight. |
| [Sound](rush/sound.js) | Web Audio shapes wind, spray and impacts in real time. The original score is exclusive to the film. |

## Run offline or rebuild

Download **[Skyflow-Rush.html](https://github.com/thatsavant/skyflow-rush/releases/download/v1.0.0/Skyflow-Rush.html)** and open it in a hardware-accelerated WebGL 2 browser. Three.js, textures, shaders and game code are embedded. No server or network connection is required.

To rebuild from source with Node.js and npm, run

```sh
npm ci
npm run build
npm test
```

The build writes the standalone HTML and [public/index.html](public/index.html). The browser checks use Playwright with installed Chrome. Run `npm run bake` to regenerate the wave texture before building. Vercel serves the committed `public/` directory on pushes to `main`.

---

<div align="center">

Built by [@thatsavant](https://github.com/thatsavant) with Three.js, GLSL and Web Audio　 ·　 [Play Skyflow Rush ↗](https://skyflow-rush.vercel.app/)

</div>
