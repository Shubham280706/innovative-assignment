# NEXOS - Dynamic CPU Scheduling Simulator

A professional-grade, interactive, and highly visual web-based Operating System CPU Scheduling Simulator built for modern OS enthusiasts, students, and educators.

## 🚀 Features

*   **Dynamic Tick-Based Engine**: Transitions away from static instant-calculation to a live, step-by-step engine mirroring real kernel execution.
*   **Process State Visualization**: An interactive 5-column Kanban board visually animates processes and threads moving between their lifecycles (`New` ➔ `Ready` ↔ `Running` ➔ `Waiting` ➔ `Terminated`).
*   **Multithreading Support**: Processes are data models containing arrays of `Thread` objects, each with their own independent state tracking.
*   **I/O Block Simulation**: Processes in the `Running` state have a probabilistic chance to trigger an I/O request, moving them to the `Waiting` queue for a randomized duration before returning to `Ready`.
*   **Live Gantt Chart Timeline**: The timeline renders block-by-block synchronously with the animation engine.
*   **Playback Controls**: Play, Pause, Step-Forward (Tick), and Simulation Speed sliders.
*   **Dual Themes**: Features a premium "Midnight Obsidian" dark mode and a sleek Light mode, utilizing CSS variables, local storage, and glassmorphism (backdrop-blur) aesthetics.

## 🧮 Supported Algorithms (9)

1.  **FCFS** (First Come First Serve)
2.  **SJF** (Shortest Job First - Non-Preemptive)
3.  **SRTF** (Shortest Remaining Time First - Preemptive)
4.  **RR** (Round Robin)
5.  **Priority** (Non-Preemptive)
6.  **Priority** (Preemptive)
7.  **HRRN** (Highest Response Ratio Next)
8.  **LJF** (Longest Job First)
9.  **Lottery Scheduling**
10. **MLFQ** (Multi-Level Feedback Queue)

## 🛠 Tech Stack & Requirements

This project is built to be extremely lightweight and brutally fast. It requires **no major JavaScript frameworks** (React, Vue, etc.) and relies entirely on native browser APIs.

*   **HTML5**: Semantic layout and structure.
*   **CSS3**: Modern CSS Grid/Flexbox, Native CSS Variables, CSS Keyframe Animations.
*   **Vanilla JavaScript (ES6+)**: Object-Oriented Architecture (`Classes`, `Modules`).
*   **External Assets**: 
    *   *Google Fonts* (`Outfit` and `JetBrains Mono`)
    *   *FontAwesome 6* (via CDN for UI iconography)

## 📁 Project Structure

```text
innovative-assignment/
├── index.html            # Main entry point and Dashboard UI layout
├── package.json          # Node dependencies (serve)
└── src/
    ├── css/
    │   └── style.css     # Design system, themes, and Kanban/Gantt styling
    └── js/
        ├── main.js       # Simulation clock/engine, UI bindings, live rendering
        └── scheduler.js  # Thread/Process models, state machine, and algorithm logic
```

## 💻 How to Run Locally

You only need Node.js installed to run the local development server.

1.  Clone or download the repository.
2.  Open your terminal and navigate to the project root directory.
3.  Install the local dependencies:
    ```bash
    npm install
    ```
4.  Start the development server:
    ```bash
    npm run dev
    ```
5.  Open your browser and navigate to `http://localhost:3000`.

## 🎮 Usage Guide
1. Launch the simulator from the landing page.
2. **Add Processes**: Use the Process Control panel to input Burst Time, Arrival Time, and Priority, or click **Load Demo** to populate a test batch.
3. **Select Algorithm**: Choose an algorithm from the dropdown. (RR and MLFQ will reveal additional Quantum settings).
4. **Run Simulation**: Click **Play** on the Process States board to watch the live simulation, or adjust the speed slider to slow down the animations.
# Innovative-assigment-
# innovative-assignment-
# innovative-assignment-
# innovative-assignment-
