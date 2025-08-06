import * as THREE from "three";
import React, { useEffect, useState } from "react";
import axios from "axios";
import { Canvas } from "@react-three/fiber";

// API Base URL: Uses .env if available, otherwise defaults to your AWS backend
const API_BASE_URL =
  "http://masiv.us-east-2.elasticbeanstalk.com/api/buildings/";

function Building({ building, onClick, highlighted }) {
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

const exampleQueries = [
  "highlight buildings over 100 feet",
  "show commercial buildings",
  "show buildings in RC-G zoning",
  "show buildings less than $500,000 in value",
];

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
    axios.get(`${API_BASE_URL}/api/buildings`).then((res) => {
      setBuildings(res.data);
    });
  }, []);

  const handleBuildingClick = (building) => setPopup(building);

  // Handle LLM (query) filter
  const handleLLMQuery = (q = null) => {
    const useQuery = q || query;
    if (!useQuery) return;
    setQuery(useQuery);
    axios
      .post(`${API_BASE_URL}/api/llm_query`, { query: useQuery })
      .then((res) => {
        const ids = res.data.buildings.map((b) => b.id);
        setHighlighted(ids);
      });
  };

  // Save project
  const handleSaveProject = () => {
    axios
      .post(`${API_BASE_URL}/api/save_project`, {
        username,
        project_name: projectName,
        filters: { query, highlighted },
      })
      .then(() => alert("Saved!"));
  };

  // Load projects
  const handleLoadProjects = () => {
    axios
      .post(`${API_BASE_URL}/api/load_projects`, { username })
      .then((res) => setSavedProjects(res.data));
  };

  // Apply saved project (restore filter)
  const handleApplyProject = (proj) => {
    setQuery(proj.filters.query);
    setHighlighted(proj.filters.highlighted);
  };

  // Get highlighted building details
  const highlightedBuildings = buildings.filter((b) =>
    highlighted.includes(b.id)
  );
  const avgValue = highlightedBuildings.length
    ? Math.round(
        highlightedBuildings.reduce(
          (sum, b) => sum + (b.assessed_value || 0),
          0
        ) / highlightedBuildings.length
      )
    : 0;

  return (
    <div style={{ display: "flex", fontFamily: "sans-serif" }}>
      {/* 3D Canvas */}
      <div style={{ width: 700, height: 600, margin: 24 }}>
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
      {/* Controls & Table */}
      <div style={{ flex: 1, margin: 24 }}>
        <div>
          <label>
            Username:{" "}
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              style={{ marginRight: 12 }}
            />
          </label>
        </div>
        <div style={{ margin: "12px 0" }}>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a query: e.g. highlight buildings over 100 feet"
            style={{ minWidth: 320 }}
          />
          <button style={{ marginLeft: 8 }} onClick={() => handleLLMQuery()}>
            Run Query
          </button>
        </div>
        <div style={{ marginBottom: 16 }}>
          {exampleQueries.map((q, i) => (
            <button
              key={i}
              style={{
                marginRight: 8,
                padding: "4px 10px",
                background: "#eee",
                border: "1px solid #aaa",
                borderRadius: 18,
                cursor: "pointer",
              }}
              onClick={() => handleLLMQuery(q)}
            >
              {q}
            </button>
          ))}
        </div>
        {/* Results summary */}
        <div
          style={{
            background: "#222",
            color: "#8ef487",
            padding: "10px 24px",
            borderRadius: 12,
            display: "inline-block",
            marginBottom: 16,
          }}
        >
          <div>
            <strong>Query Results:</strong>
          </div>
          <div style={{ fontSize: 22, fontWeight: 700 }}>
            {highlightedBuildings.length} buildings
          </div>
          <div>
            <span style={{ color: "#b2b2b2" }}>Avg Value:</span> $
            {avgValue.toLocaleString()}
          </div>
        </div>
        {/* Project controls */}
        <div style={{ marginBottom: 8 }}>
          <input
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            placeholder="Project name"
            style={{ minWidth: 160, marginRight: 6 }}
          />
          <button onClick={handleSaveProject}>Save Project</button>
          <button onClick={handleLoadProjects} style={{ marginLeft: 6 }}>
            Load My Projects
          </button>
        </div>
        {/* Project list */}
        <div style={{ marginBottom: 12 }}>
          {savedProjects.map((proj, i) => (
            <button
              key={i}
              style={{ margin: "2px 4px", fontSize: 13 }}
              onClick={() => handleApplyProject(proj)}
            >
              {proj.project_name}
            </button>
          ))}
        </div>
        {/* Table */}
        <div
          style={{
            background: "#f9f9f9",
            borderRadius: 10,
            padding: 8,
            marginBottom: 16,
          }}
        >
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "#dedede" }}>
                <th style={{ padding: 6 }}>ID</th>
                <th style={{ padding: 6 }}>Address</th>
                <th style={{ padding: 6 }}>Height (ft)</th>
                <th style={{ padding: 6 }}>Zoning</th>
                <th style={{ padding: 6 }}>Assessed Value</th>
              </tr>
            </thead>
            <tbody>
              {highlightedBuildings.map((b) => (
                <tr key={b.id}>
                  <td style={{ padding: 6 }}>{b.id}</td>
                  <td style={{ padding: 6 }}>{b.address}</td>
                  <td style={{ padding: 6 }}>{b.height}</td>
                  <td style={{ padding: 6 }}>{b.zoning}</td>
                  <td style={{ padding: 6 }}>
                    ${b.assessed_value ? b.assessed_value.toLocaleString() : ""}
                  </td>
                </tr>
              ))}
              {highlightedBuildings.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ padding: 8, textAlign: "center" }}>
                    No buildings found for this query.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {/* Popup */}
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
