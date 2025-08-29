import React from "react";
import {Routes, Route, Link } from "react-router-dom";
import ReusableUIDiffTool from './ui-diff-tool'
import Home from './pages/Home';
import About from './pages/About';
import Dashboard from './pages/Dashboard';
function App() {
  return (
      // <BrowserRouter>
      
      <>
        <nav style={{ padding: "10px", background: "#eee" }}>
          <Link to="/">Home</Link> | <Link to="/about">About</Link> |{" "}
          <Link to="/dashboard">Compare</Link> | <Link to="/compare">Compare</Link>
        </nav>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/compare" element={<ReusableUIDiffTool/>}/>
        </Routes>
      {/* </BrowserRouter> */}
      </>
  );
}

export default App;
