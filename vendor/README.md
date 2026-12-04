# Third-party libraries (RT-09)

Committed as local files so the app runs from a static server without internet, `npm install` or a build step. Do not edit them.

| Library | Version | License | Files | Source |
| ------- | ------- | ------- | ----- | ------ |
| SweetAlert2 | 11.26.26 | MIT | `sweetalert2/sweetalert2.min.js`, `sweetalert2/sweetalert2.min.css` | npm package `sweetalert2` (`dist/`) |
| SortableJS | 1.15.7 | MIT | `sortablejs/Sortable.min.js` | npm package `sortablejs` |

To update: download the new version with `npm pack`, replace the files and the version above, and run the manual checks of the notification and drag and drop flows.
