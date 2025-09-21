import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  Form,
  Button,
  Spinner,
} from "react-bootstrap";
import { BiRefresh } from "react-icons/bi";
import { toast, ToastContainer } from "react-toastify";
import AutoRefresh from "../components/AutoRefresh";
import DataTable from "../components/DataTable";
import ProcessLogService from "../services/processLogService";

const ProcessLogDashboard = () => {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [lastUpdatedMap, setLastUpdatedMap] = useState({});
  const [loadingStates, setLoadingStates] = useState({});

  const apps = useMemo(() => ["MES", "APS"], []);
  const sites = useMemo(() => ["2011", "3001", "MI23"], []);

  const siteCountryMap = {
    "2011": "Australia",
    "3001": "Thailand",
    "MI23": "Japan"
  };

  const procNameMap = useMemo(() => ({
    "2011||MES": "USP_ProcessLog_Get",
    "2011||APS": "USP_ProcessLog_Get",
    "3001||MES": "USP_ProcessLog_Get",
    "MI23||MES": "USP_ProcessLog_Get"
  }), []);

  const databaseIdentifier = "ASIA_Log";


  const processLogService = useMemo(() => new ProcessLogService(), []);

  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    setStartDate(today);
    setEndDate(today);
  }, []);

  const formatDateTime = (dateString, isEndDate = false) => {
    const date = new Date(dateString);
    if (isEndDate) date.setHours(23, 59, 59, 999);
    else date.setHours(0, 0, 0, 0);

    const pad = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
      date.getDate()
    )}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(
      date.getSeconds()
    )}`;
  };

  const buildRequests = useCallback(() => {
    const requests = [];
    for (const site of sites) {
      for (const app of apps) {
        const identifier = `${site}||${app}`;
        requests.push({
          site,
          app,
          startDate: formatDateTime(startDate),
          endDate: formatDateTime(endDate, true),
          databaseIdentifier,
          procName: procNameMap[identifier] || `PROC_${site}_${app}_LOG`
        });
      }
    }
    return requests;
  }, [sites, apps, startDate, endDate, databaseIdentifier, procNameMap]);

  const fetchAllData = useCallback(
    async (showToast = true) => {
      setLoading(true);
      try {
        const responses = await processLogService.fetchMultipleProcessLogs(
          buildRequests()
        );

        setData(responses);

        const updatedTimestamps = {};
        Object.keys(responses).forEach((id) => {
          updatedTimestamps[id] = new Date().toLocaleTimeString();
        });
        setLastUpdatedMap(updatedTimestamps);

        const allFailed = Object.values(responses).every((res) => !res.success);
        if (allFailed && showToast) {
          toast.error("Failed to fetch data from all sources");
        }
      } catch (error) {
        if (showToast)
          toast.error(`Failed to fetch process log data: ${error.message}`);
      } finally {
        setLoading(false);
      }
    },
    [buildRequests, processLogService]
  );

  useEffect(() => {
    if (startDate && endDate) fetchAllData();
  }, [startDate, endDate, fetchAllData]);

  const handleRefreshAll = (showToast = true) => {
    fetchAllData(showToast);
  };

  const handleRefresh = async (identifier, showToast = true) => {
    if (!identifier) return;

    const [site, app] = identifier.split("||");
    if (!site || !app) return;

    setLoadingStates((prev) => ({ ...prev, [identifier]: true }));

    try {
      const payload = {
        site,
        app,
        startDate: formatDateTime(startDate),
        endDate: formatDateTime(endDate, true),
        databaseIdentifier,
        procName: procNameMap[identifier] || `PROC_${site}_${app}_LOG`
      };

      const response = await processLogService.fetchProcessLog(payload);

      setData((prevData) => ({
        ...prevData,
        [identifier]: response,
      }));

      setLastUpdatedMap((prev) => ({
        ...prev,
        [identifier]: new Date().toLocaleTimeString(),
      }));

      if (!response.success && showToast) {
        toast.error(`Failed to refresh ${site} - ${app}`);
      }
    } catch (error) {
      if (showToast) {
        toast.error(`Error refreshing ${site} - ${app}: ${error.message}`);
      }
    } finally {
      setLoadingStates((prev) => ({ ...prev, [identifier]: false }));
    }
  };

  const formatTime = (timeString) => {
    if (!timeString) return "In Progress";
    const date = new Date(timeString);
    return date
      .toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      })
      .replace(",", "");
  };

  const calculateTimeDiff = (startDate, endDate) => {
    const date1 = new Date(startDate);
    const date2 = new Date(!endDate ? Date.now() : endDate);



    let diffMs = Math.abs(date2.getTime() - date1.getTime());

    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    diffMs %= (1000 * 60 * 60);

    const minutes = Math.floor(diffMs / (1000 * 60));
    diffMs %= (1000 * 60);

    const seconds = Math.floor(diffMs / 1000);
    diffMs %= 1000;


    const format = (num, digits = 2) => String(num).padStart(digits, "0");

    return `${format(hours)}:${format(minutes)}:${format(seconds)}`;
  };

  const columns = [
    {
      header: "S.No",
      accessor: "serialNumber",
      render: (_, rowIndex) => rowIndex + 1,
    },
    {
      header: "Process Name",
      accessor: "name",
      cellClassName: () => "text-truncate w-auto",
    },
    {
      header: "Count",
      accessor: "record",
      render: (item) => (
        <span
          className={`badge ${item.record > 0 ? "text-success" : "text-danger"
            }`}
        >
          {item.record || 0}
        </span>
      ),
    },
    {
      header: "Start Time",
      accessor: "startTime",
      render: (item) => formatTime(item.startTime),
    },
    {
      header: "End Time",
      accessor: "endTime",
      render: (item) => formatTime(item.endTime),
    },
    {
      header: "Time Difference",
      accessor: "timeDiff",
      render: (item) => calculateTimeDiff(item.startTime, item.endTime),
    },
  ];

  return (
    <Container
      fluid
      className="p-2"
      style={{
        fontSize: "12px",
        backgroundColor: "#f8f9fa",
        overflowX: "hidden",
      }}
    >
      {/* Header */}
      <Row className="mb-1">
        <Col>
          <div className="d-flex justify-content-start align-items-center text-dark">
            <div className="d-flex align-items-center gap-3 flex-wrap">
              <Form.Group className="d-flex align-items-center gap-2 mb-0">
                <Form.Label className="mb-0" style={{ fontSize: "13px" }}>
                  From:
                </Form.Label>
                <Form.Control
                  type="date"
                  size="sm"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  style={{ fontSize: "13px", maxWidth: "100%" }}
                  className="w-100 w-sm-auto"
                />
              </Form.Group>

              <Form.Group className="d-flex align-items-center gap-2 mb-0">
                <Form.Label className="mb-0" style={{ fontSize: "13px" }}>
                  To:
                </Form.Label>
                <Form.Control
                  type="date"
                  size="sm"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  style={{ fontSize: "13px", maxWidth: "100%" }}
                  className="w-100 w-sm-auto"
                />
              </Form.Group>
            </div>

            <AutoRefresh
              isLoading={loading}
              onRefreshAll={handleRefreshAll}
              onRefresh={handleRefresh}
              className="ps-2"
            />
          </div>
        </Col>
      </Row>

      {/* Data Panels */}
      <Row
        xs={1}
        md={2}
        lg={2}
        className="g-3 mt-1"
        style={{ fontSize: "10px" }}
      >
        {Object.entries(data).map(([identifier, result]) => {
          const [site = "N/A", app = ""] = identifier.split("||");

          return (
            <Col key={identifier} className="p-1 mt-0">
              <Card className="h-100 shadow-sm">
                <Card.Header className="d-flex justify-content-between align-items-center py-2 bg-light">
                  <div style={{ fontSize: "12px", fontWeight: "bold" }}>
                    {siteCountryMap[site] || "Unknown"}: {site}

                    {app && (
                      <span className="ms-1">
                        <span style={{ position: "relative", top: "-2px" }}>|</span> {app}
                      </span>
                    )}
                    {!result.success && (
                      <span
                        className="badge bg-danger ms-2"
                        style={{ fontSize: "9px" }}
                      >
                        Error
                      </span>
                    )}
                  </div>
                  <div className="d-flex align-items-center gap-2">
                    <small
                      className="text-muted"
                      style={{ fontWeight: "bold" }}
                    >
                      Last updated: {lastUpdatedMap[identifier] || "N/A"}
                    </small>

                    <Button
                      variant="outline-secondary"
                      size="sm"
                      onClick={() => handleRefresh(identifier, true)}
                      disabled={loadingStates[identifier]}
                      title="Refresh"
                      style={{ fontSize: "13px", padding: "2px 8px" }}
                    >
                      {loadingStates[identifier] ? (
                        <Spinner animation="border" size="sm" />
                      ) : (
                        <BiRefresh />
                      )}
                    </Button>
                  </div>
                </Card.Header>

                <Card.Body className="p-0">
                  <DataTable
                    data={result.data || []}
                    error={!result.success ? result.error : null}
                    columns={columns}
                    identifier={identifier}
                    maxRows={10}
                    showRowLimit={true}
                  />
                </Card.Body>
              </Card>
            </Col>
          );
        })}
      </Row>

      <ToastContainer position="top-right" />
    </Container>
  );
};

export default ProcessLogDashboard;
