import { useState, useEffect } from "react";
// import "bootstrap/dist/css/bootstrap.min.css";

export default function PersonForm({
  onSubmit,
  initialData = { name: "" },
  onCancel,
}) {
  const [name, setName] = useState(initialData.name);

  useEffect(() => {
    setName(initialData.name);
  }, [initialData]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({ name });
    setName("");
  };

  return (
    <form onSubmit={handleSubmit} className="row g-3 align-items-center">
      <div className="col-auto flex-grow-1">
        <input
          type="text"
          className="form-control"
          placeholder="Enter name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>
      <div className="col-auto">
        <button type="submit" className="btn btn-primary">
          Save
        </button>
        {onCancel && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
