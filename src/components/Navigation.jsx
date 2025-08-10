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
    { path: "/backlog-apac", label: "Backlog APAC" },
    { path: "/process-log", label: "Process Log" },
    { path: "/backlog-USA", label: "Backlog USA" },
    { path: "/Log-data" , label:"LogData"},
  ];

  return (
    <Navbar
      expand="lg"
      bg="primary"
      variant="dark"
      className="fw-bold"
      style={{ fontSize: "11px", padding: "0px" }}
    >
      <Container fluid className="position-relative">
        {/* Brand centered */}
        <Navbar.Brand
          as={Link}
          to="/"
          className="position-absolute top-50 start-50 translate-middle text-center"
          style={{ fontSize: "18px" }}
        >
          ESB Dashboard App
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
                active={location.pathname === item.path}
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
