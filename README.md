# 石影重构：交互式数字文物粒子显影系统

**Relic Reborn: An Interactive Particle-Based Digital Heritage Viewer**

An immersive digital heritage viewer built with Vite, React, Three.js, and React Three Fiber. The project presents real 3D relic models as particle-based reconstructions, with X-Ray mesh visualization, model switching, camera controls, and restore-style material viewing.

## Features

- Real 3D cultural relic model viewing
- Particle-based relic reconstruction from GLB model surfaces
- X-Ray wireframe / mesh scan visualization
- Restore Brush / original material viewing mode
- Smooth model switching with particle scatter and regroup transitions
- Orbit camera interaction, zoom, pan, rotation, and directional movement controls
- Lightweight explanation panel powered by `introduction.md`

## Tech Stack

- Vite
- React
- Three.js
- @react-three/fiber
- @react-three/drei

## Local Development

```bash
npm install
npm run dev
```

The default local URL is:

```text
http://localhost:5173/
```

You can also run the project on Windows by double-clicking:

```text
启动项目.bat
```

## Project Structure

```text
public/
  models/
    buddha.glb
    giant_budda.glb
    buddha2.glb
    gandhara_buddha.glb
src/
  components/
  App.jsx
  index.css
screenshots/
```

## Screenshots

Screenshots can be placed in:

```text
screenshots/
```

## Model Assets And License Notice

模型资源仅用于学习与展示，具体授权以原始来源为准。

Model assets are used only for learning and demonstration purposes. Their exact usage rights and licensing terms should follow the original sources.

## License

This project is released under the MIT License. See [LICENSE](./LICENSE) for details.
