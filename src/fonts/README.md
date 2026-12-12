# Fonts that ship inside the app

These font files are built into index.html by build.mjs, so the app never downloads a font
(no request to Google Fonts or any other server).

| Font | Used for | Files | License |
| --- | --- | --- | --- |
| Atkinson Hyperlegible (Braille Institute of America) | all app text | latin and latin-ext, 400 and 700 | SIL Open Font License 1.1 |
| Montserrat (The Montserrat Project Authors) | the app name and motto | latin and latin-ext, 500 and 600 | SIL Open Font License 1.1 |
| Comic Neue (The Comic Neue Project Authors) | the optional playful look | latin, 400 and 700 | SIL Open Font License 1.1 |

The files come unchanged from the @fontsource packages (version 5.3.1), which repackage the Google Fonts
releases. The full license text for each font is in the LICENSE-*.txt files next to this one. The SIL Open
Font License allows bundling the fonts in an app, free or paid, as long as the fonts are not sold by themselves
and the copyright notice and license stay with them.

Languages these fonts do not cover (Arabic, Hindi, Japanese, Chinese) use the phone's own fonts, as before.
