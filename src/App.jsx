import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import PersonList from "./pages/PersonList";
import Navigation from "./components/Navigation";
import Home from "./pages/Home";
import Backlog from "./pages/Backlog";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import ProcessLogDashboard from "./pages/ProcessLogDashboard";
import BacklogApac from "./pages/BacklogApac";
import BacklogUSA from "./pages/BacklogUSA";
import LogData from "./pages/LogData";
// import "./index.css";

function App() {
  return (
    <Router>
      <div className="App">
        <Navigation />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/person-list" element={<PersonList />} />
          <Route path="/backlog-eu" element={<Backlog />} />
          <Route path="/backlog-apac" element={<BacklogApac />} />
          <Route path="/process-log" element={<ProcessLogDashboard />} />
          <Route path="/backlog-USA" element ={<BacklogUSA/>}/>
          <Route path="/Log-data" element ={<LogData/>}/>
        </Routes>
      </div>
    </Router>
  );
}

export default App;
