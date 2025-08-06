import * as THREE from "three";

import React, { useEffect, useState } from "react";
import axios from "axios";
import { Canvas } from "@react-three/fiber";

function Building({ building, onClick, highlighted }) {
  // Create a Three.js shape from the building footprint
  const shape = React.useMemo(() => {
    const s = new THREE.Shape();
    building.footprint.forEach(([x, y], i) => {
      if (i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    });
    s.lineTo(building.footprint[0][0], building.footprint[0][1]);
    return s;
  }, [building]);

  const geometry = React.useMemo(
    () =>
      new THREE.ExtrudeGeometry(shape, {
        steps: 1,
        depth: building.height / 20,
        bevelEnabled: false,
      }),
    [shape, building.height]
  );

  return (
    <mesh
      geometry={geometry}
      onClick={() => onClick(building)}
      position={[0, 0, 0]}
    >
      <meshStandardMaterial color={highlighted ? "orange" : "grey"} />
    </mesh>
  );
}

function App() {
  const [buildings, setBuildings] = useState([]);
  const [highlighted, setHighlighted] = useState([]);
  const [popup, setPopup] = useState(null);
  const [query, setQuery] = useState("");
  const [username, setUsername] = useState("");
  const [projectName, setProjectName] = useState("");
  const [savedProjects, setSavedProjects] = useState([]);

  // Fetch buildings from backend
  useEffect(() => {
    axios.get("http://localhost:5000/api/buildings").then((res) => {
      setBuildings(res.data);
    });
  }, []);

  const handleBuildingClick = (building) => setPopup(building);

  // Handle LLM (query) filter
  const handleLLMQuery = () => {
    axios.post("http://localhost:5000/api/llm_query", { query }).then((res) => {
      const ids = res.data.buildings.map((b) => b.id);
      setHighlighted(ids);
    });
  };

  // Save project
  const handleSaveProject = () => {
    axios
      .post("http://localhost:5000/api/save_project", {
        username,
        project_name: projectName,
        filters: { query, highlighted },
      })
      .then(() => alert("Saved!"));
  };

  // Load projects
  const handleLoadProjects = () => {
    axios
      .post("http://localhost:5000/api/load_projects", { username })
      .then((res) => setSavedProjects(res.data));
  };

  // Apply saved project (restore filter)
  const handleApplyProject = (proj) => {
    setQuery(proj.filters.query);
    setHighlighted(proj.filters.highlighted);
  };

  return (
    <div style={{ display: "flex" }}>
      <div style={{ width: 800, height: 600 }}>
        <Canvas camera={{ position: [0, -10, 10], fov: 50 }}>
          <ambientLight />
          <pointLight position={[10, 10, 10]} />
          {buildings.map((b) => (
            <Building
              key={b.id}
              building={b}
              onClick={handleBuildingClick}
              highlighted={highlighted.includes(b.id)}
            />
          ))}
        </Canvas>
      </div>
      <div style={{ marginLeft: 30 }}>
        <div>
          <label>
            Username:{" "}
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </label>
        </div>
        <div>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a query: e.g. highlight buildings over 100 feet"
          />
          <button onClick={handleLLMQuery}>Run Query</button>
        </div>
        <div>
          <input
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            placeholder="Project name"
          />
          <button onClick={handleSaveProject}>Save Project</button>
          <button onClick={handleLoadProjects}>Load My Projects</button>
        </div>
        {savedProjects.map((proj, i) => (
          <div key={i}>
            <button onClick={() => handleApplyProject(proj)}>
              {proj.project_name}
            </button>
          </div>
        ))}
        {popup && (
          <div
            style={{
              border: "1px solid #aaa",
              background: "#fff",
              padding: 10,
              marginTop: 20,
            }}
          >
            <strong>{popup.address}</strong>
            <div>Height: {popup.height} ft</div>
            <div>Zoning: {popup.zoning}</div>
            <div>Value: ${popup.assessed_value}</div>
            <button onClick={() => setPopup(null)}>Close</button>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
