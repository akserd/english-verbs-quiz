import { useState } from 'react';
import { DEFAULT_SETTINGS, Settings, type QuizSettings } from './client/Settings';
import './client/styles.css';

export default function App() {
  const [settings, setSettings] = useState<QuizSettings>(DEFAULT_SETTINGS);
  return (
    <main className="app">
      <h1>Verb Quiz</h1>
      <Settings value={settings} onChange={setSettings} onStart={() => undefined} />
    </main>
  );
}
