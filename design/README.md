# Shared appearance

The site and offline Studio share this HCT theme script, Material Symbols Rounded sprite and three self-hosted variable font subsets. Their original licenses are in LICENSES.txt. The color roles are tailored for TOHI#. System theme, explicit light or dark mode, custom source color and increased contrast persist in browser local storage. This does not read a device wallpaper.

Use `npm ci --prefix design && npm run build --prefix design` to regenerate the JS bundle and assets. Rebuild Studio and the site afterwards. No network is needed at runtime for typography or themes.
