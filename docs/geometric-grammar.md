# Geometric grammar

Geometry itself shows the type of relation, so no extra text or labels are needed.
Copied from the Notion project page "New Gen UI" (decisions up to 2026-11-29).

## Base elements

- **Figure (3D body):** the main element. Every object is always a figure: person, AI agent, component, task.
- **Line in space:** a connection between figures of different origin, for example a person and a project component.
- **Point:** where a line meets a figure.

## Anatomy of a figure

- Vertices (points), edges (lines between two vertices), faces (planes).
- The figure type shows its origin (person, agent, component, task).

## Two kinds of connection

- **Contact:** figures of the same organism or structure touch each other directly and form one body.
- **Distance:** figures of different origin are linked by lines in space.

## Degree of contact = strength of relation

- **Point contact (vertex to vertex):** weakest, for example a temporary or occasional interaction.
- **Edge contact (edge to edge):** medium, for example a shared task or dependency.
- **Face contact (face to face):** strongest, parts of one whole, for example a service and its database.

## Figure library and choice rule

- All Platonic solids and their derivatives can be used, including those that leave gaps when packed. Gaps can carry meaning: a looser structure, room to grow, or space for lines.
- Space-filling candidates: cube, truncated octahedron, rhombic dodecahedron, and tetrahedron with octahedron. The rhombic dodecahedron is the cell around close-packed spheres; the cuboctahedron is 12 spheres around one (Flower of Life in 3D).
- Choice is a combination:
  - **By type** for elements known to be simple, for example a person: a simple solid with few faces (octahedron). Many people can be grouped into larger structures.
  - **By complexity** for technical elements, for example backend components: more complex solids to show richer geometry and more connections.

## People, agents and skills

- Person = octahedron. Agent = tetrahedron. Together they fill space, so a team with agents can form one dense organism.
- Three levels: person (octahedron), then agent (large tetrahedron on one octahedron face), then skills (half-size tetrahedra on the agent's faces).
- Each agent face splits into 4 half-size triangles (3 corners + centre), so it holds up to 4 skills. With 3 free faces, one agent can carry up to 12 skills.
- A skill used directly by a person, without a separate agent, can sit face-to-face on the person's octahedron. 8 faces means up to 8 skills; with all 8 the figure becomes a star tetrahedron (stella octangula).
- Collision rule: skills on two agents on neighbouring octahedron faces would intersect along the shared edge. So agents go on alternating faces: up to 4 agents per person, no conflicts. With 4 agents the person becomes a double-size tetrahedron.
- Team model: people in tetra-octa packing. Edge contact = reports to; point contact = same group. The gap between two edge-touching people is exactly agent-shaped, so a shared agent fills it and touches both by faces.

## Line weights

- Edges only, no face fill (for now).
- Line thickness shows the order of the figure:
  - Order 1 (person, octahedron size 1): tube radius 0.028
  - Order 2 (agent): tube radius 0.013
  - Order 3 (skill): 1 px hairline

## Lines between organisms

- Smooth curved arcs.
- They vary in thickness and complexity: double line for two-way relations, arrows along the line for direction, dashed lines and other elements for extra meaning. Added gradually, as the structure takes shape.

## Third-party services

- Each is a separate organism, linked to the service body by lines.
- It can contain its own components (for example API endpoints), shown inside its own 3D structure. A line can go to the exact endpoint used.

## Mapping: Dishly relations to geometry

Organisms (figures of the same origin that can touch): service body (components), team (people), task graph (tasks), agents.

| Relation | Between | Same organism? | Geometry |
| --- | --- | --- | --- |
| Service uses its own data store | Component and component | Yes | Face contact (hexagon) |
| Service calls service | Component and component | Yes | Edge contact (square face in the truncated octahedron body) |
| Component goes through infrastructure (gateway, queue) | Component and component | Yes | Edge contact (square face) |
| Frontend calls API gateway | Component and component | Yes | Point contact |
| Service calls third-party service | Component and external | No | Line (to the endpoint) |
| Reports to | Person and person | Yes | Edge contact |
| Same group | Person and person | Yes | Point contact |
| Task blocked by task | Task and task | Yes | Edge contact (now drawn as a dashed arc between cards) |
| Tasks on the same component | Task and task | Yes | Point contact (not drawn yet) |
| Works on | Person and component | No | Line |
| Uses (clients and users) | Person and component | No | Dashed line |
| Supervised by | Agent and person | No | Contact (agent sits on its supervisor) |
| Agent works on | Agent and component | No | Dashed line |
| Assigned to | Task and person or agent | No | Line |
| Affects | Task and component | No | Line (not drawn yet) |
| Activity log event | Any and any | n/a | Temporary pulse along a line |

## Task layer (first version)

- Tasks are not separate figures. They are thin cards stacked into a parallelepiped, one stack per status (To Do, In Progress, Done). Stack thickness shows how many tasks there are.
- A progress bar on each card shows % done. Blocked tasks are red and sit in the In Progress stack.
- Arcs link people to their cards. A dashed red arc shows "blocked by".
- Selecting a person lifts their cards out of the stack. Selecting a card shows title, status, progress and assignee.
