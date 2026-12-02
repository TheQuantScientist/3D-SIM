# Image analysis

The four supplied images have no embedded capture date or useful EXIF fields. Their native sizes are small: 258×180, 302×180, 265×150 and 218×180 pixels respectively. They are visual references, not dimensioned drawings. Details below are limited to what is visible.

## `Azuma_train_1.webp`

- **View:** Elevated three-quarter view from the leading end, showing much of one side and the roofline as the train recedes.
- **Exterior geometry:** Smooth, rounded wedge nose; sloped windscreen integrated into the cab face; repeated rectangular passenger windows and coach joints along a long, low body. The visible side has passenger doors, but the low resolution and perspective make exact door/window spacing unsuitable for measurement.
- **Roof equipment:** The train is under overhead electrification infrastructure. Roof equipment is largely hidden by distance and perspective; no pantograph can be identified confidently.
- **Underframe/bogies:** Several dark underframe zones and approximate wheel/bogie positions are visible, but not enough to model equipment or bogie geometry.
- **Appearance:** Pale silver/white body, dark window band, red side stripe and yellow cab nose. Reflective glass and diffuse daylight. No clear text/logo readable at this resolution.
- **Construction cues:** Relative nose-to-carbody proportions, approximate coach repetition, side stripe placement and cab-to-window transition.
- **Limitations:** No exact dimensions, close bogie detail, rear view, or readable vehicle identity.
- **Best use:** Overall side/three-quarter appearance and repeated coach proportions.

## `Azuma_train_2.webp`

- **View:** Low, close front three-quarter view at a station; front face dominates and the body recedes to the left.
- **Exterior geometry:** Blunt rounded wedge nose with a broad yellow lower/front face, curving into silver/white body sides. Dark, swept windscreen occupies the upper nose; dark side glazing and a strong red diagonal/curved stripe frame the cab. The image is the best supplied reference for the leading-end silhouette and windscreen-to-nose relationship.
- **Doors/windows:** Passenger windows form a regularly spaced dark band on the body. The close foreground nose obscures door spacing and most coach boundaries.
- **Roof equipment:** Station canopy and shadows conceal most of the train roof. No pantograph or roof device can be identified confidently.
- **Underframe/bogies:** Mostly hidden by the platform and viewpoint.
- **Appearance:** Silver/white and red body graphics, yellow nose, glossy windscreen and visible reflections from station structures. LNER branding is visible on the train side.
- **Construction cues:** Cab-face curvature, windscreen outline, yellow crash-nose area and colour-block boundaries.
- **Limitations:** Perspective-distorted; no reliable scale, rear geometry, roof equipment or underframe.
- **Best use:** Front view / nose shape.

## `Azuma_train_3.webp`

- **View:** Interior view looking along a passenger saloon.
- **Interior geometry:** Repeated rows of high-backed seats in a four-across arrangement are visible. A central aisle runs between seat blocks; side windows repeat along the left wall. Overhead lighting and ceiling panels run longitudinally.
- **Appearance:** Grey upholstery, red headrest accents/cover panels, dark trim, pale ceiling and warm-toned aisle/floor. Some seats carry red printed headrest covers. Window reflections show station/platform scenery.
- **Construction cues:** Seat pitch and row repetition only as visual estimates; aisle location, overhead lighting continuity and general interior colour palette.
- **Limitations:** No legible coach number, no dependable seat count, no first-class/standard-class confirmation, no measurements, and no cab/interior systems detail.
- **Best use:** Passenger-saloon visual reference; not an exterior, rear, roof or bogie reference.

## `Azuma_train_4.webp`

- **View:** Side-on view of a leading cab and part of the adjacent coach in a depot or covered station.
- **Exterior geometry:** Long, comparatively straight body side; sloped, tapered leading cab at the left; dark windscreen and side glazing; passenger windows and a passenger door on the adjacent body. This is the best supplied image for a near-side profile and livery arrangement, though only a short train section is shown.
- **Roof equipment:** The roofline and indoor infrastructure are visible, but the image does not show enough clear detail to identify a pantograph or distinguish roof equipment reliably.
- **Underframe/bogies:** Shadowed lower body; approximate bogie/wheel locations are visible but details are small and partly obscured. Not a reliable bogie model reference.
- **Appearance:** Dark grey/silver body with red/dark graphics, yellow cab front and prominent LNER lettering. Reflections and depot lighting make the body colours appear darker than in daylight. A visible “Alamy” watermark indicates a third-party image source; no licence/attribution metadata is included with the image file.
- **Construction cues:** Side-window rhythm, door position, leading-cab side profile, cab/coach transition and placement of LNER graphics.
- **Limitations:** Low resolution, short visible segment, no underframe access, no clear roof equipment, no rear cab and no exact dimensions.
- **Best use:** Side profile/livery; among the supplied images it gives the straightest side angle.

## Best image by modelling task

| Task | Best supplied reference | Confidence | Why / caveat |
|---|---|---:|---|
| Side view | `Azuma_train_4.webp` | Medium | Most side-on view and readable LNER graphic, but only a short section and low resolution. `Azuma_train_1.webp` is better for repeated coach length impression. |
| Front view | `Azuma_train_2.webp` | Medium-high | Closest and clearest view of the nose/windscreen, but strongly perspective-distorted. |
| Rear view | None | None | No image shows the rear cab/head end. |
| Roof equipment | None | None | Roofs are distant, obscured or ambiguous; pantograph detail is not confirmed in these images. |
| Bogie modelling | None | Low | Bogies are too small/obscured; use the inner-frame bogie image in `Develop_of_class_800_801.pdf`, PDF p. 3, only as a general reference. |
| Passenger interior | `Azuma_train_3.webp` | Medium | Clear saloon repetition and palette; no reliable dimensions or facility arrangement. |

