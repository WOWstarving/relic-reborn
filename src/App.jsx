import { useMemo, useState } from 'react';
import HeroScene from './components/HeroScene.jsx';
import introductionText from '../introduction.md?raw';

const styleOptions = ['Sand Gold', 'Stone Dust', 'X-Ray Scan'];
const modeOptions = ['Particle Relic', 'X-Ray Mesh', 'Restore Brush'];
const densityOptions = ['Low', 'Medium', 'High'];
const modelOptions = [
  { label: 'Buddha', value: '/models/buddha.glb' },
  { label: 'Giant Buddha', value: '/models/giant_budda.glb' },
  { label: 'Buddha2', value: '/models/buddha2.glb' },
  { label: 'gandhara_buddha', value: '/models/gandhara_buddha.glb' },
];

function getDefaultDensity() {
  const cores = navigator.hardwareConcurrency || 4;
  const mobile = window.matchMedia('(max-width: 760px)').matches;
  return mobile || cores <= 4 ? 'Low' : 'Medium';
}

function OptionRow({ label, value, options, onChange }) {
  return (
    <label className="control-row">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option key={option.value || option} value={option.value || option}>
            {option.label || option}
          </option>
        ))}
      </select>
    </label>
  );
}

function parseIntroSections(markdown) {
  return markdown
    .split(/^##\s+/m)
    .slice(1)
    .map((section) => {
      const [heading = '', ...bodyLines] = section.trim().split('\n');
      const title = heading.replace(/^\d+\.\s*/, '').trim();
      const body = bodyLines.join('\n').trim();
      return {
        title,
        paragraphs: body
          .split(/\n\s*\n/)
          .map((paragraph) => paragraph.replace(/\*\*/g, '').trim())
          .filter(Boolean),
      };
    });
}

export default function App() {
  const defaultDensity = useMemo(() => getDefaultDensity(), []);
  const introductions = useMemo(() => parseIntroSections(introductionText), []);
  const [panelOpen, setPanelOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState(false);
  const [controls, setControls] = useState({
    particleStyle: 'Sand Gold',
    viewMode: 'Particle Relic',
    density: defaultDensity,
    modelUrl: modelOptions[0].value,
    autoSpin: null,
    autoMove: null,
    resetKey: 0,
  });

  const update = (key, value) => {
    setControls((current) => ({ ...current, [key]: value }));
  };

  const reset = () => {
    setControls((current) => ({
      ...current,
      particleStyle: 'Sand Gold',
      viewMode: 'Particle Relic',
      density: defaultDensity,
      resetKey: current.resetKey + 1,
    }));
  };

  const switchModel = (modelUrl) => {
    setControls((current) => ({
      ...current,
      modelUrl,
      viewMode: 'Particle Relic',
    }));
  };

  const nextModel = () => {
    const index = modelOptions.findIndex((model) => model.value === controls.modelUrl);
    const next = modelOptions[(index + 1) % modelOptions.length];
    switchModel(next.value);
  };

  const currentModelIndex = modelOptions.findIndex((model) => model.value === controls.modelUrl);
  const currentIntro = introductions[currentModelIndex] || introductions[0];

  const toggleSpin = (axis, direction) => {
    setControls((current) => {
      const active = current.autoSpin?.axis === axis && current.autoSpin?.direction === direction;
      return {
        ...current,
        autoSpin: active ? null : { axis, direction },
      };
    });
  };

  const spinActive = (axis, direction) =>
    controls.autoSpin?.axis === axis && controls.autoSpin?.direction === direction;

  const toggleMove = (axis, direction) => {
    setControls((current) => {
      const active = current.autoMove?.axis === axis && current.autoMove?.direction === direction;
      return {
        ...current,
        autoMove: active ? null : { axis, direction },
      };
    });
  };

  const moveActive = (axis, direction) =>
    controls.autoMove?.axis === axis && controls.autoMove?.direction === direction;

  return (
    <main className="site-shell">
      <HeroScene controls={controls} modelUrl={controls.modelUrl} />

      <header className="micro-brand">
        <span>Digital Relic</span>
      </header>

      <button
        className="panel-toggle"
        type="button"
        aria-expanded={panelOpen}
        onClick={() => setPanelOpen((open) => !open)}
      >
        Controls
      </button>

      <button
        className="intro-toggle"
        type="button"
        aria-expanded={introOpen}
        onClick={() => setIntroOpen((open) => !open)}
      >
        Intro
      </button>

      <aside className={`control-panel ${panelOpen ? 'is-open' : ''}`} aria-label="Relic controls">
        <OptionRow
          label="Model"
          value={controls.modelUrl}
          options={modelOptions}
          onChange={switchModel}
        />
        <OptionRow
          label="Particle Style"
          value={controls.particleStyle}
          options={styleOptions}
          onChange={(value) => update('particleStyle', value)}
        />
        <OptionRow
          label="View Mode"
          value={controls.viewMode}
          options={modeOptions}
          onChange={(value) => update('viewMode', value)}
        />
        <OptionRow
          label="Density"
          value={controls.density}
          options={densityOptions}
          onChange={(value) => update('density', value)}
        />
        <button className="reset-button" type="button" onClick={reset}>
          Reset View / Brush
        </button>
        <button className="reset-button" type="button" onClick={nextModel}>
          Next Model
        </button>
      </aside>

      <aside className={`intro-panel ${introOpen ? 'is-open' : ''}`} aria-label="Model introduction">
        <div className="intro-kicker">Current Relic</div>
        <h2>{currentIntro?.title}</h2>
        {currentIntro?.paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </aside>

      <div className="axis-controls" aria-label="Auto rotation controls">
        <button
          type="button"
          className={spinActive('x', -1) ? 'is-active' : ''}
          onClick={() => toggleSpin('x', -1)}
          title="Rotate X backward"
        >
          X-
        </button>
        <button
          type="button"
          className={spinActive('x', 1) ? 'is-active' : ''}
          onClick={() => toggleSpin('x', 1)}
          title="Rotate X forward"
        >
          X+
        </button>
        <button
          type="button"
          className={spinActive('y', -1) ? 'is-active' : ''}
          onClick={() => toggleSpin('y', -1)}
          title="Rotate Y backward"
        >
          Y-
        </button>
        <button
          type="button"
          className={spinActive('y', 1) ? 'is-active' : ''}
          onClick={() => toggleSpin('y', 1)}
          title="Rotate Y forward"
        >
          Y+
        </button>
        <button
          type="button"
          className={spinActive('z', -1) ? 'is-active' : ''}
          onClick={() => toggleSpin('z', -1)}
          title="Rotate Z backward"
        >
          Z-
        </button>
        <button
          type="button"
          className={spinActive('z', 1) ? 'is-active' : ''}
          onClick={() => toggleSpin('z', 1)}
          title="Rotate Z forward"
        >
          Z+
        </button>
      </div>

      <div className="move-controls" aria-label="Move controls">
        <button
          type="button"
          className={moveActive('y', 1) ? 'is-active' : ''}
          onClick={() => toggleMove('y', 1)}
          title="Move up"
        >
          Up
        </button>
        <button
          type="button"
          className={moveActive('x', -1) ? 'is-active' : ''}
          onClick={() => toggleMove('x', -1)}
          title="Move left"
        >
          Left
        </button>
        <button
          type="button"
          className={moveActive('y', -1) ? 'is-active' : ''}
          onClick={() => toggleMove('y', -1)}
          title="Move down"
        >
          Down
        </button>
        <button
          type="button"
          className={moveActive('x', 1) ? 'is-active' : ''}
          onClick={() => toggleMove('x', 1)}
          title="Move right"
        >
          Right
        </button>
      </div>

      <footer className="status-bar">
        <span>{controls.viewMode}</span>
        <span>{controls.particleStyle}</span>
        <span>{modelOptions.find((model) => model.value === controls.modelUrl)?.label}</span>
        <span>{controls.density}</span>
      </footer>
    </main>
  );
}
