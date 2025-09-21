import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import PersonList from "./pages/PersonList";
import Navigation from "./components/Navigation";
import Home from "./pages/Home";
import Backlog from "./pages/Backlog";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import ProcessLogDashboard from "./pages/ProcessLogDashboard";
import BacklogAus from "./pages/BacklogAus";
import BacklogUSA from "./pages/BacklogUSA";
import LogData from "./pages/LogData";
import BacklogThailand from "./pages/BacklogThailand";
import BacklogChina  from "./pages/BacklogChina";
import BacklogChinaYan  from "./pages/BacklogChinaYan";
import ChinaprocessLog from "./pages/ChinaprocessLog";
import BacklogJapan from  "./pages/BacklogJapan";
import FileUploader from "./pages/UploadFile";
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
          <Route path="/backlog-aus" element={<BacklogAus />} />
          <Route path="/process-log" element={<ProcessLogDashboard />} />
          <Route path="/backlog-USA" element={<BacklogUSA />} />
          <Route path="/Log-data" element={<LogData />} />
          <Route path="/backlog-thailand" element={<BacklogThailand />} />
          <Route path="/backlog-china" element={<BacklogChina />} />
          <Route path="/backlog-chinayan" element={<BacklogChinaYan />} />
          <Route path="/backlog-japan" element={<BacklogJapan />} /> 
          <Route path="/China-processlog" element={<ChinaprocessLog />} />
          <Route path="/docs" element={<FileUploader />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
