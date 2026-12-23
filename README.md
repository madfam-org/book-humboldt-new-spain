# Alexander von Humboldt, *Political Essay on the Kingdom of New Spain* / *Ensayo político sobre el reino de la Nueva España*: Book I

The manuscript of an edition for the web: 38 pieces and 14 figures that move. English and Spanish (es-MX).

## Where the words come from

- *Political Essay on the Kingdom of New Spain*, translated by John Black, volume I, London, 1811 (English). Machine readings of several scanned copies, compared with each other and with images of the print.
- *Ensayo político sobre el reino de la Nueva-España*, translated by Vicente González Arnao, volume I, Paris, 1822 (Spanish). Machine readings of several scanned copies, compared with each other and with images of the print.

The page [`nodes/ha-001.md`](nodes/ha-001.md) tells the reader what is here and what is not, how the text was made, and what was
printed wrong and stays.

## What is in the folders

| Path | What it is |
|---|---|
| `work.yaml` | The title, the languages, the authors and translators, the order of the contents |
| `nodes/` | One file for each piece |
| `translations/` | The same pieces in the other language |
| `figures/` | Each figure with its page, its code and its still drawings. Made by `workshop/build.sh` |
| `references.json` | The books and scans that are cited, in CSL-JSON |
| `workshop/` | The source of the figures, and the kit that makes them |

`workshop/build.sh` makes the figures again. `node workshop/figkit/every.mjs . 30` then draws each one in many of its states and
says whether anything is missing.

The edition is made by MADFAM's publishing platform, which reads this folder as it is, at one exact commit.

## Rights

The named authors and translators died in or before 1925, and the printed books came out before 1931: the words are in the public domain
in Mexico and in the United States. The figures, their code, the captions and the notes of this edition are MADFAM's. No licence has
been chosen for them yet, so all rights in them are reserved. The coasts on the maps are straight lines between known capes, drawn for this edition; no map of the print is here.
