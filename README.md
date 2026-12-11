# Cuckoo Search vs Social Spider Optimization — Stepwise Convergence Version

This is an updated version of the previous localhost simulation. It preserves the original:
- Cuckoo Search bird, host-nest and egg animation
- Social Spider communal-web and spider movement animation
- Previous / Next / Play controls
- Sphere, Rastrigin and Rosenbrock selector
- Comparative Analysis dashboard with experiment controls, metrics, charts and CSV export
- Algorithm explanation section

## What's updated
A new **Convergence Graph — Updates with Each Algorithm Step** panel appears directly below the two algorithm simulations. When you press Previous, Next, or Play in either algorithm card, that algorithm's line is redrawn to the corresponding stage. The other algorithm's line stays at its own current stage. This keeps the explanation steps and graph together.

## Run locally on Windows
1. Extract the ZIP file.
2. Open the extracted `Cuckoo_Spider_Localhost_Stepwise_Graph` folder in VS Code.
3. Open Terminal > New Terminal.
4. Run:

   `python -m http.server 8000`

5. Open this address in your browser:

   `http://localhost:8000`

6. Press Ctrl+C in the terminal to stop the server.

No Python packages are required; Python is only used to serve the static website.

## Important note about the step graph
The stepwise graph uses the illustrative fitness values already shown by the teaching simulation. It is designed to demonstrate how the graph changes alongside the algorithm steps. It is **not** a replay of the 20-run experimental convergence curves or the recorded benchmark results. Use the Comparative Analysis dashboard for actual benchmark experiments.
