const scheduler = new Scheduler();
let nextPid = 1;
let currentPriority = 2;

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    updateClock();
    setInterval(updateClock, 1000);
    updateAlgoConfig();
    initTheme();

    document.querySelectorAll('.prio-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.prio-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentPriority = parseInt(btn.getAttribute('data-prio'));
        });
    });
});

function initTheme() {
    const savedTheme = localStorage.getItem('nexos-theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcons(savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('nexos-theme', newTheme);
    updateThemeIcons(newTheme);
}

function updateThemeIcons(theme) {
    const iconClass = theme === 'dark' ? 'fa-sun' : 'fa-moon';
    document.querySelectorAll('.theme-toggle i').forEach(icon => {
        icon.className = `fas ${iconClass}`;
    });
}

function updateClock() {
    const now = new Date();
    const timeStr = now.getHours().toString().padStart(2, '0') + ':' + 
                    now.getMinutes().toString().padStart(2, '0') + ':' + 
                    now.getSeconds().toString().padStart(2, '0');
    const clockEl = document.getElementById('clock');
    if (clockEl) clockEl.innerText = timeStr;
}

// --- NAVIGATION ---
function launchSimulator() {
    document.getElementById('landing-page').classList.add('hidden');
    document.getElementById('simulator-container').classList.remove('hidden');
    document.body.style.overflow = '';
    addLog('System initialized. Ready for simulation.', 'ok');
}

function exitSimulator() {
    document.getElementById('simulator-container').classList.add('hidden');
    document.getElementById('landing-page').classList.remove('hidden');
    document.body.style.overflow = '';
}

// --- PROCESS MANAGEMENT ---
function autoFill() {
    document.getElementById('p-id').value = 'P' + nextPid;
    document.getElementById('p-burst').value = Math.floor(Math.random() * 10) + 1;
    document.getElementById('p-arrival').value = Math.floor(Math.random() * 5);
}

function addProcess() {
    const id = document.getElementById('p-id').value || 'P' + nextPid;
    const burst = parseInt(document.getElementById('p-burst').value);
    const arrival = parseInt(document.getElementById('p-arrival').value);

    if (isNaN(burst) || burst <= 0) {
        addLog('Invalid burst time.', 'error');
        return;
    }

    const p = new Process(id, arrival, burst, currentPriority);
    scheduler.addProcess(p);
    nextPid++;
    
    updateProcessTable();
    addLog(`Added Process ${id} (Arrival: ${arrival}, Burst: ${burst}, Prio: ${currentPriority})`, 'ok');
    
    document.getElementById('p-id').value = '';
    document.getElementById('p-burst').value = '';
    document.getElementById('p-arrival').value = '0';
}

function updateProcessTable() {
    const tbody = document.querySelector('#process-table tbody');
    tbody.innerHTML = '';
    
    scheduler.processes.forEach((p, index) => {
        const row = document.createElement('tr');
        const prioText = p.priority === 1 ? 'HIGH' : (p.priority === 2 ? 'MED' : 'LOW');
        
        let statusClass = 'status-ready';
        if (p.state === 'Running') statusClass = 'status-running';
        if (p.state === 'Terminated') statusClass = 'status-completed';
        if (p.state === 'Waiting') statusClass = 'status-waiting'; // You can add `.status-waiting` to CSS

        row.innerHTML = `
            <td>${p.id}</td>
            <td>${p.arrivalTime}</td>
            <td>${p.totalBurst}ms</td>
            <td>${prioText}</td>
            <td><span class="status-badge ${statusClass}">${p.state.toUpperCase()}</span></td>
            <td><button class="mini-btn-flat" onclick="removeProcess(${index})"><i class="fas fa-trash"></i></button></td>
        `;
        tbody.appendChild(row);
    });

    document.getElementById('process-count').innerText = `${scheduler.processes.length} processes`;
}

function removeProcess(index) {
    const p = scheduler.processes[index];
    scheduler.processes.splice(index, 1);
    updateProcessTable();
    addLog(`Removed Process ${p.id}`, 'info');
}

function clearAll() {
    scheduler.processes = [];
    nextPid = 1;
    updateProcessTable();
    clearGantt();
    addLog('Cleared all processes.', 'info');
}

function loadDemo() {
    clearAll();
    const demoData = [
        { id: 'P1', arrival: 0, burst: 8, prio: 3 },
        { id: 'P2', arrival: 1, burst: 4, prio: 1 },
        { id: 'P3', arrival: 2, burst: 9, prio: 2 },
        { id: 'P4', arrival: 3, burst: 5, prio: 2 }
    ];
    demoData.forEach(d => {
        scheduler.addProcess(new Process(d.id, d.arrival, d.burst, d.prio));
    });
    nextPid = 5;
    updateProcessTable();
    addLog('Demo processes loaded.', 'ok');
}

function updateAlgoConfig() {
    const algo = document.getElementById('algo-select').value;
    const paramsDiv = document.getElementById('algo-params');
    paramsDiv.innerHTML = '';

    if (algo === 'rr') {
        paramsDiv.innerHTML = `
            <div class="form-group">
                <label>Time Quantum (ms)</label>
                <input type="number" id="time-quantum" value="2" min="1">
            </div>
        `;
    } else if (algo === 'mlfq') {
        paramsDiv.innerHTML = `
            <div class="form-group">
                <label>Q1 Quantum (ms)</label>
                <input type="number" id="q1-quantum" value="2" min="1">
            </div>
            <div class="form-group">
                <label>Q2 Quantum (ms)</label>
                <input type="number" id="q2-quantum" value="4" min="1">
            </div>
        `;
    }
}

// --- SIMULATION ENGINE ---
let simInterval = null;
let isPlaying = false;
let simSpeed = 3; 

function engineTogglePlay() {
    isPlaying = !isPlaying;
    const btn = document.getElementById('btn-play').querySelector('i');
    if(isPlaying) {
        btn.className = 'fas fa-pause';
        runEngine();
    } else {
        btn.className = 'fas fa-play';
        clearTimeout(simInterval);
    }
}

function engineStep() {
    clearTimeout(simInterval);
    isPlaying = false;
    document.getElementById('btn-play').querySelector('i').className = 'fas fa-play';
    stepSimulation();
}

document.getElementById('sim-speed').addEventListener('input', (e) => {
    simSpeed = parseInt(e.target.value);
});

function getTimeoutMs() {
    const speeds = { 1: 1500, 2: 1000, 3: 500, 4: 200, 5: 50 };
    return speeds[simSpeed] || 500;
}

function runEngine() {
    if(!isPlaying) return;
    let keepGoing = stepSimulation();
    if(keepGoing) {
        simInterval = setTimeout(runEngine, getTimeoutMs());
    } else {
        isPlaying = false;
        document.getElementById('btn-play').querySelector('i').className = 'fas fa-play';
    }
}

function startSimulation() {
    if (scheduler.processes.length === 0) {
        addLog('No processes to schedule.', 'error');
        return;
    }

    scheduler.reset();
    const algo = document.getElementById('algo-select').value;
    
    if (algo === 'rr') scheduler.rrQuantum = parseInt(document.getElementById('time-quantum').value);
    if (algo === 'mlfq') {
        scheduler.mlfqQuantums[0] = parseInt(document.getElementById('q1-quantum').value);
        scheduler.mlfqQuantums[1] = parseInt(document.getElementById('q2-quantum').value);
    }

    clearGantt();
    addLog(`Initiating ${algo} simulation engine...`, 'info');
    
    if(!isPlaying) engineTogglePlay();
}

function stepSimulation() {
    const algo = document.getElementById('algo-select').value;
    try {
        let active = scheduler.tick(algo);
        renderStateDiagram();
        renderGantt();
        
        while (scheduler.logs.length > 0) {
            let l = scheduler.logs.shift();
            addLog(`T=${l.time}: ${l.message}`, l.type);
        }
        
        updateProcessTable();
        
        if (!active) {
            scheduler.calculateMetrics();
            updateMetrics();
            addLog(`Simulation complete at T=${scheduler.currentTime}`, 'ok');
            return false;
        }
        return true;
    } catch (e) {
        addLog(`Error during simulation: ${e.message}`, 'error');
        console.error(e);
        return false;
    }
}

function renderStateDiagram() {
    const cols = {
        'New': document.querySelector('#col-new .k-body'),
        'Ready': document.querySelector('#col-ready .k-body'),
        'Running': document.querySelector('#col-running .k-body'),
        'Waiting': document.querySelector('#col-waiting .k-body'),
        'Terminated': document.querySelector('#col-terminated .k-body')
    };

    Object.values(cols).forEach(c => c.innerHTML = '');

    scheduler.processes.forEach(p => {
        let mainState = p.state; 
        
        const card = document.createElement('div');
        card.className = 'p-card';
        
        let chipsHtml = p.threads.map(t => {
            let cState = t.state.toLowerCase();
            return `<span class="t-chip ${cState}">${t.tid}(${t.remainingTime})</span>`;
        }).join('');

        card.innerHTML = `
            <div class="p-card-header">
                <span><i class="fas fa-server"></i> ${p.id}</span>
                <span>Prio: ${p.priority}</span>
            </div>
            <div class="t-chips">${chipsHtml}</div>
        `;

        // If a process hasn't arrived yet, strictly keep it hidden or in 'New'.
        if (p.startTime === -1) mainState = 'New';
        
        if (cols[mainState]) {
            cols[mainState].appendChild(card);
        }
    });
}

function renderGantt() {
    const container = document.getElementById('gantt-container');
    container.innerHTML = '';
    
    if (scheduler.timeline.length === 0) {
        container.innerHTML = '<div class="gantt-placeholder">NO DATA</div>';
        return;
    }

    scheduler.timeline.forEach((block, index) => {
        const duration = block.end - block.start;
        const width = duration * 20; 
        
        const div = document.createElement('div');
        div.className = 'gantt-block';
        div.style.minWidth = `${width}px`;
        div.innerHTML = `
            <span>${block.id}</span>
            <div class="gantt-time">${block.start}</div>
        `;

        if (index === scheduler.timeline.length - 1) {
            const endTime = document.createElement('div');
            endTime.className = 'gantt-time';
            endTime.style.right = '0';
            endTime.innerText = block.end;
            div.appendChild(endTime);
        }

        container.appendChild(div);
    });

    container.scrollTo({ left: container.scrollWidth });
}

function clearGantt() {
    document.getElementById('gantt-container').innerHTML = `
        <div class="gantt-placeholder">
            <i class="fas fa-terminal"></i>
            RUN SIMULATION TO SEE TIMELINE
        </div>
    `;
    
    const cols = document.querySelectorAll('.k-body');
    if(cols) cols.forEach(c => c.innerHTML = '');
}

function updateMetrics() {
    const { avgWait, avgTAT } = scheduler.getAverageMetrics();
    document.getElementById('avg-wait').innerText = avgWait + 'ms';
    document.getElementById('avg-tat').innerText = avgTAT + 'ms';
}

// --- LOGGING ---
function addLog(message, type = 'info') {
    const logContent = document.getElementById('log-content');
    const entry = document.createElement('div');
    const time = new Date().toLocaleTimeString([], { hour12: false });
    entry.className = `log-entry ${type}`;
    entry.innerText = `[${time}] ${message}`;
    logContent.appendChild(entry);
    logContent.scrollTop = logContent.scrollHeight;
}

function clearLogs() {
    document.getElementById('log-content').innerHTML = '';
    addLog('Logs cleared.', 'info');
}
