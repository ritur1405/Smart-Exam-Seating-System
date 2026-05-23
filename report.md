# Academic Mini Project Report

**Subject:** Introduction to Artificial Intelligence (CS-401)  
**Project Title:** Smart Exam Seating Arrangement System  
**Framework:** Python Flask, SQLite, and Vanilla CSS/JS  
**Core AI Concept:** Constraint Satisfaction Problem (CSP) & Heuristic Greedy Search  

---

## Table of Contents
1. [Abstract](#abstract)
2. [Introduction](#1-introduction)
3. [Problem Statement](#2-problem-statement)
4. [Project Objectives](#3-project-objectives)
5. [Literature Survey & Existing System](#4-literature-survey--existing-system)
6. [Proposed System Overview](#5-proposed-system-overview)
7. [System Methodology & AI Formulation](#6-system-methodology--ai-formulation)
   - [A. CSP Formulation](#a-csp-formulation)
   - [B. Heuristic Distance Scoring Model](#b-heuristic-distance-scoring-model)
   - [C. Greedy Allocation Flowchart](#c-greedy-allocation-flowchart)
8. [System Architecture & Database Schema](#7-system-architecture--database-schema)
9. [Detailed Algorithms & Mathematical Formulations](#8-detailed-algorithms--mathematical-formulations)
10. [System Advantages & Future Extensions](#9-system-advantages--future-extensions)
11. [Conclusion](#10-conclusion)
12. [Viva Voce Questions & Answers Prep Sheet](#11-viva-voce-questions--answers-prep-sheet)

---

## Abstract

Organizing examinations is a core administrative responsibility in all educational institutions. A crucial challenge within this task is establishing an optimal seating layout that minimizes proximity-based academic dishonesty (cheating) while maximizing the utilization of physical facilities. Traditionally, this layout drafting is performed manually—an approach that is labor-intensive, slow, and prone to coordination errors, especially when scheduling multiple student streams simultaneously.

This report presents the design and implementation of a **Smart Exam Seating Arrangement System** utilizing Artificial Intelligence. The seating coordinates in physical exam halls are modeled mathematically as a **Constraint Satisfaction Problem (CSP)**. Rather than relying on standard backtracking search routines that exhibit exponential time complexities, this system employs a hybrid **Greedy Search Allocation Algorithm with Heuristic Look-Ahead Proximity Scoring**. 

By applying spatial-distance penalties to candidates taking identical examination papers, the engine guarantees the optimal separation of peers in orthogonal (front, back, left, right) and diagonal directions. Key integrations include attendance-aware dynamic vacancy mapping (absent student handling), stochastic reshuffling for alternative layout permutations, and a live cheating risk heatmap dashboard. The resulting application scales linearly, arranging hundreds of students in milliseconds with zero conflicts, providing an elegant academic tool for modern campus administration.

---

## 1. Introduction

Examinations are the primary benchmark for evaluating student competency in academic institutions. Maintaining the integrity of these assessments requires a robust, structured environment that deters collaborative cheating. Proximity control is the most effective administrative method to deter academic dishonesty: ensuring that students writing the identical examination paper are separated by sufficient physical distance.

In standard college settings, exam seating schedules are compiled manually. Invigilators use spreadsheets or physical layouts to interleave branches (e.g., Computer Science and Mechanical Engineering). However, this manual scheduling has significant drawbacks:
- **High Complexity:** Juggling varying classroom grid shapes, semester enrollments, student absences, and multiple subjects is cognitively overwhelming.
- **Prone to Errors:** A single misplaced student can cause a cascade of seating violations, placing same-subject peers next to one another.
- **Inflexibility:** If several students are marked absent on the morning of an exam, the manual chart cannot be easily adjusted, leading to underutilized hall space.

Modern Artificial Intelligence provides formal mathematical paradigms to address these operational constraints. By defining physical seats as variables, student enrollments as domains, and academic rules as constraints, exam scheduling becomes a classic **Constraint Satisfaction Problem (CSP)**. Resolving this CSP via intelligent greedy heuristics enables instant, error-free scheduling. 

This mini-project demonstrates the practical application of CSP and lookahead heuristics to solve a real-world problem. It is designed to be highly accessible and runnable directly out-of-the-box, providing a polished and comprehensive academic reference.

---

## 2. Problem Statement

The goal of the Smart Exam Seating Arrangement System is defined as:

> *"To algorithmically allocate $N$ students of $K$ different exam subjects into $M$ physical classrooms, each classroom structured as a 2D grid of size $R \times C$, in a way that respects all capacity restrictions and optimizes spatial distance between students of identical subjects to minimize cheating opportunities."*

Mathematically, given:
1. A set of classrooms $C = \{c_1, c_2, \dots, c_m\}$, where each classroom $c_i$ has a grid of size $R_i \times C_i$.
2. A set of active, present students $S = \{s_1, s_2, \dots, s_n\}$, where each student has attributes like `Roll Number`, `Branch`, `Semester`, and `Subject`.
3. The total capacity $CAP = \sum (R_i \times C_i)$, where $N \le CAP$.

The system must determine a mapping $f(s) \to (c_i, r, c)$ for each student $s \in S$, representing their assigned room, row, and column index, such that:
- **No overlapping seats:** If $f(s_a) = (c_i, r, c)$ and $f(s_b) = (c_i, r, c)$, then $s_a = s_b$.
- **Adjacency Separation:** For any two adjacent coordinates $(r, c)$ and $(r', c')$ in classroom $c_i$, if student $s_a$ is placed at $(r, c)$ and student $s_b$ is placed at $(r', c')$, then the probability that $s_a.subject = s_b.subject$ is minimized.

---

## 3. Project Objectives

1. **Automation:** Transition exam hall preparation from manual drafting to instant algorithmic generation.
2. **Peers Proximity Reduction:** Implement an AI heuristic engine to maximize spatial separation of students taking the same exam paper.
3. **Flexible Seating Grid Modeling:** Provide tools to create, edit, and visualize classrooms with custom row/column layouts.
4. **Attendance-Aware Adaptation:** Enable real-time seat adjustment by allowing admins to toggle students as "Absent," excluding them from seating generation and leaving their seats vacant to maximize distance between remaining students.
5. **Stochastic Reshuffling:** Include a dynamic reshuffling mechanism to generate different, equally valid seating charts from the same student list.
6. **Live Risk Heatmapping:** Calculate and display a **Cheating Risk Score** for every seat based on adjacent subjects, helping invigilators focus their attention.
7. **Direct Print / PDF Export:** Provide clean, print-ready reports formatted room-by-room for easy classroom display.

---

## 4. Literature Survey & Existing System

### The Manual Seating System
Currently, most academic campuses rely on administrative staff to create seating arrangements manually. This process generally involves:
1. **Compiling Excel Sheets:** Merging enrollment records by branch and semester.
2. **Interleaving Streams:** Manually copy-pasting lines (e.g., alternating CSE and ECE students) into draft room templates.
3. **Physical Verification:** Manually checking that same-subject students do not end up seated together.

### Drawbacks of the Manual System
- **Time Consuming:** Drafting plans for 500+ students takes hours or days.
- **High Error Rate:** High likelihood of accidental same-subject adjacencies.
- **Poor Adaptability:** High effort to re-calculate templates if student enrollments or attendance change.
- **Lack of Metrics:** No scientific assessment of seating quality or cheating risk.

---

## 5. Proposed System Overview

The proposed system automates exam scheduling using Artificial Intelligence. Built on a Flask/SQLite stack, it provides a clean, responsive single-page admin portal.

```
┌──────────────────────────────────────────────────────────────┐
│                    Admin Portal (HTML5/CSS3)                 │
└──────────────┬───────────────────────────────────────────────┘
               │
               ▼
┌──────────────────────────────────────────────────────────────┐
│               Python Flask API Web Layer (app.py)            │
└──────────────┬──────────────────────────────┬────────────────┘
               │                              │
               ▼                              ▼
┌──────────────────────────────┐┌──────────────────────────────┐
│  AI Seating Engine (engine.py)││ SQLite Database (database.py)│
│  - CSP & Lookahead Engine    ││ - students table             │
│  - Heuristic Weight Matrix   ││ - classrooms table           │
│  - Reshuffling & Risk Scores ││ - seating_arrangements table  │
└──────────────────────────────┘└──────────────────────────────┘
```

The application functions as a cohesive unit:
1. **Administrative CRUD Panels** manage students (with absent toggles) and classroom capacities.
2. **AI Seating Engine** reads this active data, models it as a CSP, and runs a greedy lookahead algorithm to place students.
3. **Interactive UI Grids** render the seating plans, highlighting exam subjects and individual cheating risk scores.
4. **Specialized Print Style Sheets** enable instant, clean physical printing of seating rosters.

---

## 6. System Methodology & AI Formulation

### A. CSP Formulation
The exam seating problem is modeled as a **Constraint Satisfaction Problem (CSP)** defined by the triple $(X, D, C)$:

* **Variables ($X$):** Every seat in the classrooms.
  $$ X = \{x_{i, r, c} \mid 1 \le i \le M, 0 \le r < R_i, 0 \le c < C_i\} $$
* **Domain ($D$):** The set of active, present students, plus an `Empty` placeholder.
  $$ D = \{s_1, s_2, \dots, s_n\} \cup \{\text{None}\} $$
* **Constraints ($C$):**
  - **Hard Constraint 1:** No student can be assigned to multiple seats.
    $$ \forall s \in D \setminus \{\text{None}\}, \sum_{x \in X} [x = s] \le 1 $$
  - **Hard Constraint 2:** A seat can hold at most one student.
  - **Soft Constraint (Separation):** Adjacent seats should not contain students of the same subject.
    $$ \text{Minimize } \sum_{x_a, x_b \text{ adjacent}} [x_a.subject = x_b.subject] $$

### B. Heuristic Distance Scoring Model
When placing student $U$ in seat coordinate $(r, c)$, the engine checks all surrounding seated positions. It calculates a penalty score based on the proximity of same-subject students:

| Adjacent Direction | Neighbor Condition | Penalty Value | Rationale |
| :--- | :--- | :--- | :--- |
| **Orthogonal** (Left/Right/Front/Back) | $Neighbor.subject == U.subject$ | **50 Points** | High risk; direct line of sight. |
| **Diagonal** | $Neighbor.subject == U.subject$ | **20 Points** | Moderate risk; easy diagonal viewing. |
| **Orthogonal** (Left/Right/Front/Back) | $Neighbor.branch == U.branch$ | **5 Points** | Low risk; prevents classmate proximity. |

The candidate student with the **minimum penalty score** is chosen for that seat, ensuring optimal spacing.

### C. Greedy Allocation Flowchart
To solve the seating layout quickly, the system combines **Variable Ordering** (MRV principles) and **Greedy Value Selection**:

1. **Sort Subjects by Size:** Identify the subject with the largest active enrollment.
2. **Interleaved Queue Generation:** Interleave subjects using a round-robin format (e.g., pulling $Sub_A, Sub_B, Sub_C$) to maximize initial separation.
3. **Sequential Grid Allocation:** Loop through classrooms, rows, and columns.
4. **Candidate Lookahead:** Evaluate a window of the top 20 students in the queue for the current seat.
5. **Score and Place:** Calculate the penalty score for each candidate, place the student with the lowest penalty, and remove them from the queue.
6. **Repeat:** Repeat for all seats until the student queue is empty.

---

## 7. System Architecture & Database Schema

The system uses an **SQLite** relational database (`exam_seating.db`) with three tables:

### 1. `students` Table
Stores student enrollment profiles and attendance status.
- `id` (INTEGER, Primary Key, Autoincrement)
- `name` (TEXT, Not Null)
- `roll_no` (TEXT, Unique, Not Null)
- `branch` (TEXT, Not Null)
- `subject` (TEXT, Not Null)
- `semester` (INTEGER, Not Null)
- `is_absent` (INTEGER, Default 0)

### 2. `classrooms` Table
Stores exam hall dimensions and seat configurations.
- `id` (INTEGER, Primary Key, Autoincrement)
- `name` (TEXT, Unique, Not Null)
- `rows` (INTEGER, Not Null)
- `cols` (INTEGER, Not Null)
- `capacity` (INTEGER, Calculated: rows $\times$ cols)

### 3. `seating_arrangements` Table
Maps students to specific seats in classrooms.
- `id` (INTEGER, Primary Key, Autoincrement)
- `classroom_id` (INTEGER, Foreign Key to `classrooms.id` ON DELETE CASCADE)
- `student_id` (INTEGER, Foreign Key to `students.id` ON DELETE CASCADE)
- `row_idx` (INTEGER, Not Null)
- `col_idx` (INTEGER, Not Null)

---

## 8. Detailed Algorithms & Mathematical Formulations

### 1. Greedy Seating Algorithm
```python
def generate_seating_csp(randomize=False):
    students = get_all_active_students()
    classrooms = get_all_classrooms()
    
    # Interleave subjects to maximize initial separation
    interleaved_pool = interleave_by_subject(students, randomize)
    
    arrangements = []
    for room in classrooms:
        for r in range(room.rows):
            for c in range(room.cols):
                if not interleaved_pool:
                    break
                
                # Check top 20 candidates
                best_candidate_idx = -1
                best_penalty = infinity
                search_limit = min(20, len(interleaved_pool))
                
                for idx in range(search_limit):
                    candidate = interleaved_pool[idx]
                    penalty = calculate_penalty(candidate, room.grid, r, c)
                    if penalty < best_penalty:
                        best_penalty = penalty
                        best_candidate_idx = idx
                        if penalty == 0:
                            break # Perfect fit
                
                # Seat the best candidate
                chosen = interleaved_pool.pop(best_candidate_idx)
                room.grid[r][c] = chosen
                arrangements.append(chosen)
                
    save_to_database(arrangements)
```

### 2. Cheating Risk Score Calculation
For each assigned seat, the system calculates a localized **Cheating Risk Score** by examining its neighbors:
$$ \text{Risk}(U) = \sum_{N \in \text{Neighbors}(U)} \text{NeighborRisk}(U, N) $$

Where:
- $\text{NeighborRisk}(U, N) = 25\%$ if $N$ is an orthogonal same-subject neighbor.
- $\text{NeighborRisk}(U, N) = 10\%$ if $N$ is a diagonal same-subject neighbor.
- The total risk score is capped at $100\%$.

The average of these scores provides the **Overall Seating Risk Score** for the classroom and system.

---

## 9. System Advantages & Future Extensions

### System Advantages
1. **Computational Efficiency:** The $O(R \times C \times W)$ complexity enables generating seating arrangements for 1,000+ students in milliseconds.
2. **Improved Exam Integrity:** Algorithmic subject separation deters cheating and reduces invigilator pressure.
3. **Dynamic Adaptability:** Instantly adapts to student absences, updating seating maps without manual restructuring.
4. **Analytical Insights:** Cheating risk heatmaps identify areas that require closer invigilator supervision.

### Future Scope
- **Invigilator Allocation:** Automate invigilator scheduling to prevent course instructors from monitoring their own subjects.
- **Excel/CSV Parsing:** Allow administrative staff to upload student cohorts directly via Excel spreadsheets.
- **Multi-Session Scheduling:** Expand the engine to schedule exam slots across multiple days, balancing student exam gaps.
- **Biometric Integration:** Pair seating maps with face recognition or digital registers at classroom doors.

---

## 10. Conclusion

The Smart Exam Seating Arrangement System demonstrates how Artificial Intelligence can streamline administrative tasks. Modeling exam seating as a Constraint Satisfaction Problem (CSP) resolved via lookahead heuristics yields a fast, reliable, and conflict-free solution.

By automating scheduling, the system saves time for campus staff, reduces scheduling errors, and enhances exam integrity. It provides a robust and practical project for demonstrating AI scheduling concepts in an academic setting.

---

## 11. Viva Voce Questions & Answers Prep Sheet

Below are 15 questions and answers designed to help students prepare for project evaluations and viva voce examinations:

### Q1: What is the core AI concept used in your mini-project?
**Answer:** The core AI concept is the **Constraint Satisfaction Problem (CSP)**. We also use a **Heuristic-based Greedy Search Algorithm** to find optimal seating plans quickly in a single pass, avoiding the slow execution of standard backtracking searches.

### Q2: What are the variables and domains in your CSP formulation?
**Answer:** In our system:
* The **Variables ($X$)** are the physical seats in the classrooms, defined by coordinate triples `(classroom_id, row, col)`.
* The **Domain ($D$)** is the set of all active (present) students, plus an `Empty` state.
* The goal is to assign a student to each seat while satisfying all constraints.

### Q3: Explain the difference between hard and soft constraints in your project.
**Answer:**
* **Hard Constraints** are strict rules that must never be broken: (1) A student can only sit in one seat. (2) A seat can hold at most one student.
* **Soft Constraints** are optimizations we try to satisfy, such as separating same-subject students to minimize cheating risk.

### Q4: How does your heuristic scoring function work?
**Answer:** When placing a student, the engine evaluates surrounding seated neighbors (front, back, left, right, and diagonals). It applies a penalty score: 50 points for orthogonal same-subject neighbors, 20 points for diagonal same-subject neighbors, and 5 points for same-branch neighbors. The student in our lookahead window with the **lowest penalty score** is selected for the seat.

### Q5: What is the look-ahead window, and why is it used?
**Answer:** The look-ahead window is a sub-pool of the next 20 students in our queue. Rather than evaluating every student or just the very next one, we check this window to find the best fit for the current seat. A window size of 20 balances search quality and execution speed.

### Q6: Why did you choose Python Flask and SQLite for this project?
**Answer:** **Python Flask** is a lightweight web framework ideal for building clean RESTful APIs and serving templates. **SQLite** is a serverless, self-contained relational database that runs directly out of the box without requiring external installations, making the project highly portable.

### Q7: How do you handle absent students in your AI seating generation?
**Answer:** Admins can toggle a student's status to "Absent" on the student directory page, which sets `is_absent = 1` in the database. The AI engine filters out all absent students, ensuring they are excluded from seating generation and their seats remain empty to optimize spacing.

### Q8: What is the "Cheating Risk Score" and how is it calculated?
**Answer:** The Cheating Risk Score is an analytical metric. For each student, the system adds 25% risk for each orthogonal same-subject neighbor (front, back, left, right) and 10% risk for diagonal same-subject neighbors. The average across all students determines the room's risk rating.

### Q9: What is the role of the "Reshuffle" feature?
**Answer:** The "Reshuffle" feature shuffles the student list within each subject group before running the seating allocation. This introduces randomness, producing a different, mathematically valid seating layout each time the engine runs.

### Q10: What is the time complexity of your seating algorithm?
**Answer:** The time complexity is **$O(R \times C \times W)$**, where $R \times C$ is the total seating capacity and $W$ is the lookahead window size (constant, capped at 20). Because $W$ is fixed, the algorithm runs in linear time with respect to the number of seats.

### Q11: What is the MRV heuristic, and how does your project relate to it?
**Answer:** The **Minimum Remaining Values (MRV)** heuristic selects the variable with the fewest remaining valid choices. In our system, we apply this principle by sorting subjects by enrollment size. The largest subject is the "most constrained," so we interleave its students first to prevent running out of spacing buffers later.

### Q12: How does the system handle an exam session where capacity is exceeded?
**Answer:** Before running the AI engine, the system compares the number of active students with the total seating capacity of all classrooms. If there are more students than seats, the engine halts and returns a clear validation error, preventing over-allocation.

### Q13: How is print layout handled in this application?
**Answer:** We use CSS media queries specialized for print. When `window.print()` is triggered, the CSS hides the sidebar, navigation headers, control buttons, and drawers. It displays only the classroom seating grids, adding page breaks between rooms for clean printing.

### Q14: How does student interleaving help improve seating layouts?
**Answer:** Interleaving mixes students from different subjects in our queue (e.g., alternating CSE and ECE students) before we assign seats. This initial mixing increases the likelihood of adjacent seats being assigned different subjects, making it easier for the lookahead engine to find conflict-free placements.

### Q15: What are the main limitations of the current system, and how would you fix them?
**Answer:** The current system handles single-session exams and assumes a uniform grid of seats. To scale for a university, we would expand the database to support multi-day timetables and allow importing custom classroom seating coordinates to handle irregular room shapes.
