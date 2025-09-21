import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Navbar, Nav, Container } from "react-bootstrap";
import "./Navigation.css";

const Navigation = () => {
  const location = useLocation();

  const navItems = [
    { path: "/", label: "Home" },
    { path: "/person-list", label: "Boomi Team" },
    { path: "/backlog-eu", label: "Backlog EU" },
    { path: "/backlog-aus", label: "Backlog AUS" },
    { path: "/backlog-USA", label: "Backlog USA" },
    { path: "/backlog-thailand", label: "Backlog Thailand" },
    { path: "/backlog-china", label: "Backlog China" },
    { path: "/backlog-chinayan", label: "Backlog China Yan" },
    { path: "/backlog-Japan", label: "Backlog Japan" },
    { path: "/process-log", label: "Apac Process Log" },
    { path: "/China-processlog", label: "China processlog" },
    { path: "/Log-data", label: "LogData" },
    { path: "/docs", label: "File Uploader" }
  ];

  return (
    <Navbar
      expand="lg"
      bg="primary"
      variant="dark"
      className="fw-bold"
      style={{ fontSize: "11px", padding: "0px" }}
    >
      <Container fluid>
        {/*  Brand on extreme left  */}
        <Navbar.Brand
          as={Link}
          to="/"
          className="fw-bold me-3"
          style={{ fontSize: "18px" }}
        >
          ESB
        </Navbar.Brand>

        {/* Toggle and nav links */}
        <Navbar.Toggle aria-controls="navbarNav" className="me-2" />
        <Navbar.Collapse id="navbarNav">
          <Nav className="me-auto">
            {navItems.map((item) => (
              <Nav.Link
                as={Link}
                to={item.path}
                key={item.path}
                active={location.pathname === item.path ? "active fw-bold" : ""}
              >
                {item.label}
              </Nav.Link>
            ))}
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
};

export default Navigation;
