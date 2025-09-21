import { useState, useEffect } from "react";
import personService from "../services/personService"; // Updated import
import PersonForm from "../components/PersonForm";
// import "bootstrap/dist/css/bootstrap.min.css";

export default function PersonList() {
  const [persons, setPersons] = useState([]);
  const [editingId, setEditingId] = useState(null);

  const loadPersons = async () => {
    const res = await personService.getAllPersons();
    if (res.success) {
      setPersons(res.data);
    } else {
      console.error("Failed to load persons:", res.error);
    }
  };

  useEffect(() => {
    loadPersons();
  }, []);

  const handleCreate = async (person) => {
    const res = await personService.createPerson(person);
    if (res.success) {
      loadPersons();
    } else {
      console.error("Failed to create person:", res.error);
    }
  };

  const handleDelete = async (id) => {
    const res = await personService.deletePerson(id);
    if (res.success) {
      loadPersons();
    } else {
      console.error("Failed to delete person:", res.error);
    }
  };

  const handleUpdate = async (person) => {
    const res = await personService.updatePerson(editingId, person);
    if (res.success) {
      setEditingId(null);
      loadPersons();
    } else {
      console.error("Failed to update person:", res.error);
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
  };

  const personBeingEdited = persons.find((p) => p.id === editingId);

  return (
    <div className="container py-5">
      <h2 className="text-primary mb-4 text-center">Boomi Team</h2>

      <div className="mb-4">
        {editingId && personBeingEdited && (
          <div className="alert alert-info">
            Editing: <strong>{personBeingEdited.name}</strong>
          </div>
        )}
        <PersonForm
          onSubmit={editingId ? handleUpdate : handleCreate}
          initialData={editingId ? personBeingEdited : { name: "" }}
          onCancel={editingId ? handleCancelEdit : null}
        />
      </div>

      <ul className="list-group">
        {persons.map((p) => (
          <li
            key={p.id}
            className="list-group-item d-flex justify-content-between align-items-center"
          >
               {/* <span>{p.name}</span>*/}
                <span dangerouslySetInnerHTML={{ __html: p.name }} />

            <div>
              <button
                className="btn btn-sm btn-outline-primary me-2"
                onClick={() => setEditingId(p.id)}
              >
                Edit
              </button>
              <button
                className="btn btn-sm btn-outline-danger"
                onClick={() => handleDelete(p.id)}
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
