import React, { useState } from "react";
import { Table, Button, Alert } from "react-bootstrap";
import { BsChevronDown, BsChevronUp } from "react-icons/bs";

const DataTable1 = ({
  data = [],
  error = null,
  identifier = "",
  columns = [],
  maxRows = 10,
  showRowLimit = true,
  className = "",
  tableClassName = "table-sm mb-2",
  emptyMessage = "No data available",
  errorClassName = "text-danger",
  emptyClassName = "text-muted",
  additionalData = {},
}) => {
  const [expandedTables, setExpandedTables] = useState({});
  console.log("data table 1", data);
  console.log("additionalData",additionalData);
  
  const normalizedData = Array.isArray(data) ? data : Object.values(data);

  const toggleTableExpansion = (tableId) => {
    setExpandedTables((prev) => ({
      ...prev,
      [tableId]: !prev[tableId],
    }));
  };

  if (error) {
    return (
      <Alert variant="danger" className={errorClassName}>
        Error: {error}
      </Alert>
    );
  }

  if (!normalizedData || normalizedData.length === 0) {
    return <div className={emptyClassName}>{emptyMessage}</div>;
  }

  const isExpanded = expandedTables[identifier];
  const displayData =
    showRowLimit && !isExpanded
      ? normalizedData.slice(0, maxRows)
      : normalizedData;
  const remainingCount = normalizedData.length - maxRows;
  const shouldShowToggle = showRowLimit && normalizedData.length > maxRows;

  return (
    <div className={`table-responsive ${className}`}>
      <Table className={tableClassName} borderless hover size="sm" responsive>
        <thead className="table-light">
          <tr>
            {columns.map((column, index) => (
              <th
                key={index}
                style={{
                  width: ["name", "serialNumber"].includes(column?.accessor)
                    ? "0"
                    : "auto",
                }}
                className={column.headerClassName || ""}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {displayData.map((item, rowIndex) => (
            <tr key={item.serialNumber || rowIndex}>
              {columns.map((column, colIndex) => (
                <td
                  key={colIndex}
                  className={
                    column.cellClassName
                      ? column.cellClassName(item, additionalData)
                      : ""
                  }
                >
                  {column.render
                    ? column.render(item, rowIndex, additionalData)
                    : item[column.accessor]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </Table>

      {shouldShowToggle && (
        <div className="text-center">
          <Button
            variant="link"
            size="sm"
            className="p-0 text-decoration-none"
            onClick={() => toggleTableExpansion(identifier)}
            style={{ fontSize: "0.875rem" }}
          >
            {isExpanded ? (
              <>
                <BsChevronUp className="me-1" />
                Show Less
              </>
            ) : (
              <>
                <BsChevronDown className="me-1" />
                Show {remainingCount} More
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
};

export default DataTable1;
