import React, {useState } from  "react";
import axios from "axios";


const LogData = () =>  {
    const [db , setDb] = useState("");
    const [query , setQuery] = useState("");
    const [data ,setData] = useState({});
    const [columns, setColumns] = useState([]);
    const [loading, setLoading] = useState(false);
    const serverIp = "localhost";


    const dbOptions  = ["ASIA_Log"];

    const handleExecute = async () => {
        if (!db || !query.trim()){
              alert("Please select a database and enter a query.");
           return;
        }
         setLoading(true);
    try {
      const response = await axios.post(`http://${serverIp}:8181/api/logtable/getDataBySqlQuery`,{
        db,
        sqlQuery: query
      });

      const result = response.data;
      setData(result);

      if(result.length > 0){
        setColumns(Object.keys(result[0]));
      }
      else 
      {
        setColumns([]);
      }
    }
    catch (error) {
        alert("Error executing  query" +error.message);
         }
    setLoading(false);
  };

  return (
    
<div style={{ padding: "20px" }}>
      <h2>Log Data Query Executor</h2>

      <div>
        <label>Select Database:</label>
        <select value={db} onChange={(e) => setDb(e.target.value)}>
          <option value="">-- Select DB --</option>
          {dbOptions.map((dbName) => (
            <option key={dbName} value={dbName}>
              {dbName}
            </option>
          ))}
        </select>
      </div>

      <div style={{ marginTop: "10px" }}>
        <label>Enter SQL Query:</label>
        <br />
        <textarea
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          rows={3}
          cols={160}
        />
      </div>

      <button onClick={handleExecute} style={{ marginTop: "10px" }} disabled={loading}>
        {loading ? "Executing..." : "Execute Query"}
      </button>

      <div style={{ marginTop: "20px" }}>
        {data.length > 0 && (
          <table border="1" cellPadding="5" cellSpacing="0">
            <thead>
              <tr>
                {columns.map((col) => (
                  <th key={col}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row, i) => (
                <tr key={i}>
                  {columns.map((col) => (
                    <td key={col}>{row[col]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data.length === 0 && !loading && <p>No data returned.</p>}
      </div>
    </div>
  );
};

export default LogData;
       


