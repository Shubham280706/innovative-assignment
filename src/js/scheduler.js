class Thread {
    constructor(tid, pid, burstTime) {
        this.tid = tid;
        this.pid = pid;
        this.burstTime = parseInt(burstTime);
        this.remainingTime = this.burstTime;
        this.state = 'New';
        this.ioProbability = 0.05; // 5% chance of IO burst per tick
        this.ioDurationMin = 2;
        this.ioDurationMax = 5;
        this.waitTimer = 0;
    }
}

class Process {
    constructor(id, arrivalTime, burstTime, priority = 2) {
        this.id = id;
        this.arrivalTime = parseInt(arrivalTime);
        this.priority = parseInt(priority);
        this.isCompleted = false;

        // Auto-configure threads (e.g. 1 thread for simple testing, can be expanded)
        this.threads = [];
        this.threads.push(new Thread(`${id}-T1`, id, burstTime));

        this.startTime = -1;
        this.completionTime = 0;
        this.turnaroundTime = 0;
        this.waitingTime = 0;
        this.responseTime = -1;
        this.tickets = (4 - this.priority) * 10;
        
        this.queueLevel = 0; // For MLFQ
    }

    get state() {
        if(this.threads.every(t => t.state === 'Terminated')) return 'Terminated';
        if(this.threads.some(t => t.state === 'Running')) return 'Running';
        if(this.threads.some(t => t.state === 'Ready')) return 'Ready';
        if(this.threads.every(t => t.state === 'Waiting' || t.state === 'Terminated')) return 'Waiting';
        return 'New';
    }

    get totalBurst() {
        return this.threads.reduce((sum, t) => sum + t.burstTime, 0);
    }
}

class Scheduler {
    constructor() {
        this.processes = [];
        this.timeline = [];
        this.currentTime = 0;
        this.logs = [];

        this.readyQueue = [];
        this.waitingQueue = [];
        this.runningThread = null;

        this.rrQuantum = 2;
        this.rrTimeCounter = 0;
        
        this.mlfqQuantums = [2, 4];
    }

    addProcess(p) { this.processes.push(p); }

    reset() {
        this.currentTime = 0;
        this.timeline = [];
        this.logs = [];
        this.readyQueue = [];
        this.waitingQueue = [];
        this.runningThread = null;
        this.rrTimeCounter = 0;

        this.processes.forEach(p => {
            p.isCompleted = false;
            p.startTime = -1;
            p.completionTime = 0;
            p.responseTime = -1;
            p.queueLevel = 0;
            p.threads.forEach(t => {
                t.remainingTime = t.burstTime;
                t.state = 'New';
                t.waitTimer = 0;
            });
        });
    }

    log(message, type = 'info') {
        this.logs.push({ time: this.currentTime, message, type });
    }

    tick(algo) {
        // 1. Check Arrivals (New -> Ready)
        this.processes.forEach(p => {
            if (p.arrivalTime === this.currentTime && p.startTime === -1) {
                p.startTime = -2; // Mark as arrived/initialized
                p.threads.forEach(t => {
                    t.state = 'Ready';
                    this.readyQueue.push(t);
                    this.log(`Thread ${t.tid} entered Ready Queue`);
                });
            }
        });

        // 2. IO Waits (Waiting -> Ready)
        for (let i = this.waitingQueue.length - 1; i >= 0; i--) {
            let t = this.waitingQueue[i];
            t.waitTimer--;
            if (t.waitTimer <= 0) {
                t.state = 'Ready';
                this.readyQueue.push(t);
                this.waitingQueue.splice(i, 1);
                this.log(`Thread ${t.tid} finished I/O > Ready`);
            }
        }

        // 3. Process Running Thread
        let preempted = false;
        if (this.runningThread) {
            let t = this.runningThread;
            t.remainingTime--;
            this.rrTimeCounter++;

            // Update Timeline block
            if (this.timeline.length > 0 && this.timeline[this.timeline.length - 1].id === t.tid) {
                this.timeline[this.timeline.length - 1].end++;
            } else {
                this.timeline.push({ id: t.tid, start: this.currentTime, end: this.currentTime + 1 });
            }

            if (t.remainingTime <= 0) {
                t.state = 'Terminated';
                this.runningThread = null;
                this.log(`${t.tid} Terminated`);
                
                // Track process level completion
                let p = this.processes.find(pr => pr.id === t.pid);
                if (p.threads.every(th => th.state === 'Terminated')) {
                    p.completionTime = this.currentTime + 1;
                    p.isCompleted = true;
                    this.log(`Process ${p.id} Fully Completed`, 'ok');
                }
            } else {
                // I/O Interruption check (Simulated Device Request)
                if (Math.random() < t.ioProbability) {
                    t.state = 'Waiting';
                    t.waitTimer = Math.floor(Math.random() * (t.ioDurationMax - t.ioDurationMin + 1)) + t.ioDurationMin;
                    this.waitingQueue.push(t);
                    this.runningThread = null;
                    this.log(`${t.tid} Blocked for I/O (${t.waitTimer}ms)`);
                } else {
                    // Preemption Checks based on Algorithm
                    if (algo === 'rr' && this.rrTimeCounter >= this.rrQuantum) {
                        preempted = true;
                    } else if (algo === 'srtf') {
                        this.readyQueue.sort((a, b) => a.remainingTime - b.remainingTime);
                        if (this.readyQueue.length > 0 && this.readyQueue[0].remainingTime < t.remainingTime) {
                            preempted = true;
                        }
                    } else if (algo === 'priority-p') {
                        this.sortByPriority(this.readyQueue);
                        if (this.readyQueue.length > 0) {
                            let topPrio = this.getProcessPriority(this.readyQueue[0].pid);
                            let myPrio = this.getProcessPriority(t.pid);
                            if (topPrio < myPrio) preempted = true;
                        }
                    } else if (algo === 'mlfq') {
                        let currentP = this.processes.find(pr => pr.id === t.pid);
                        let quantum = currentP.queueLevel === 0 ? this.mlfqQuantums[0] : (currentP.queueLevel === 1 ? this.mlfqQuantums[1] : 999);
                        if (this.rrTimeCounter >= quantum) {
                            preempted = true;
                            if (currentP.queueLevel < 2) currentP.queueLevel++;
                        }
                    }

                    if (preempted) {
                        t.state = 'Ready';
                        this.readyQueue.push(t);
                        this.runningThread = null;
                        this.log(`${t.tid} Preempted`);
                    }
                }
            }
        }

        // 4. Dispatch new thread if idle
        if (!this.runningThread && this.readyQueue.length > 0) {
            this.runningThread = this.selectNextThread(algo);
            if (this.runningThread) {
                this.runningThread.state = 'Running';
                this.rrTimeCounter = 0;
                
                let p = this.processes.find(pr => pr.id === this.runningThread.pid);
                if (p.startTime < 0) p.startTime = this.currentTime;
                if (p.responseTime < 0) p.responseTime = this.currentTime - p.arrivalTime;
            }
        }

        this.currentTime++;
        return !this.processes.every(p => p.isCompleted);
    }

