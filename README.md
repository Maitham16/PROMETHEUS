# PROMETHEUS

Can three small learning agents predict motion from observations alone? Set their experiment budget, release an unfamiliar object, then change the rules of the chamber.

## Run locally

Download [the complete project](https://github.com/Maitham16/PROMETHEUS/archive/refs/heads/main.zip), extract it and open index.html in a WebGL 2 browser. No packages, servers, remote models or network connections are needed. The [starter](https://github.com/Maitham16/PROMETHEUS/archive/refs/tags/starter.zip) includes the shell, styles and local drawing library for the coding film.

With Node.js, run these checks in the complete project.

```sh
node --test tests.cjs
node check.js 2
node check.js 3
node check.js 4
```

## Experiment

Start in Still with two probes. Release object 1, then add a third probe and a fourth. Test all 25 evaluates every held-out starting pair. See the learned rules and probe log to check which experiments the agents chose.

For a harder run, choose East and train with 12 probes. Switch only the test room to West. The forecast stays fixed. Then train and test in Vortex. Compare one axis each with shared readings. Drag to turn the camera, scroll to zoom, or use the camera presets.

## What the agents know

Each probe begins with two positions and supplies one additional measurement. Three linear predictors choose which unused starting pair to measure by maximizing their combined input uncertainty. Recursive least squares adjusts weights after the observation. Each predictor sees either two readings of its own coordinate or both full positions. A constant input supplies a bias. They receive no chamber settings or motion coefficients. Forecasting is recursive, without feedback from the held-out path.

This experiment restricts the model class and supplies the observation structure. It tests recovery of discrete rules from clean data. It cannot establish real physical laws. Each unknown object has a new initial pair. Appearance is cosmetic. Every object in a given room obeys the same rule. A wrong forecast can diverge. Drawing omits predicted points beyond ±8 on any axis while numeric scoring uses the full values. Both training and evaluation happen within one JavaScript program. The separation is by function arguments, with no external service.

## Source

- lab.js holds the chambers, experiment selection and learning agents.
- chamber.js renders the observation grid, forecast and object.
- studio.js handles the controls, comparisons and CSV export.
- tests.cjs verifies the observations, input separation and held-out path errors.

MIT. See assets for the Three.js license.
