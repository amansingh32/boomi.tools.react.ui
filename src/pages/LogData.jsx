import React, { useEffect, useState } from "react";
import axios from "axios";
import Button from 'react-bootstrap/Button';
import { Table } from "react-bootstrap";
import { FaPlus, FaMinus } from 'react-icons/fa';
import { toast, ToastContainer } from "react-toastify";
import { apiHandler } from "../utils";
import { API_URL, FETCH_COLUMNS_API } from "../utils/constants";

const LogData = () => {
  const [db, setDb] = useState("");
  const [table, setTable] = useState("");
  const [tablesArray, setTablesArray] = useState([]);
  const [query, setQuery] = useState("");
  const [data, setData] = useState({});

  const [availabeColumns, setAvailableCOlumns] = useState([]);
  const [columnValuesArray, setColumnValuesArray] = useState([
    {
      id: 1,
      colValue: "",
      colConditionValue: '',
    }
  ])
  const [columns, setColumns] = useState([]);
  const queryColumns = availabeColumns.join(',');
  const [column, setColumn] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAddInput = () => {

    if (columnValuesArray.length < availabeColumns.length) {
      const newId = columnValuesArray.length > 0 ? Math.max(...columnValuesArray.map(v => v.id)) + 1 : 1;
      setColumnValuesArray([...columnValuesArray, { id: newId, colValue: '', colConditionValue: '' }]);
    }
    else {
      toast.error("You have used all the columns for the table", {
        autoClose: 2000,
      })
    }
  };

  const handleRemoveInput = (id) => {
    setColumnValuesArray(columnValuesArray.filter(value => value.id !== id));
  };


  const dbOptions = ["ASIA_Log", "JN.Mapex.QA", "China.MAPEX.QA", "China_Log", "EU_Log"];


  const handleExecute = async () => {
    if (!db || !query.trim()) {
      alert("Please select a database and enter a query.");
      return;
    }

    const response = await apiHandler(API_URL, {
      db,
      sqlQuery: query,
    }, setLoading);

    const result = response.data;
    setData(result);


    if (result.length > 0) {
      setColumns(Object.keys(result[0]));
    }
    else {
      setColumns([]);
    }
  };

  const handleExecuteStatement = async (runquery) => {
    const result = await apiHandler(API_URL,
      {
        db,
        sqlQuery: runquery,
      },
      setLoading
    );
    if (result.data) {
      let arr = result.data.map((val) => val.Name);
      setTablesArray(arr);
      setTable(arr[0]);
    }


  };

  const fetchTableColumns = async () => {
    console.log("inside fetch column", table, db);

    const response = await apiHandler(FETCH_COLUMNS_API, {
      tableName: table,
      db,
    }, setLoading);

    const result = response.data;
    setColumn(result[0]);
    setAvailableCOlumns(result);

  }

  useEffect(() => {
    if (db) {
      handleExecuteStatement('sp_help');
    }
  }, [db]);

  useEffect(() => {
    console.log("table", table);
    if (table) {
      fetchTableColumns();
      setColumnValuesArray([{
        id: 1,
        colValue: "",
        colConditionValue: '',
      }]);
    }
  }, [table]);



  const handleInputChange = (id, nameValue, e) => {
    const updatedValues = columnValuesArray.map(value =>
      value.id === id ? { ...value, [nameValue]: e.target.value } : value
    );
    console.log('updatedValues', updatedValues);
    setColumnValuesArray(updatedValues);
  };


  const selectedColumns = columnValuesArray.map(item => item.colValue);

  const handleWhereQuery = () => {
    const updatedArray = columnValuesArray.map((item) => {

      if (item.colConditionValue === '' && item.colValue !== '') {
        return { ...item, colConditionValue: item.colValue };
      }
      return item;
    });

    setColumnValuesArray(updatedArray);

    const equalConditions = [];
    const likeConditions = [];

    updatedArray.forEach(item => {

      if (item.colValue != '') {
        if (item.colConditionValue === item.colValue) {
          equalConditions.push(`${item.colValue} = ${item.colConditionValue}`);
        } else {
          likeConditions.push(`${item.colValue} LIKE '%${item.colConditionValue}%'`);
        }
      }
    });

    const andClause = equalConditions.join(' AND ');
    const orLikeClause = likeConditions.join(' OR ');

    let whereClause = '';

    if (andClause && orLikeClause) {
      whereClause = `(${andClause}) OR (${orLikeClause})`;
    } else if (andClause) {
      whereClause = andClause;
    } else if (orLikeClause) {
      whereClause = orLikeClause;
    }

    const fullQuery = `SELECT ${queryColumns} FROM ${table} \n WHERE ${whereClause};`;

    setQuery(fullQuery);
  };


  return (

    <div style={{ padding: "5px", height: "90vh",overflowY:"hidden" }}>

      <div className="container-fluid p-2 pt-0">
        <div className="card shadow-sm m-1 mt-0">
          <div className="card-body pt-0" style={{
            paddingBottom: "8px"
          }}>
            <div className="row g-3  pt-2">
              <div className="col-md-auto d-flex flex-row align-items-center gap-2">

                <div style={{ fontSize: "12px", fontWeight: "bold" }}>
                  Database
                </div>
                <select
                  className="form-select form-select-sm w-auto "
                  style={{
                    fontSize: "12px"
                  }}
                  value={db}
                  onChange={(e) => setDb(e.target.value)}
                >
                  <option value="">-- Select Database --</option>
                  {dbOptions.map((dbName) => (
                    <option key={dbName} value={dbName}>
                      {dbName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-2 d-flex flex-row align-items-center gap-2">

                <div style={{ fontSize: "12px", fontWeight: "bold" }}>
                  Table:
                </div>
                <select
                  className="form-select form-select-sm w-auto"
                  value={table}
                  style={{
                    fontSize: "12px"
                  }}
                  onChange={(e) => setTable(e.target.value)}
                >
                  <option value="">-- Select Table --</option>
                  {tablesArray.map((tableName) => (
                    <option key={tableName} value={tableName}>
                      {tableName}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="pt-0">

              <div style={{ fontSize: "12px", fontWeight: "bold" }}>
                Column Conditions Where
              </div>
              <div className="row g-1">
                {columnValuesArray.map((col, index) => (
                  <div key={col.id || index} className="col-lg-4 col-md-6">
                    <div className="card border-light bg-light">
                      <div className="row g-2 align-items-end">
                        <div className="col-auto" style={{ minWidth: '150px' }}>

                          <select
                            className="form-select form-select-sm"
                            value={col.colValue}
                            style={{
                              fontSize: "12px"
                            }}
                            onChange={(e) => handleInputChange(col.id, 'colValue', e)}
                          >
                            <option value="">-- Select Column --</option>
                            {availabeColumns.map((colName) => (
                              <option
                                disabled={selectedColumns.includes(colName)}
                                key={colName}
                                value={colName}
                                style={{
                                  fontSize: "12px"
                                }}
                              >
                                {colName}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="col">

                          <div className="input-group input-group-sm">
                            <input
                              id={`input-${col.id}`}
                              type="text"
                              className="form-control"
                              value={col.colConditionValue}
                              onChange={(e) => handleInputChange(col.id, 'colConditionValue', e)}
                              placeholder="Enter condition value"
                              required
                            />
                            <div className="btn-group">
                              {columnValuesArray.length > 1 && (
                                <button
                                  type="button"
                                  className="btn btn-outline-danger btn-sm"
                                  onClick={() => handleRemoveInput(col.id)}
                                  title="Remove condition"
                                >
                                  <FaMinus />
                                </button>
                              )}
                              {index === columnValuesArray.length - 1 && (
                                <button
                                  type="button"
                                  className="btn btn-outline-success btn-sm"
                                  onClick={handleAddInput}
                                  title="Add condition"
                                >
                                  <FaPlus />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>

        <div style={{ marginTop: "10px" }} >
          <div className="d-flex align-items-center flex-wrap gap-1">

            <div className="d-flex gap-1 flex-wrap">
              <button
                type="button"
                style={{
                  fontSize: "11px",
                }}
                className="btn btn-success btn-sm btn-fixed-size"
                onClick={handleWhereQuery}
              >
                Prepare
              </button>

              <button
                type="button"
                className="btn btn-outline-success btn-sm btn-fixed-size"
                style={{
                  fontSize: "11px",
                }}
                onClick={() => {
                  setQuery(`SELECT ${queryColumns} FROM ${table}`)
                }}
              >

                Select
              </button>

              <button
                type="button"
                className="btn btn-primary btn-sm btn-fixed-size"
                style={{
                  fontSize: "11px",
                }}
                onClick={handleExecute}
                disabled={loading}
              >
                {loading ? "Executing..." : "Execute"}
              </button>
            </div>

            <div style={{ fontSize: "12px", fontWeight: "bold" }}>
              Total Count: {data?.length > 0 ? data.length : 0}
            </div>


          </div>
        </div>

        <textarea
          value={query}
          className="form-control mt-1"
          style={{
            fontSize: "14px",
            whiteSpace: "pre",
            overflowX: "auto",
          }}
          onChange={(e) => setQuery(e.target.value)}
          rows={3}
          cols={160}
          wrap="off"
        />
      </div>

<div
        style={{
          width: "98%",
          overflowX: "auto",
          overflowY: "auto",
          maxHeight: "70vh",
          marginInline: "auto",
          p: 3,
        }}
      >
        {data.length > 0 && (
          <table className="table table-sm table-hover table-responsive-sm small">
            <thead
              className="table-light"
              style={{
                position: "sticky",
                top: 0,
                zIndex: 5,
                background: "white", // ✅ required, otherwise rows bleed over header
              }}
            >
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
      </div>

      <ToastContainer position="top-right" />
    </div>

  );
};

export default LogData;