    getProcessPriority(pid) {
        return this.processes.find(p => p.id === pid).priority;
    }

    sortByPriority(queue) {
        queue.sort((a, b) => {
            let pA = this.getProcessPriority(a.pid);
            let pB = this.getProcessPriority(b.pid);
            return pA - pB || this.processes.find(pr=>pr.id===a.pid).arrivalTime - this.processes.find(pr=>pr.id===b.pid).arrivalTime;
        });
    }

    selectNextThread(algo) {
        if (this.readyQueue.length === 0) return null;

        switch (algo) {
            case 'fcfs':
            case 'rr':
                return this.readyQueue.shift();
            case 'sjf': // Need to consider thread's burst time mostly
                this.readyQueue.sort((a, b) => a.burstTime - b.burstTime);
                return this.readyQueue.shift();
            case 'srtf':
                this.readyQueue.sort((a, b) => a.remainingTime - b.remainingTime);
                return this.readyQueue.shift();
            case 'priority':
            case 'priority-p':
                this.sortByPriority(this.readyQueue);
                return this.readyQueue.shift();
            case 'hrrn':
                this.readyQueue.forEach(t => {
                    let p = this.processes.find(pr => pr.id === t.pid);
                    let waitTime = this.currentTime - p.arrivalTime;
                    t.rr = (waitTime + t.burstTime) / t.burstTime;
                });
                this.readyQueue.sort((a, b) => b.rr - a.rr);
                return this.readyQueue.shift();
            case 'ljf':
                this.readyQueue.sort((a, b) => b.burstTime - a.burstTime);
                return this.readyQueue.shift();
            case 'lottery':
                let totalTickets = this.readyQueue.reduce((sum, t) => sum + this.processes.find(p => p.id === t.pid).tickets, 0);
                let winner = Math.floor(Math.random() * totalTickets);
                let current = 0;
                for (let i = 0; i < this.readyQueue.length; i++) {
                    let t = this.readyQueue[i];
                    current += this.processes.find(p => p.id === t.pid).tickets;
                    if (winner < current) {
                        this.readyQueue.splice(i, 1);
                        return t;
                    }
                }
                return this.readyQueue.shift();
            case 'mlfq':
                this.readyQueue.sort((a, b) => {
                    let pA = this.processes.find(pr => pr.id === a.pid).queueLevel;
                    let pB = this.processes.find(pr => pr.id === b.pid).queueLevel;
                    return pA - pB;
                });
                return this.readyQueue.shift();
            default:
                return this.readyQueue.shift();
        }
    }

    calculateMetrics() {
        this.processes.forEach(p => {
            p.turnaroundTime = p.completionTime - p.arrivalTime;
            // Wait time is TAT - burst time. Since there's IO, it can be slightly more accurate 
            // if we logged total active run time + IO, but turnaround - totalBurst is standard
            p.waitingTime = p.turnaroundTime - p.totalBurst;
        });
    }

    getAverageMetrics() {
        if (this.processes.length === 0) return { avgWait: 0, avgTAT: 0 };
        let totalWait = this.processes.reduce((sum, p) => sum + p.waitingTime, 0);
        let totalTAT = this.processes.reduce((sum, p) => sum + p.turnaroundTime, 0);
        return {
            avgWait: (totalWait / this.processes.length).toFixed(2),
            avgTAT: (totalTAT / this.processes.length).toFixed(2)
        };
    }
}
