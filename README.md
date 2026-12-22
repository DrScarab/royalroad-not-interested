# Royal Road – Not Interested on Search Results

A [Tampermonkey](https://www.tampermonkey.net/) userscript that adds a **Not Interested** button to every result on the Royal Road [advanced search](https://www.royalroad.com/fictions/search?advanced=true&globalFilters=true) page. Hide a fiction directly from the list instead of opening its page.

## Before / After

| Without the script | With the script |
| --- | --- |
| ![Before](docs/result-before.png) | ![After](docs/result-after.png) |

## Features

- Adds a native-looking **Not Interested** button next to every **Preview** button (desktop and mobile layouts).
- One click marks the fiction as *Not Interested* and removes it from the list.
- Toast notification with an **Undo** action.
- Uses Royal Road's own bookmark endpoint, so it respects your account's existing *Not Interested* list.
- Redirects to the login page if your session has expired.
- Works with dynamically loaded / paginated results.

## Installation

1. Install the [Tampermonkey](https://www.tampermonkey.net/) extension for your browser.
2. Install the script:
   - Open the raw file [`royalroad-not-interested.user.js`](royalroad-not-interested.user.js), or
   - Create a new script in Tampermonkey and paste its contents.
3. Visit the [advanced search](https://www.royalroad.com/fictions/search?advanced=true&globalFilters=true) page.

## How it works

The fiction page hides a fiction via a `POST` to `/fictions/setbookmark/{id}` with `type=hide`, `mark=True`, and the page's `__RequestVerificationToken`. This script performs the same request directly from the search results and then collapses the corresponding card.

## Compatibility

- Match scope: `https://www.royalroad.com/fictions/search*`
- Tested with Tampermonkey on desktop Chrome/Firefox.

## License

[MITNC-1.0](LICENSE)
