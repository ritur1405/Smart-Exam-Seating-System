/**
 * SMART EXAM SEATING ARRANGEMENT SYSTEM - APPLICATION JS CONTROLLER
 * Handles front-end state management, DOM interactions, API integrations,
 * interactive seating charts rendering, and UI animations.
 */

document.addEventListener("DOMContentLoaded", () => {
    
    // ==========================================
    // 1. APPLICATION STATE DEFINITION
    // ==========================================
    const State = {
        isAuthenticated: false,
        activeTab: "dashboard-tab",
        students: [],
        classrooms: [],
        seatingData: [], // Room-wise seating grids from server
        activeSeatingRoomId: null, // Currently selected classroom in Seating visualizer
        subjectColors: {} // Maps subject name -> HSL color string for stable visualization
    };

    // REST API Endpoint Base URI
    const API_BASE = "/api";

    // ==========================================
    // 2. DOM ELEMENT SELECTORS
    // ==========================================
    const DOM = {
        loginOverlay: document.getElementById("login-overlay"),
        loginForm: document.getElementById("login-form"),
        usernameInput: document.getElementById("username"),
        passwordInput: document.getElementById("password"),
        appContainer: document.getElementById("app-container"),
        
        // Navigation & Layout
        navLinks: document.querySelectorAll(".nav-link"),
        tabPanels: document.querySelectorAll(".tab-panel"),
        currentTabTitle: document.getElementById("current-tab-title"),
        currentTabDesc: document.getElementById("current-tab-desc"),
        headerDate: document.getElementById("header-date"),
        btnLogout: document.getElementById("btn-logout"),
        
        // Dashboard
        statTotalStudents: document.getElementById("stat-total-students"),
        statActiveStudents: document.getElementById("stat-active-students"),
        statAbsentStudents: document.getElementById("stat-absent-students"),
        statTotalRooms: document.getElementById("stat-total-rooms"),
        statTotalCapacity: document.getElementById("stat-total-capacity"),
        statSeatedStudents: document.getElementById("stat-seated-students"),
        statEfficiency: document.getElementById("stat-efficiency"),
        statRisk: document.getElementById("stat-risk"),
        statRiskEval: document.getElementById("stat-risk-evaluation"),
        riskIconContainer: document.getElementById("risk-icon-container"),
        dashboardSubjectList: document.getElementById("dashboard-subject-list"),
        
        // Student CRUD
        addStudentForm: document.getElementById("add-student-form"),
        searchStudents: document.getElementById("search-students"),
        studentsTableBody: document.getElementById("students-table-body"),
        
        // Classroom CRUD
        addRoomForm: document.getElementById("add-room-form"),
        roomRows: document.getElementById("room-rows"),
        roomCols: document.getElementById("room-cols"),
        roomCapacityPreview: document.getElementById("room-capacity-preview"),
        classroomsTableBody: document.getElementById("classrooms-table-body"),
        
        // Seating Arrangement Generator
        btnGenerateSeating: document.querySelectorAll(".btn-generate-seating"),
        btnReshuffleSeating: document.querySelectorAll(".btn-reshuffle-seating"),
        btnPrintSeating: document.getElementById("btn-print-seating"),
        seatingAssignedLbl: document.getElementById("seating-assigned-lbl"),
        seatingUnassignedLbl: document.getElementById("seating-unassigned-lbl"),
        seatingRiskLbl: document.getElementById("seating-risk-lbl"),
        noSeatingBox: document.getElementById("no-seating-box"),
        activeSeatingBox: document.getElementById("active-seating-box"),
        roomTabHeaders: document.getElementById("room-tab-headers"),
        displayRoomTitle: document.getElementById("display-room-title"),
        displayRoomDesc: document.getElementById("display-room-desc"),
        displayRoomRisk: document.getElementById("display-room-risk"),
        subjectLegend: document.getElementById("subject-legend"),
        visualSeatingGrid: document.getElementById("visual-seating-grid"),
        
        // Seat Details Drawer
        seatDetailsPanel: document.getElementById("seat-details-panel"),
        seatDetailsContent: document.getElementById("seat-details-content"),
        btnCloseDetails: document.getElementById("btn-close-details"),
        
        // Report Accordion
        vivaQuestions: document.querySelectorAll(".viva-question")
    };

    // Format Current Date in Header
    const updateHeaderDate = () => {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        DOM.headerDate.textContent = new Date().toLocaleDateString('en-US', options);
    };
    updateHeaderDate();

    // ==========================================
    // 3. UTILITY HELPER FUNCTIONS
    // ==========================================
    
    /**
     * Generates a stable, distinct, highly aesthetic HSL color based on a string hash.
     * Guarantees identical colors for identical subjects across page loads/renders.
     */
    const getSubjectColor = (subject) => {
        if (!subject) return "hsl(0, 0%, 90%)";
        if (State.subjectColors[subject]) return State.subjectColors[subject];

        let hash = 0;
        for (let i = 0; i < subject.length; i++) {
            hash = subject.charCodeAt(i) + ((hash << 5) - hash);
        }

        // Keep hues in clean academic slate pastel values (e.g. 180-340 to avoid dull grays/muddy greens)
        const hue = Math.abs(hash) % 360;
        const saturation = 75; // 75% vivid saturation
        const lightness = 45;  // 45% dark-edge contrast suitable for light background

        const colorStr = `hsl(${hue}, ${saturation}%, ${lightness}%)`;
        State.subjectColors[subject] = colorStr;
        return colorStr;
    };

    /**
     * Shows a beautiful browser native alert styling fallback.
     */
    const showAlert = (message, type = "info") => {
        alert(`${type.toUpperCase()}: ${message}`);
    };

    /**
     * Converts a numeric semester index to a standard ordinal representation (1 -> 1st, 2 -> 2nd, etc.)
     */
    const getSemesterText = (sem) => {
        const semMap = { 1: "1st", 2: "2nd", 3: "3rd", 4: "4th", 5: "5th", 6: "6th", 7: "7th", 8: "8th" };
        return semMap[sem] || sem + "th";
    };

    // Helper to calculate capacity dynamically on classroom inputs
    DOM.roomRows.addEventListener("input", updateCapacityPreview);
    DOM.roomCols.addEventListener("input", updateCapacityPreview);
    
    function updateCapacityPreview() {
        const r = parseInt(DOM.roomRows.value) || 0;
        const c = parseInt(DOM.roomCols.value) || 0;
        DOM.roomCapacityPreview.textContent = `${r * c} Seats`;
    }

    // ==========================================
    // 4. AUTHENTICATION CONTROLLERS
    // ==========================================
    const checkAuth = () => {
        const token = localStorage.getItem("admin_token");
        if (token) {
            State.isAuthenticated = true;
            DOM.loginOverlay.classList.add("hidden");
            DOM.appContainer.classList.remove("hidden");
            loadAllData();
        } else {
            State.isAuthenticated = false;
            DOM.loginOverlay.classList.remove("hidden");
            DOM.appContainer.classList.add("hidden");
        }
    };

    DOM.loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const username = DOM.usernameInput.value;
        const password = DOM.passwordInput.value;

        try {
            const response = await fetch(`${API_BASE}/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, password })
            });
            const data = await response.json();

            if (data.success) {
                localStorage.setItem("admin_token", data.token);
                checkAuth();
            } else {
                showAlert(data.message, "danger");
            }
        } catch (error) {
            console.error("Login failed:", error);
            showAlert("Connection timed out. Ensure the backend server is running.", "danger");
        }
    });

    DOM.btnLogout.addEventListener("click", () => {
        localStorage.removeItem("admin_token");
        checkAuth();
    });

    // ==========================================
    // 5. SPA NAVIGATION & TAB CONTROLLER
    // ==========================================
    const tabHeaders = {
        "dashboard-tab": {
            title: "System Dashboard",
            desc: "Overview of university capacity, students enrolled, and active optimizations."
        },
        "students-tab": {
            title: "Student Management Portal",
            desc: "Add, search, delete academic records, and toggle student presence."
        },
        "rooms-tab": {
            title: "Classroom Configuration",
            desc: "Configure physical grid layouts, columns, rows, and capacity levels."
        },
        "seating-tab": {
            title: "Smart Seating Workspace",
            desc: "Generate proximity-constrained seating and inspect room heatmaps."
        }
    };

    DOM.navLinks.forEach(link => {
        link.addEventListener("click", (e) => {
            const tabId = link.getAttribute("data-tab");
            switchTab(tabId);
        });
    });

    const switchTab = (tabId) => {
        DOM.navLinks.forEach(l => l.classList.remove("active"));
        DOM.tabPanels.forEach(p => p.classList.remove("active"));

        const activeLink = document.querySelector(`[data-tab="${tabId}"]`);
        const activePanel = document.getElementById(tabId);

        if (activeLink && activePanel) {
            activeLink.classList.add("active");
            activePanel.classList.add("active");
            State.activeTab = tabId;

            // Update headers
            const meta = tabHeaders[tabId];
            DOM.currentTabTitle.textContent = meta.title;
            DOM.currentTabDesc.textContent = meta.desc;

            // Trigger specific API reloads depending on tab
            if (tabId === "dashboard-tab") loadStats();
            else if (tabId === "students-tab") loadStudents();
            else if (tabId === "rooms-tab") loadClassrooms();
            else if (tabId === "seating-tab") loadSeatingArrangements();
        }
    };

    // ==========================================
    // 6. API TRANSACTION LOGIC (GET/POST/DELETE)
    // ==========================================
    
    // Core Load Data Coordinator
    const loadAllData = () => {
        loadStats();
        loadStudents();
        loadClassrooms();
        loadSeatingArrangements();
    };

    // A. FETCH STATS & RENDER PROGRESS BARS
    async function loadStats() {
        try {
            const res = await fetch(`${API_BASE}/stats`);
            const data = await res.json();
            if (data.success) {
                const s = data.stats;
                DOM.statTotalStudents.textContent = s.total_students;
                DOM.statActiveStudents.textContent = s.active_students;
                DOM.statAbsentStudents.textContent = s.absent_students;
                DOM.statTotalRooms.textContent = s.total_classrooms;
                DOM.statTotalCapacity.textContent = s.total_capacity;
                DOM.statSeatedStudents.textContent = s.seated_students;
                DOM.statEfficiency.textContent = `${s.seating_efficiency}%`;
                DOM.statRisk.textContent = `${s.average_cheating_risk}%`;

                // Risk analysis text updates
                let evalText = "Perfect Separation";
                let iconClass = "bg-green";
                let iconHtml = '<i class="fa-solid fa-shield-halved"></i>';
                
                if (s.average_cheating_risk > 20.0) {
                    evalText = "High Cheating Risk";
                    iconClass = "bg-red";
                    iconHtml = '<i class="fa-solid fa-triangle-exclamation"></i>';
                } else if (s.average_cheating_risk > 5.0) {
                    evalText = "Moderate Density";
                    iconClass = "bg-orange";
                    iconHtml = '<i class="fa-solid fa-circle-exclamation"></i>';
                }
                
                DOM.statRiskEval.textContent = evalText;
                DOM.riskIconContainer.className = `stats-icon ${iconClass}`;
                DOM.riskIconContainer.innerHTML = iconHtml;
            }
        } catch (error) {
            console.error("Stats fetching failed:", error);
        }
    }

    // B. FETCH STUDENTS & MANAGE DIRECTORY
    async function loadStudents() {
        try {
            const res = await fetch(`${API_BASE}/students`);
            const data = await res.json();
            if (data.success) {
                State.students = data.students;
                renderStudentsTable(State.students);
                renderSubjectEnrollmentBreakdown(State.students);
            }
        } catch (error) {
            console.error("Students fetching failed:", error);
        }
    }

    const renderStudentsTable = (list) => {
        DOM.studentsTableBody.innerHTML = "";
        if (list.length === 0) {
            DOM.studentsTableBody.innerHTML = `<tr><td colspan="7" class="loading-td">No student records found.</td></tr>`;
            return;
        }

        list.forEach(student => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td><strong>${student.roll_no}</strong></td>
                <td>${student.name}</td>
                <td><span class="code-badge">${student.branch}</span></td>
                <td>${student.subject}</td>
                <td>${getSemesterText(student.semester)} Sem</td>
                <td>
                    <span class="status-badge ${student.is_absent ? 'absent' : 'present'}">${student.is_absent ? 'Absent' : 'Present'}</span>
                </td>
                <td>
                    <div style="display: flex; gap: 8px; align-items: center;">
                        <label class="switch" title="Toggle Absence Status">
                            <input type="checkbox" class="toggle-presence" data-id="${student.id}" ${student.is_absent ? 'checked' : ''}>
                            <span class="slider"></span>
                        </label>
                        <button class="btn-delete remove-student-btn" data-id="${student.id}" title="Remove record">
                            <i class="fa-regular fa-trash-can"></i>
                        </button>
                    </div>
                </td>
            `;
            DOM.studentsTableBody.appendChild(tr);
        });

        // Event hooks
        document.querySelectorAll(".toggle-presence").forEach(chk => {
            chk.addEventListener("change", async (e) => {
                const sId = chk.getAttribute("data-id");
                await toggleStudentPresence(sId);
            });
        });

        document.querySelectorAll(".remove-student-btn").forEach(btn => {
            btn.addEventListener("click", async () => {
                const sId = btn.getAttribute("data-id");
                if (confirm("Delete this student record? This removes any associated seating.")) {
                    await deleteStudent(sId);
                }
            });
        });
    };

    // Filter Students Input search handler
    DOM.searchStudents.addEventListener("input", (e) => {
        const query = e.target.value.toLowerCase().trim();
        if (!query) {
            renderStudentsTable(State.students);
            return;
        }
        const filtered = State.students.filter(s => 
            s.name.toLowerCase().includes(query) || 
            s.roll_no.toLowerCase().includes(query) ||
            s.branch.toLowerCase().includes(query) ||
            s.subject.toLowerCase().includes(query)
        );
        renderStudentsTable(filtered);
    });

    async function toggleStudentPresence(studentId) {
        try {
            const res = await fetch(`${API_BASE}/students/${studentId}/toggle-absent`, { method: "POST" });
            const data = await res.json();
            if (data.success) {
                loadStudents();
                loadStats();
            }
        } catch (error) {
            console.error("Presence toggle failed:", error);
        }
    }

    async function deleteStudent(studentId) {
        try {
            const res = await fetch(`${API_BASE}/students/${studentId}`, { method: "DELETE" });
            const data = await res.json();
            if (data.success) {
                loadStudents();
                loadStats();
            }
        } catch (error) {
            console.error("Deletion failed:", error);
        }
    }

    // Submit Add Student Form
    DOM.addStudentForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const name = document.getElementById("stud-name").value;
        const roll_no = document.getElementById("stud-roll").value.toUpperCase();
        const branch = document.getElementById("stud-branch").value;
        const semester = document.getElementById("stud-semester").value;
        const subject = document.getElementById("stud-subject").value;

        try {
            const res = await fetch(`${API_BASE}/students`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, roll_no, branch, semester, subject })
            });
            const data = await res.json();

            if (data.success) {
                DOM.addStudentForm.reset();
                showAlert("Student added to system successfully.", "success");
                loadStudents();
                loadStats();
            } else {
                showAlert(data.message, "danger");
            }
        } catch (error) {
            console.error("Form submit failed:", error);
        }
    });

    // Render Subject Enrollments in Dashboard sidebar panel
    const renderSubjectEnrollmentBreakdown = (list) => {
        DOM.dashboardSubjectList.innerHTML = "";
        
        // Count enrollments
        const subCounts = {};
        list.forEach(s => {
            if (!s.is_absent) {
                subCounts[s.subject] = (subCounts[s.subject] || 0) + 1;
            }
        });

        const sortedSubs = Object.keys(subCounts).sort((a,b) => subCounts[b] - subCounts[a]);
        const maxVal = Math.max(...Object.values(subCounts), 1);

        if (sortedSubs.length === 0) {
            DOM.dashboardSubjectList.innerHTML = `<div class="placeholder">No active subject enrollments.</div>`;
            return;
        }

        sortedSubs.forEach(sub => {
            const count = subCounts[sub];
            const pct = (count / maxVal) * 100;
            
            const div = document.createElement("div");
            div.className = "subject-stat-item";
            div.innerHTML = `
                <div class="subject-stat-meta">
                    <span class="subject-stat-name" title="${sub}">${sub}</span>
                    <span class="subject-stat-count">${count} Students</span>
                </div>
                <div class="progress-bar-bg">
                    <div class="progress-bar-fill" style="width: ${pct}%"></div>
                </div>
            `;
            DOM.dashboardSubjectList.appendChild(div);
        });
    };

    // C. FETCH CLASSROOMS & MANAGE LAYOUTS
    async function loadClassrooms() {
        try {
            const res = await fetch(`${API_BASE}/classrooms`);
            const data = await res.json();
            if (data.success) {
                State.classrooms = data.classrooms;
                renderClassroomsTable(State.classrooms);
            }
        } catch (error) {
            console.error("Classrooms fetching failed:", error);
        }
    }

    const renderClassroomsTable = (list) => {
        DOM.classroomsTableBody.innerHTML = "";
        if (list.length === 0) {
            DOM.classroomsTableBody.innerHTML = `<tr><td colspan="5" class="loading-td">No classrooms configured.</td></tr>`;
            return;
        }

        list.forEach(room => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td><strong>${room.name}</strong></td>
                <td>${room.rows} Rows</td>
                <td>${room.cols} Columns</td>
                <td><span class="code-badge">${room.capacity} Seats</span></td>
                <td>
                    <button class="btn-delete remove-room-btn" data-id="${room.id}" title="Remove classroom">
                        <i class="fa-regular fa-trash-can"></i>
                    </button>
                </td>
            `;
            DOM.classroomsTableBody.appendChild(tr);
        });

        // Event hooks
        document.querySelectorAll(".remove-room-btn").forEach(btn => {
            btn.addEventListener("click", async () => {
                const rId = btn.getAttribute("data-id");
                if (confirm("Delete this classroom? Associated seat charts will clear.")) {
                    await deleteClassroom(rId);
                }
            });
        });
    };

    async function deleteClassroom(roomId) {
        try {
            const res = await fetch(`${API_BASE}/classrooms/${roomId}`, { method: "DELETE" });
            const data = await res.json();
            if (data.success) {
                loadClassrooms();
                loadStats();
            }
        } catch (error) {
            console.error("Classroom deletion failed:", error);
        }
    }

    DOM.addRoomForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const name = document.getElementById("room-name").value;
        const rows = document.getElementById("room-rows").value;
        const cols = document.getElementById("room-cols").value;

        try {
            const res = await fetch(`${API_BASE}/classrooms`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, rows, cols })
            });
            const data = await res.json();

            if (data.success) {
                DOM.addRoomForm.reset();
                DOM.roomCapacityPreview.textContent = "0 Seats";
                showAlert("Classroom created successfully.", "success");
                loadClassrooms();
                loadStats();
            } else {
                showAlert(data.message, "danger");
            }
        } catch (error) {
            console.error("Form submit failed:", error);
        }
    });

    // ==========================================
    // 7. AI ENGINE GENERATOR & INTERACTIVE SEATING VIEW
    // ==========================================
    
    // Wire up all generate button hooks (Dashboard and Seating panel)
    DOM.btnGenerateSeating.forEach(btn => {
        btn.addEventListener("click", () => runSeatingEngine(false));
    });

    DOM.btnReshuffleSeating.forEach(btn => {
        btn.addEventListener("click", () => runSeatingEngine(true));
    });

    async function runSeatingEngine(randomize = false) {
        // Toggle spinner or text indicator
        const origTexts = [];
        DOM.btnGenerateSeating.forEach((btn, idx) => {
            origTexts[idx] = btn.innerHTML;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Arranging...';
            btn.disabled = true;
        });

        try {
            const res = await fetch(`${API_BASE}/generate`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ randomize })
            });
            const data = await res.json();

            if (data.success) {
                showAlert(data.message, "success");
                
                // If in dashboard, redirect to seating tab to witness the results!
                if (State.activeTab === "dashboard-tab") {
                    switchTab("seating-tab");
                } else {
                    loadSeatingArrangements();
                }
                loadStats();
            } else {
                showAlert(data.message, "danger");
            }
        } catch (error) {
            console.error("Generation failed:", error);
            showAlert("Arrangement generation timed out or failed.", "danger");
        } finally {
            DOM.btnGenerateSeating.forEach((btn, idx) => {
                btn.innerHTML = origTexts[idx];
                btn.disabled = false;
            });
        }
    }

    // Load seating records and construct classroom tab toggles
    async function loadSeatingArrangements() {
        try {
            const res = await fetch(`${API_BASE}/seating`);
            const data = await res.json();
            
            if (data.success && data.seating.length > 0) {
                State.seatingData = data.seating;
                
                // Calculate and populate stats panels in header
                let totalSeated = 0;
                let sumRisk = 0.0;
                State.seatingData.forEach(r => {
                    totalSeated += r.assigned_count;
                    sumRisk += r.average_cheating_risk;
                });
                
                const avgRisk = round(sumRisk / State.seatingData.length, 1);
                
                DOM.seatingAssignedLbl.textContent = totalSeated;
                
                // Unassigned count
                const activeStCount = parseInt(DOM.statActiveStudents.textContent) || 0;
                DOM.seatingUnassignedLbl.textContent = Math.max(0, activeStCount - totalSeated);
                DOM.seatingRiskLbl.textContent = `${avgRisk}%`;

                // Display main workspace and hide empty state
                DOM.noSeatingBox.classList.add("hidden");
                DOM.activeSeatingBox.classList.remove("hidden");

                // Render room selector tabs
                renderRoomTabHeaders();
            } else {
                DOM.noSeatingBox.classList.remove("hidden");
                DOM.activeSeatingBox.classList.add("hidden");
            }
        } catch (error) {
            console.error("Seating fetching failed:", error);
        }
    }

    const renderRoomTabHeaders = () => {
        DOM.roomTabHeaders.innerHTML = "";
        
        State.seatingData.forEach((room, idx) => {
            const btn = document.createElement("button");
            btn.className = `room-tab-btn ${State.activeSeatingRoomId === room.classroom_id || (!State.activeSeatingRoomId && idx === 0) ? 'active' : ''}`;
            btn.textContent = room.classroom_name;
            btn.setAttribute("data-id", room.classroom_id);
            btn.addEventListener("click", () => {
                selectSeatingRoom(room.classroom_id);
            });
            DOM.roomTabHeaders.appendChild(btn);
        });

        // Select the default room if none set
        if (!State.activeSeatingRoomId && State.seatingData.length > 0) {
            selectSeatingRoom(State.seatingData[0].classroom_id);
        } else if (State.activeSeatingRoomId) {
            selectSeatingRoom(State.activeSeatingRoomId);
        }
    };

    const selectSeatingRoom = (roomId) => {
        State.activeSeatingRoomId = roomId;
        
        // Mark tab active
        document.querySelectorAll(".room-tab-btn").forEach(btn => {
            btn.classList.toggle("active", btn.getAttribute("data-id") == roomId);
        });

        // Hide drawer
        DOM.seatDetailsPanel.classList.add("hidden");

        const room = State.seatingData.find(r => r.classroom_id == roomId);
        if (room) {
            renderRoomLayoutGrid(room);
        }
    };

    // Renders the 2D visual layout of benches and seats
    const renderRoomLayoutGrid = (room) => {
        // Meta details
        DOM.displayRoomTitle.textContent = room.classroom_name;
        DOM.displayRoomDesc.textContent = `Capacity: ${room.capacity} seats | Rows: ${room.rows} | Columns: ${room.cols} | Seated: ${room.assigned_count}`;
        DOM.displayRoomRisk.textContent = `${room.average_cheating_risk}%`;

        // Update risk badge colors
        if (room.average_cheating_risk > 20.0) {
            DOM.displayRoomRisk.parentNode.className = "room-cheating-risk-badge color-red";
        } else if (room.average_cheating_risk > 5.0) {
            DOM.displayRoomRisk.parentNode.className = "room-cheating-risk-badge color-orange";
        } else {
            DOM.displayRoomRisk.parentNode.className = "room-cheating-risk-badge color-blue";
        }

        // 1. Gather all unique subjects seated in this room to create the legends
        const subjectsInRoom = new Set();
        room.grid.forEach(row => {
            row.forEach(seat => {
                if (seat) subjectsInRoom.add(seat.subject);
            });
        });

        DOM.subjectLegend.innerHTML = "";
        subjectsInRoom.forEach(sub => {
            const color = getSubjectColor(sub);
            const legend = document.createElement("div");
            legend.className = "legend-item";
            legend.innerHTML = `
                <div class="legend-color-dot" style="background-color: ${color}"></div>
                <span>${sub}</span>
            `;
            DOM.subjectLegend.appendChild(legend);
        });

        // 2. Generate CSS grid configurations
        DOM.visualSeatingGrid.style.gridTemplateRows = `repeat(${room.rows}, auto)`;
        DOM.visualSeatingGrid.style.gridTemplateColumns = `repeat(${room.cols}, auto)`;
        DOM.visualSeatingGrid.innerHTML = "";

        // 3. Render cells
        for (let r = 0; r < room.rows; r++) {
            for (let c = 0; c < room.cols; c++) {
                const seat = room.grid[r][c];
                const cell = document.createElement("div");
                
                // Layout bench coordinate indicator
                const coord = `R${r+1}C${c+1}`;
                
                if (seat) {
                    const color = getSubjectColor(seat.subject);
                    cell.className = "seat-cell seat-occupied";
                    cell.style.borderTopColor = color;
                    
                    // Risk level indicator dot
                    let riskClass = "risk-safe";
                    if (seat.cheating_risk > 20.0) riskClass = "risk-danger";
                    else if (seat.cheating_risk > 0.0) riskClass = "risk-warn";

                    cell.innerHTML = `
                        <div class="seat-coordinate">${coord}</div>
                        <div class="seat-name">${seat.student_name}</div>
                        <div class="seat-roll">${seat.roll_no}</div>
                        <div class="seat-sub-tag" style="background-color: ${color}20; color: ${color}; border: 1px solid ${color}40">${seat.subject}</div>
                        <div class="seat-risk-indicator ${riskClass}" title="Neighbor proximity risk: ${seat.cheating_risk}%"></div>
                    `;
                    
                    cell.addEventListener("click", () => showSeatDetails(seat, coord));
                } else {
                    cell.className = "seat-cell";
                    cell.innerHTML = `
                        <div class="seat-coordinate">${coord}</div>
                        <div style="font-size: 0.7rem; color: var(--text-sub); text-align: center; margin-top: 10px; font-style: italic;">Empty</div>
                    `;
                }
                
                DOM.visualSeatingGrid.appendChild(cell);
            }
        }
    };

    // ==========================================
    // 8. SEAT PROFILE DETAIL DRAWER
    // ==========================================
    const showSeatDetails = (seat, coordinate) => {
        DOM.seatDetailsPanel.classList.remove("hidden");
        
        let riskText = "No Cheat Risk: Surrounded by students of different examination topics.";
        let riskColor = "var(--success)";
        
        if (seat.cheating_risk > 20.0) {
            riskText = "ALERT: Peer with identical exam topic sitting adjacently. Invigilators should prioritize monitoring.";
            riskColor = "var(--danger)";
        } else if (seat.cheating_risk > 0.0) {
            riskText = "MODERATE: Identical topic seated in diagonal proximity. Low risk.";
            riskColor = "var(--warning)";
        }

        DOM.seatDetailsContent.innerHTML = `
            <div class="detail-row">
                <span class="detail-lbl">Assigned Position:</span>
                <span class="detail-val">${coordinate}</span>
            </div>
            <div class="detail-row">
                <span class="detail-lbl">Student Name:</span>
                <span class="detail-val" style="font-size: 1.1rem; color: var(--primary);">${seat.student_name}</span>
            </div>
            <div class="detail-row">
                <span class="detail-lbl">Roll Number / USN:</span>
                <span class="detail-val">${seat.roll_no}</span>
            </div>
            <div class="detail-row">
                <span class="detail-lbl">Branch Cohort:</span>
                <span class="detail-val"><span class="code-badge">${seat.branch}</span></span>
            </div>
            <div class="detail-row">
                <span class="detail-lbl">Exam Subject Paper:</span>
                <span class="detail-val" style="font-weight: 600;">${seat.subject}</span>
            </div>
            <div class="detail-row">
                <span class="detail-lbl">Semester:</span>
                <span class="detail-val">${getSemesterText(seat.semester)} Semester</span>
            </div>
            
            <div class="risk-analysis-box">
                <div class="risk-header">
                    <span>AI PROXIMITY RISK:</span>
                    <span style="color: ${riskColor}; font-weight: 700;">${seat.cheating_risk}%</span>
                </div>
                <div class="risk-meter-bg">
                    <div class="risk-meter-fill" style="width: ${seat.cheating_risk}%; background-color: ${riskColor}"></div>
                </div>
                <p class="risk-commentary">${riskText}</p>
            </div>
        `;
    };

    DOM.btnCloseDetails.addEventListener("click", () => {
        DOM.seatDetailsPanel.classList.add("hidden");
    });

    // ==========================================
    // 9. BROWSER PRINT SERVICE CONTROL
    // ==========================================
    DOM.btnPrintSeating.addEventListener("click", () => {
        // Hiding all panel assets is automatically executed via the CSS print query.
        // Simply execute direct window print.
        window.print();
    });

    // Initialize Page
    checkAuth();
});

// High performance floating-point rounding
function round(value, decimals) {
    return Number(Math.round(value + 'e' + decimals) + 'e-' + decimals);
}
