import React from "react";
import { Link } from "react-router-dom";
import { Container, Row, Col, Card, Button } from "react-bootstrap";

const Home = () => {
  return (
    <Container className="py-2">
      {/* Hero Section */}
      <section className="text-center mb-4">
        <h3 className="display-6 text-primary mb-3">
          Welcome to ESB Dashboard
        </h3>

        <Row className="justify-content-center">
          <Col xs={6} md={3} className="mb-3">
            <div className="bg-light p-3 rounded shadow-sm">
              <h4 className="text-primary mb-0">3</h4>
              <small className="text-muted">Active Modules</small>
            </div>
          </Col>
          <Col xs={6} md={3} className="mb-3">
            <div className="bg-light p-3 rounded shadow-sm">
              <h4 className="text-primary mb-0">24/7</h4>
              <small className="text-muted">Monitoring</small>
            </div>
          </Col>
          <Col xs={6} md={3} className="mb-3">
            <div className="bg-light p-3 rounded shadow-sm">
              <h4 className="text-primary mb-0">∞</h4>
              <small className="text-muted">Possibilities</small>
            </div>
          </Col>
        </Row>
      </section>

      {/* Features Section */}
      <section className="mb-4">
        <h2 className="text-center text-primary mb-3">Powerful Features</h2>
        <p className="text-center text-muted mb-4">
          Everything you need to manage your data efficiently and effectively
        </p>

        <Row className="justify-content-center">
          <Col md={4} className="mb-4">
            <Card className="h-100 shadow-sm text-center">
              <Card.Body>
                <div className="display-5 mb-3">👥</div>
                <Card.Title className="text-primary">
                  Person Management
                </Card.Title>
                <Card.Text className="text-muted">
                  Complete CRUD operations for person records. Add, view, edit,
                  and delete person information with a user-friendly interface
                  and robust validation.
                </Card.Text>
                <Button as={Link} to="/person-list" variant="outline-primary">
                  Explore Person Management
                </Button>
              </Card.Body>
            </Card>
          </Col>

          <Col md={4} className="mb-4">
            <Card className="h-100 shadow-sm text-center">
              <Card.Body>
                <div className="display-5 mb-3">📊</div>
                <Card.Title className="text-primary">
                  Backlog Dashboard
                </Card.Title>
                <Card.Text className="text-muted">
                  Real-time monitoring of multiple database backlogs with
                  auto-refresh capabilities. Track stored procedures and their
                  execution status across different environments.
                </Card.Text>
                <Button as={Link} to="/backlog-eu" variant="outline-primary">
                  View Backlog Dashboard
                </Button>
              </Card.Body>
            </Card>
          </Col>

          <Col md={4} className="mb-4">
            <Card className="h-100 shadow-sm text-center">
              <Card.Body>
                <div className="display-5 mb-3">📈</div>
                <Card.Title className="text-primary">
                  ProcessLog Dashboard
                </Card.Title>
                <Card.Text className="text-muted">
                  Monitor your transactions at a quick glance.
                </Card.Text>
                <Button as={Link} to="/process-log" variant="outline-primary">
                  View ProcessLog Dashboard
                </Button>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </section>
    </Container>
  );
};

export default Home;
