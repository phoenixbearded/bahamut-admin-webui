# Bahamut web UI: restyle, build and deploy

This project is built to work alongside https://github.com/BahamutXIV/bahamut, credit goes to @swstegall
@rubymatrix
@AuroraFlare
@Aeshur

The CSS is baked into the image. Every style change needs: edit, build, copy, load, recreate.

Run all commands from the folder that **contains** `webui/`, unless noted.

## Screenshots

The Changed page lists every setting that differs from its default.

![Changed page](docs/screenshots/changed.png)

<details>
<summary>Player & combat</summary>

![Player & combat page](docs/screenshots/player.png)

</details>

<details>
<summary>Monsters</summary>

![Monsters page](docs/screenshots/monsters.png)

</details>

<details>
<summary>Notorious monsters</summary>

![Notorious monsters page](docs/screenshots/notorious-monsters.png)

</details>

<details>
<summary>Movement & travel</summary>

![Movement & travel page](docs/screenshots/movement.png)

</details>

<details>
<summary>World & rules</summary>

![World & rules page](docs/screenshots/world.png)

</details>

<details>
<summary>Accounts & services</summary>

![Accounts & services page](docs/screenshots/accounts.png)

</details>

## 1. Change the style

Almost everything is in `webui/app/style.css`. Back it up first:

    cp webui/app/style.css webui/app/style.css.bak

The "Jewel theme" block at the bottom overrides the base styles above it. Edit that
block, or delete it to get the navy and gold theme back. Where a variable is defined
twice in `:root`, the later one wins.

| Variable | Controls |
|---|---|
| `--night` | Page, header and input background |
| `--panel` | Card background |
| `--line` | Borders |
| `--ivory` | Main text |
| `--muted` | Secondary text |
| `--gold` | Title and button hover |
| `--aether` | Focus outline and save message |
| `--gem` | Accent color of the current page |

Page colors are set by `[data-tab=...]`: `changed`, `search`, `player`, `mobs`, `nm`,
`travel`, `world`, `services`.

| Selector | Element |
|---|---|
| `.bar`, `nav a` | Header and page tabs |
| `nav a[aria-current]` | Selected tab |
| `.grid`, `.card` | Card layout and cards |
| `.card.changed` | Settings that differ from default |
| `.when` | Timing label |
| `input[role=switch]` | On/off switches |

To use a different stylesheet, paste its rules at the end of `style.css`. A theme
written for another site will not match these class names, so copy its colors and
fonts onto the selectors above.

### Fonts

    cd webui
    npm install @fontsource/<font-name>

Then change the `@fontsource` import in `app/layout.js` and the `font-family` names in
`style.css`. Commit `package.json` and `package-lock.json` together, or `npm ci` will
fail during the build.

Without Node on the machine, run the install in a container (from `webui/`):

    docker run --rm --user "$(id -u):$(id -g)" -e HOME=/tmp -v "$PWD":/app -w /app node:24-alpine npm install @fontsource/<font-name>

## 2. Build

Keep the current image as a rollback, then build:

    docker tag bahamut-webui:latest bahamut-webui:previous
    docker build -t bahamut-webui:latest ./webui

(The `tag` command fails harmlessly if there is no image yet.)

## 3. Preview before shipping (optional)

This uses a throwaway copy of the settings, so the server is not touched. Replace the
path with a Bahamut checkout on this machine.

    rm -rf /tmp/bahamut-settings
    cp -r /path/to/bahamut/settings /tmp/bahamut-settings
    docker run --rm -p 127.0.0.1:8090:8090 --user "$(id -u):$(id -g)" \
      -e WEBUI_PASSWORD=test -v /tmp/bahamut-settings:/settings:Z bahamut-webui:latest

Open http://127.0.0.1:8090 and log in as `admin` / `test`. Stop with Ctrl+C.

## 4. Copy to the NAS

Set your NAS login once per terminal:

    NAS_USER=yourname

    docker save -o bahamut-webui.tar bahamut-webui:latest
    scp -O bahamut-webui.tar "$NAS_USER"@192.168.1.bla:/volume1/docker/bahamut/

## 5. Load into Docker on the NAS

    ssh -t "$NAS_USER"@192.168.1.bla sudo /usr/local/bin/docker load -i /volume1/docker/bahamut/bahamut-webui.tar

Expected: `Loaded image: bahamut-webui:latest`

## 6. Deploy

In Dockhand, redeploy the `ffxiv-bahamut` stack and make sure the `webui` container is
**recreated**. A restart keeps the old image.

Check on the NAS that these two IDs match:

    sudo /usr/local/bin/docker image inspect -f '{{.Id}}' bahamut-webui:latest
    sudo /usr/local/bin/docker inspect -f '{{.Image}}' ffxiv-bahamut-webui-1

Then hard-refresh the browser (Ctrl+Shift+R). The login is `admin` and the
`WEBUI_PASSWORD` set in Dockhand.

## Roll back

On the Nobara machine:

    docker tag bahamut-webui:previous bahamut-webui:latest

Then repeat steps 4 to 6.

## Problems

| Symptom | Likely cause |
|---|---|
| Old look after deploy | Container not recreated, or image not loaded on the NAS |
| `npm ci` fails in the build | `package-lock.json` does not match `package.json` |
| `Permission denied` when saving | `settings/` is not writable by 1026:100 |
| Page will not load | Check `docker logs ffxiv-bahamut-webui-1` |
| Saved but no change in game | Read the timing label; some need a relog or restart |
