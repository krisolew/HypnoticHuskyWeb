# Graphics that would improve the page

The page is complete without them.

## 1. Giving a paw

- **Purpose:** the button "Give a paw" in the demo. The app only knows a small lift of the paw, which is hard to see.
- **File:** `give-paw.png`, for `assets/poses` of the app, because the pose should exist there first.
- **Size:** 1152x864 pixels (4:3).
- **Transparency:** needed. Ask for a flat `#00FF00` background and key it out with the app's import tool.
- **Style references to attach:** `assets/poses/sit.png` (same dog, same framing) and `assets/poses/lie.png`.
- **Until then:** the dog lifts its paw a little, twice, with the movement of the app.

Prompt:

> Use the attached picture of the sitting husky as the exact reference. Draw the same dog in the same style, size, position
> and framing: clean dark ink outlines, layered grey, white and cream fur with thin spirals, diamonds and hatching drawn
> into it, light blue eyes. It sits as in the reference and looks at the viewer. The only change: it raises the front paw
> on the left side of the picture to the height of its chest and offers it to the viewer, pads slightly visible, friendly
> face, mouth closed. The other three paws, the tail, the body and the head stay exactly where they are. Full body inside
> the frame, nothing cropped. Flat, even #00FF00 background, no shadow, no ground, no text. 1152x864 pixels.

The social preview (`public/social.jpg`) is composed from existing pictures by `scripts/social.js`.
