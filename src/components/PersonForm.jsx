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
        {/*<input*/}
        {/*  type="text"*/}
        {/*  className="form-control"*/}
        {/*  placeholder="Enter name"*/}
        {/*  value={name}*/}
        {/*  onChange={(e) => setName(e.target.value)}*/}
        {/*  required*/}
              {/*/>*/}
              <textarea
                  value={name}
                  placeholder="<font color=red>ESB</font>: <B>phone number</B> <table><tr><td><font color=red>Name:</font></td><td>chandrapal</td><tr><tr><td><font color=red>Mobile:</font>:</td><td>7289906189</td><tr></table>"
                  className="form-control mt-1"
                  style={{
                      fontSize: "14px",
                      whiteSpace: "pre-wrap",
                      overflowX: "auto",
                  }}
                  onChange={(e) => setName(e.target.value)}
                  rows={3}                  
                  wrap="off"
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
