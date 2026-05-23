# Smart Exam Seating Arrangement System 🎓🤖

An intelligent, AI-powered exam seating coordinator system designed to automatically optimize student placement in examination halls. It treats physical classrooms as a **Constraint Satisfaction Problem (CSP)** and resolves conflicts using a **Greedy Backtracking Allocation Algorithm with Heuristic Proximity Scoring**, effectively separating students taking the same examination paper to deter cheating.

This system is built as a complete academic mini-project for the subject **Introduction to Artificial Intelligence**, featuring a modular Python Flask backend, SQLite database, and a high-end vanilla CSS/JS single-page admin dashboard.

---

## 🌟 Key Features

- **AI Constraint Optimization (CSP):** Automatically prevents students of the same subject from sitting adjacently (front, back, left, right, or diagonal).
- **Proximity Risk Assessment (Heatmap):** Calculates a live **Cheating Risk Score** for every seat based on neighbor density and subject overlap.
- **Dynamic Seat Reshuffling:** Introduce randomized permutations into the heuristic queue to dynamically generate alternative seating arrangements for the same student list.
- **Attendance Integration:** Toggling a student as "Absent" immediately drops them from the optimization domain, leaving their seat vacant for optimal spatial distribution.
- **Interactive Visual Grid Map:** Renders 2D seat maps color-coded by exam subject, complete with interactive profile tooltips showing seat coordinates and risk levels.
- **High-End Admin Panel:** Includes responsive forms to create, read, update, and delete (CRUD) students and classrooms.
- **One-Click Professional Print / PDF Export:** Tailored CSS print queries format room seating grids perfectly onto paper/PDF sheets.
- **Built-in Mini-Project Report & Viva Guide:** Integrates a comprehensive academic report and 10+ interactive Viva Voce Q&As directly inside the portal.

---

## 📂 Project Folder Structure

```
smart_exam_seating/
│
├── app.py                  # Main Flask Server (API routes & server orchestration)
├── database.py             # SQLite helper (schema creation, CRUD database APIs, dummy seeding)
├── engine.py               # AI Seating Engine (CSP definitions, greedy allocator, heuristics, risk calculations)
├── requirements.txt        # Python package dependencies
├── README.md               # Setup and project guide (this file)
├── report.md               # Complete academic mini-project report & viva preparation reference
│
├── static/
│   ├── css/
│   │   └── style.css       # Clean, modern slate blue academic stylesheet
│   └── js/
│       └── app.js          # SPA Controller (state management, API fetch, dynamic HSL rendering)
│
└── templates/
    └── index.html          # Main HTML structure with semantic UI layout and explainer tabs
```

---

## 🛠️ Installation & Setup Instructions

The application is completely self-contained and does not require complex setup or database engines. 

### 1. Prerequisites
Ensure you have **Python 3.8 or higher** installed on your system. You can verify this by running:
```bash
python --version
```

### 2. Download Project Files
Extract the project zip/folder to your preferred workspace directory (e.g., `Desktop/smart_exam_seating`).

### 3. Open Terminal / command prompt
Navigate into the project root directory:
```bash
cd "C:\Users\sirsi\OneDrive\Desktop\Smart_ai_agent"
```

### 4. Install Dependencies
Install the required packages (Flask) using pip:
```bash
pip install -r requirements.txt
```

---

## 🚀 Running the Application

### 1. Launch the Server
Execute the main server script:
```bash
python app.py
```

*Note: On first startup, the application will automatically create the `exam_seating.db` SQLite file, establish the schema, and seed **65+ diverse dummy students** and **3 classrooms** instantly so you can test the AI solver immediately!*

### 2. Access the Portal
Open your web browser and navigate to:
```url
http://127.0.0.1:5000/
```

### 3. Admin Login Credentials
Use the collegiate default credentials to log in:
* **Username:** `admin`
* **Password:** `admin123`

---

## 🎮 How to Test the AI Seating solver

1. **Check Dashboard:** View the initial enrollment counts and the subject breakdown sidebar.
2. **Review Student Attendance:** Go to the **Student Directory** tab. Try toggling a few students as "Absent" using the switch in the status column.
3. **Trigger AI Generation:** Head to the **Seating Generator** tab. Click **"Generate AI Seating"**.
4. **Inspect Classroom Grids:** 
   - Toggle through the different rooms (e.g., *Seminar Hall 101*, *Drawing Hall 303*).
   - Witness the 2D grid filled with color-coded boxes alternating subjects perfectly.
   - Hover or click on a seat cell to review individual risk scores and coordinate mappings (e.g., Row 2, Column 3).
5. **Dynamic Reshuffle:** Click **"Dynamic Reshuffle"** on the toolbar to witness the stochastic engine recalculate alternate arrangements instantly.
6. **Print/PDF Export:** Click **"Print Arrangements"**. Your browser's print dialog will open with specialized layout queries formatting seating maps room-wise onto separate sheets.

---

## 🧠 AI Algorithm Explained (For Viva Evaluation)

The system treats exam seating as a **Constraint Satisfaction Problem (CSP)** resolved via a **Greedy Value Backtracking search with lookahead heuristics**:
* **Variables ($X$):** Empty coordinates `(classroom, row, column)`.
* **Domain ($D$):** Active students taking different subject codes.
* **Hard Constraints:** One student per seat, one seat per student.
* **Soft Constraints:** Maximize distance between students taking the identical subject.
* **Heuristic Scoring Weight ($H$):**
  - **50 Points Penalty:** Orthogonally adjacent student takes the same exam subject.
  - **20 Points Penalty:** Diagonally adjacent student takes the same exam subject.
  - **5 Points Penalty:** Adjacent student belongs to the identical branch cohort (e.g., CSE).

The algorithm loops through seats, checks a lookup window of $W=20$ candidates in the student pool, scores each against placed neighbors using the penalty model, and seats the candidate with the absolute minimum score. This guarantees optimal separation in **$O(R \times C \times W)$ time** (running in milliseconds).

---

## 🖼️ User Interface Screenshots (Placeholders)

Include screenshots here in your report presentation or README edits:

1. **Dashboard Overview:** Displays total students, seating capacity efficiency, and cheating risk scores.
   * `[SCREENSHOT PLACEHOLDER: dashboard_view.png]`
2. **2D Seating Layout Visualizer:** Interactive grid display showcasing color-coded subject groupings and seat coordinate grids.
   * `[SCREENSHOT PLACEHOLDER: visualizer_grid_view.png]`
3. **Student Directory:** Attendance control panel and CRUD enrollment panel.
   * `[SCREENSHOT PLACEHOLDER: student_crud_view.png]`
4. **AI Concepts Panel:** Technical details explaining the math models and time complexity.
   * `[SCREENSHOT PLACEHOLDER: ai_concepts_view.png]`

---

## 📄 Licensing & Academic Note
This project is developed as a collegiate mini-project demonstrating practical Constraint Satisfaction Problems (CSP) for introductory Artificial Intelligence subjects. Feel free to modify, expand, or customize the algorithm to add secondary constraints (e.g., seating by height, special-needs placements, or invigilator-hall matches).
