import React, { useCallback, useEffect, useState } from "react";
import { Button, Form, Spinner } from "react-bootstrap";
import { BiRefresh } from "react-icons/bi";

const AutoRefresh = ({
  onRefresh,
  onRefreshAll,
  isLoading = false,
  className = "",
  refreshIntervals = [
    { value: 0, label: "Disabled" },
    { value: 10, label: "10 seconds" },
    { value: 30, label: "30 seconds" },
    { value: 60, label: "1 minute" },
    { value: 300, label: "5 minutes" },
    { value: 600, label: "10 minutes" },
  ],
  showRefreshAllButton = true,
  customButtons = [],
}) => {
  const [autoRefreshInterval, setAutoRefreshInterval] = useState(0);

  useEffect(() => {
    if (autoRefreshInterval > 0 && onRefreshAll) {
      const interval = setInterval(() => {
        onRefreshAll(false); // Auto-refresh (no toast)
      }, autoRefreshInterval * 1000);

      return () => clearInterval(interval);
    }
  }, [autoRefreshInterval, onRefreshAll]);

  const handleRefreshAll = useCallback(() => {
    if (onRefreshAll) {
      onRefreshAll(false); // Manual refresh (with toast)
    }
  }, [onRefreshAll]);

  const handleRefresh = useCallback(
    (identifier) => {
      if (onRefresh) {
        onRefresh(identifier, true);
      }
    },
    [onRefresh]
  );

  return (
    <div className={`d-flex align-items-center gap-2 ${className}`}>
      <Form.Label
        htmlFor="refresh-interval"
        className="mb-0 me-2"
        style={{ fontSize: "13px" }}
      >
        Auto Refresh:
      </Form.Label>

      <Form.Select
        id="refresh-interval"
        size="sm"
        className="w-auto"
        value={autoRefreshInterval}
        onChange={(e) => setAutoRefreshInterval(Number(e.target.value))}
        style={{ fontSize: "13px" }}
        disabled={isLoading}
      >
        {refreshIntervals.map((interval) => (
          <option key={interval.value} value={interval.value}>
            {interval.label}
          </option>
        ))}
      </Form.Select>

      {showRefreshAllButton && (
        <Button
          variant="primary"
          size="sm"
          onClick={handleRefreshAll}
          disabled={isLoading}
          style={{ fontSize: "13px" }}
        >
          {isLoading ? (
            <>
              <Spinner animation="border" size="sm" className="me-1" />
              Refreshing...
            </>
          ) : (
            <>
              <BiRefresh className="me-1" />
              Refresh All
            </>
          )}
        </Button>
      )}

      {customButtons.map((button, index) => (
        <Button
          key={index}
          className={button.className || "btn-secondary btn-sm"}
          size="sm"
          onClick={() => button.onClick(handleRefresh)}
          disabled={isLoading || button.disabled}
        >
          {button.label}
        </Button>
      ))}
    </div>
  );
};

export default AutoRefresh;
