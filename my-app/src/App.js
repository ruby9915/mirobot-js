import { useState } from 'react';
import './App.css';
import { ApiLogProvider } from './contexts/ApiLogContext';
import OllamaChat from './components/OllamaChat';
import TicTacToe from './components/TicTacToe';
import MirobotControl from './components/MirobotControl';
import ApiMonitor from './components/ApiMonitor';

function App() {
  const [activeTab, setActiveTab] = useState('ollama');

  return (
    <ApiLogProvider>
      <div className="App">
        <div className="container">
          {/* 탭 메뉴 */}
          <div className="tab-menu">
            <button 
              className={`tab-btn ${activeTab === 'ollama' ? 'active' : ''}`}
              onClick={() => setActiveTab('ollama')}
            >
              🤖 Ollama Chat
            </button>
            <button 
              className={`tab-btn ${activeTab === 'game' ? 'active' : ''}`}
              onClick={() => setActiveTab('game')}
            >
              🎮 틱택토 게임
            </button>
            <button 
              className={`tab-btn ${activeTab === 'mirobot' ? 'active' : ''}`}
              onClick={() => setActiveTab('mirobot')}
            >
              🦾 로봇 제어
            </button>
          </div>

          {/* 컴포넌트 렌더링 */}
          {activeTab === 'ollama' && <OllamaChat />}
          {activeTab === 'game' && <TicTacToe />}
          {activeTab === 'mirobot' && <MirobotControl />}

          {/* API 모니터링 터미널 */}
          <ApiMonitor />
        </div>
      </div>
    </ApiLogProvider>
  );
}

export default App;
