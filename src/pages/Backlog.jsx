import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Container, Row, Col, Card, Button, Spinner } from "react-bootstrap";
import { toast, ToastContainer } from "react-toastify";
import { BiRefresh } from "react-icons/bi";
import "react-toastify/dist/ReactToastify.css";

import BacklogService from "../services/backlogService";
import AutoRefresh from "../components/AutoRefresh";
import DataTable from "../components/DataTable";

const Backlog = () => {
  const DATABASE_IDENTIFIERS = useMemo(
    () => [
      "HU.MAPEX.9001.PRD",
      "HU.MAPEX.9003.PRD",
      "HU.MAPPS.PRD",
      "UK.MAPEX.PRD",
      "SP.MAPEX.PRD",
    ],
    []
  );

   const DB_TO_BACKLOG_PROC_MAPPING = useMemo(
        () => ({
       "UK.MAPEX.PRD": "USP_INB_BACKLOG_Count",
       "HU.MAPEX.9001.PRD": "USP_INB_BACKLOG_Count",
      "HU.MAPEX.9003.PRD": "USP_INB_BACKLOG_Count",
      "HU.MAPPS.PRD": "USP_INB_BACKLOG_Count",
      "SP.MAPEX.PRD": "USP_INB_BACKLOG_Count",
        }),
        []
      );

  const backlogService = useMemo(() => new BacklogService(), []);

  const [backlogData, setBacklogData] = useState({});
  const [loadingStates, setLoadingStates] = useState({});
  const [errors, setErrors] = useState({});
  const [lastUpdated, setLastUpdated] = useState({});
  const [isGlobalLoading, setIsGlobalLoading] = useState(false);

  const tableColumns = useMemo(
    () => [
      { header: "S.No", accessor: "serialNumber" },
      {
        header: "Procedure Name",
        accessor: "procedureName",
        cellClassName: () => "text-break",
      },
      {
        header: "Backlog",
        accessor: "rowCount",
        cellClassName: (item) =>
          item.rowCount === 0 ? "text-danger" : "text-success",
      },
    ],
    []
  );

  const fetchBacklogData = useCallback(
    async (dbIdentifier, showToast = false) => {
      setLoadingStates((prev) => ({ ...prev, [dbIdentifier]: true }));
      setErrors((prev) => ({ ...prev, [dbIdentifier]: null }));

      try {
         const backlogProcName = DB_TO_BACKLOG_PROC_MAPPING[dbIdentifier];
        const result = await backlogService.fetchBacklogData(dbIdentifier ,  backlogProcName ,true);
        if (result.success) {
          setBacklogData((prev) => ({ ...prev, [dbIdentifier]: result.data }));
          setLastUpdated((prev) => ({ ...prev, [dbIdentifier]: new Date() }));
          if (showToast) {
            toast.success(`Data refreshed for ${dbIdentifier}`, {
              autoClose: 2000,
            });
          }
        } else {
          throw new Error("Fetch failed");
        }
      } catch (error) {
        const errorMessage = error.message || "Failed to fetch data";
        setErrors((prev) => ({ ...prev, [dbIdentifier]: errorMessage }));
        if (showToast) {
          toast.error(`Failed to refresh ${dbIdentifier}: ${errorMessage}`, {
            autoClose: 3000,
          });
        }
      } finally {
        setLoadingStates((prev) => ({ ...prev, [dbIdentifier]: false }));
      }
    },
    [backlogService,DB_TO_BACKLOG_PROC_MAPPING,]
  );

  const fetchAllData = useCallback(
    async (showToast = true) => {
      setIsGlobalLoading(true);
      try {

         const procNames = DATABASE_IDENTIFIERS.map(
        (dbId) => DB_TO_BACKLOG_PROC_MAPPING[dbId]
      );

        const results = await backlogService.fetchMultipleBacklogData(
          DATABASE_IDENTIFIERS,procNames
        );
       
        const newBacklogData = {};
        const newErrors = {};
        const newLastUpdated = {};

        Object.entries(results).forEach(([dbId, result]) => {
          if (result.success) {
            newBacklogData[dbId] = result.data;
            newLastUpdated[dbId] = new Date();
          } else {
            newErrors[dbId] = result.error;
          }
        });

        setBacklogData((prev) => ({ ...prev, ...newBacklogData }));
        setErrors((prev) => ({ ...prev, ...newErrors }));
        setLastUpdated((prev) => ({ ...prev, ...newLastUpdated }));

        if (showToast) {
          const successCount = Object.values(results).filter(
            (r) => r.success
          ).length;
          const totalCount = Object.keys(results).length;

          if (successCount === totalCount) {
            toast.success("All data refreshed successfully", {
              autoClose: 2000,
            });
          } else if (successCount > 0) {
            toast.warning(`${successCount}/${totalCount} databases refreshed`, {
              autoClose: 3000,
            });
          } else {
            toast.error("Failed to refresh data", { autoClose: 3000 });
          }
        }
      } catch (error) {
        if (showToast) {
          toast.error(`Failed to refresh data: ${error.message}`, {
            autoClose: 3000,
          });
        }
      } finally {
        setIsGlobalLoading(false);
      }
    },
    [DATABASE_IDENTIFIERS, backlogService, DB_TO_BACKLOG_PROC_MAPPING]
  );

  useEffect(() => {
    fetchAllData(false);
  }, [fetchAllData]);

  const formatTimestamp = (timestamp) =>
    timestamp ? timestamp.toLocaleTimeString() : "Never";

  return (
    <Container
      fluid
      className="py-4 pt-1 pb-1"
      style={{ fontSize: "12px", backgroundColor: "#f8f9fa" }}
    >
      <div className="mb-3">
        <AutoRefresh
          onRefresh={fetchBacklogData}
          onRefreshAll={fetchAllData}
          isLoading={isGlobalLoading}
        />
      </div>

      <Row xs={1} md={2} lg={3} className="g-3" style={{ fontSize: "10px" }}>
        {DATABASE_IDENTIFIERS.map((dbIdentifier) => (
          <Col key={dbIdentifier} className="p-1 mt-0">
            <Card className="h-100 shadow-sm">
              <Card.Header className="d-flex justify-content-between align-items-center py-2 bg-light">
                <div style={{ fontSize: "12px", fontWeight: "bold" }}>
                  Database: {dbIdentifier}
                </div>
                <div className="d-flex align-items-center gap-2">
                  <small className="text-muted" style={{ fontWeight: "bold" }}>
                    Last updated: {formatTimestamp(lastUpdated[dbIdentifier])}
                  </small>
                  <Button
                    variant="outline-secondary"
                    size="sm"
                    onClick={() => fetchBacklogData(dbIdentifier, false)}
                    disabled={loadingStates[dbIdentifier]}
                    title="Refresh"
                    style={{ fontSize: "13px", padding: "2px 8px" }}
                  >
                    {loadingStates[dbIdentifier] ? (
                      <Spinner animation="border" size="sm" />
                    ) : (
                      <BiRefresh />
                    )}
                  </Button>
                </div>
              </Card.Header>
              <Card.Body className="p-0">
                <DataTable
                  data={backlogData[dbIdentifier]}
                  error={errors[dbIdentifier]}
                  identifier={dbIdentifier}
                  columns={tableColumns}
                  maxRows={10}
                  showRowLimit={true}
                />
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>

      <ToastContainer position="top-right" />
    </Container>
  );
};

export default Backlog;
