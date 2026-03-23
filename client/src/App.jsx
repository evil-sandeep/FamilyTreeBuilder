import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import FamilyTree from './components/FamilyTree';
import ShareView from './components/ShareView';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <div className="App w-full h-screen bg-slate-50">
        <Routes>
          <Route path="/" element={<FamilyTree />} />
          <Route path="/share/:id" element={<ShareView />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
