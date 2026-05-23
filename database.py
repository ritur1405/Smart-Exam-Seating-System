import sqlite3
import os
import random

# Database file path - dynamically routes to /tmp on Vercel to allow write access in serverless environment
if os.environ.get('VERCEL') or os.environ.get('SERVERLESS'):
    DB_PATH = os.path.join('/tmp', 'exam_seating.db')
else:
    DB_PATH = 'exam_seating.db'

def get_db_connection():
    """Establishes a connection to the SQLite database and returns the connection object."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row  # Enables accessing columns by name
    return conn

def init_db():
    """Initializes the database by creating tables if they do not exist."""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # 1. Create Students Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS students (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            roll_no TEXT UNIQUE NOT NULL,
            branch TEXT NOT NULL,
            subject TEXT NOT NULL,
            semester INTEGER NOT NULL,
            is_absent INTEGER DEFAULT 0
        )
    ''')
    
    # 2. Create Classrooms Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS classrooms (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL,
            rows INTEGER NOT NULL,
            cols INTEGER NOT NULL,
            capacity INTEGER NOT NULL
        )
    ''')
    
    # 3. Create Seating Arrangements Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS seating_arrangements (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            classroom_id INTEGER NOT NULL,
            student_id INTEGER NOT NULL,
            row_idx INTEGER NOT NULL,
            col_idx INTEGER NOT NULL,
            FOREIGN KEY (classroom_id) REFERENCES classrooms(id) ON DELETE CASCADE,
            FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
        )
    ''');
    
    conn.commit()
    conn.close()
    print("Database tables initialized successfully.")

def seed_dummy_data(force=False):
    """
    Seeds the database with academic dummy data if tables are empty or if force=True.
    Generates 60+ diverse students across various branches & subjects, and 3 classrooms.
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Check if we already have data
    if not force:
        cursor.execute("SELECT COUNT(*) FROM students")
        student_count = cursor.fetchone()[0]
        if student_count > 0:
            conn.close()
            return  # Database is already seeded
            
    print("Seeding academic dummy data...")
    
    # Clear existing tables if forcing
    cursor.execute("DELETE FROM seating_arrangements")
    cursor.execute("DELETE FROM students")
    cursor.execute("DELETE FROM classrooms")
    
    # 1. Seed Classrooms
    classrooms_data = [
        ("Seminar Hall 101", 5, 6),  # 30 seats
        ("LHC Room 202", 4, 5),      # 20 seats
        ("Drawing Hall 303", 6, 6)   # 36 seats
    ]
    for name, rows, cols in classrooms_data:
        capacity = rows * cols
        cursor.execute(
            "INSERT INTO classrooms (name, rows, cols, capacity) VALUES (?, ?, ?, ?)",
            (name, rows, cols, capacity)
        )
        
    # 2. Seed Students
    # Sample names to make it look like a realistic college database
    first_names = [
        "Aarav", "Ananya", "Abhishek", "Aditi", "Bhavya", "Chaitanya", "Deepak", "Divya",
        "Eshwar", "Gautam", "Harish", "Ishaan", "Jyothi", "Karthik", "Kavya", "Lokesh",
        "Meghana", "Nikhil", "Nisha", "Pavan", "Pooja", "Rahul", "Riya", "Sanjay",
        "Shruti", "Suhas", "Tejas", "Varshini", "Vijay", "Yashas"
    ]
    last_names = [
        "Sharma", "Patil", "Gowda", "Rao", "Nair", "Joshi", "Kumar", "Singh",
        "Reddy", "Murthy", "Deshmukh", "Hegde", "Bhat", "Prasad", "Naidu", "Kulkarni"
    ]
    
    branches = ["CSE", "ISE", "ECE", "ME"]
    
    # Subject pools by branch to maintain academic integrity
    branch_subjects = {
        "CSE": ["Artificial Intelligence", "Operating Systems"],
        "ISE": ["Computer Networks", "Database Management Systems"],
        "ECE": ["Digital Signal Processing", "Microcontrollers"],
        "ME": ["Thermodynamics", "Fluid Mechanics"]
    }
    
    semesters = [4, 6]
    
    # We will generate 65 unique students
    generated_roll_nos = set()
    students_to_insert = []
    
    for i in range(1, 66):
        first = random.choice(first_names)
        last = random.choice(last_names)
        name = f"{first} {last}"
        
        branch = random.choice(branches)
        subject = random.choice(branch_subjects[branch])
        sem = random.choice(semesters)
        
        # Roll number formatting (standard VTU/College style, e.g., 1SG22CS001)
        year_code = "23" if sem == 4 else "22"
        # Ensure unique roll number
        while True:
            roll_no = f"1SG{year_code}{branch[:2]}{random.randint(100, 999)}"
            if roll_no not in generated_roll_nos:
                generated_roll_nos.add(roll_no)
                break
                
        students_to_insert.append((name, roll_no, branch, subject, sem))
        
    cursor.executemany(
        "INSERT INTO students (name, roll_no, branch, subject, semester) VALUES (?, ?, ?, ?, ?)",
        students_to_insert
    )
    
    conn.commit()
    conn.close()
    print(f"Successfully seeded database with {len(classrooms_data)} classrooms and {len(students_to_insert)} students.")

# CRUD Helpers for Students
def get_all_students():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM students ORDER BY id DESC")
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]

def add_student(name, roll_no, branch, subject, semester):
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            "INSERT INTO students (name, roll_no, branch, subject, semester) VALUES (?, ?, ?, ?, ?)",
            (name, roll_no, branch, subject, int(semester))
        )
        conn.commit()
        success = True
        msg = "Student added successfully."
    except sqlite3.IntegrityError:
        success = False
        msg = "Error: A student with this USN/Roll number already exists."
    finally:
        conn.close()
    return success, msg

def delete_student(student_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM students WHERE id = ?", (student_id,))
    # Seating records will cascade delete if constraints configured, but we do it manually to be safe
    cursor.execute("DELETE FROM seating_arrangements WHERE student_id = ?", (student_id,))
    conn.commit()
    conn.close()
    return True

def toggle_student_absence(student_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT is_absent FROM students WHERE id = ?", (student_id,))
    row = cursor.fetchone()
    if row:
        new_status = 1 if row['is_absent'] == 0 else 0
        cursor.execute("UPDATE students SET is_absent = ? WHERE id = ?", (new_status, student_id))
        # If student becomes absent, we delete their current seat assignment
        if new_status == 1:
            cursor.execute("DELETE FROM seating_arrangements WHERE student_id = ?", (student_id,))
        conn.commit()
        conn.close()
        return True, new_status
    conn.close()
    return False, None

# CRUD Helpers for Classrooms
def get_all_classrooms():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM classrooms ORDER BY name ASC")
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]

def add_classroom(name, rows_count, cols_count):
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        capacity = int(rows_count) * int(cols_count)
        cursor.execute(
            "INSERT INTO classrooms (name, rows, cols, capacity) VALUES (?, ?, ?, ?)",
            (name, int(rows_count), int(cols_count), capacity)
        )
        conn.commit()
        success = True
        msg = "Classroom created successfully."
    except sqlite3.IntegrityError:
        success = False
        msg = "Error: A classroom with this name already exists."
    finally:
        conn.close()
    return success, msg

def delete_classroom(classroom_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM classrooms WHERE id = ?", (classroom_id,))
    cursor.execute("DELETE FROM seating_arrangements WHERE classroom_id = ?", (classroom_id,))
    conn.commit()
    conn.close()
    return True

# Seating Arrangements Handlers
def save_seating_arrangements(arrangements):
    """
    Clears existing seating arrangements and saves the newly generated AI assignments.
    arrangements is a list of dicts: [{'classroom_id', 'student_id', 'row_idx', 'col_idx'}]
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Begin transaction
    cursor.execute("DELETE FROM seating_arrangements")
    
    insert_data = [
        (a['classroom_id'], a['student_id'], a['row_idx'], a['col_idx'])
        for a in arrangements
    ]
    
    cursor.executemany(
        "INSERT INTO seating_arrangements (classroom_id, student_id, row_idx, col_idx) VALUES (?, ?, ?, ?)",
        insert_data
    )
    
    conn.commit()
    conn.close()
    return True

def get_current_seating():
    """
    Retrieves all seating assignments including details about the classroom and the student.
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    query = """
        SELECT 
            sa.id as arrangement_id,
            sa.classroom_id,
            sa.row_idx,
            sa.col_idx,
            s.id as student_id,
            s.name as student_name,
            s.roll_no,
            s.branch,
            s.subject,
            s.semester,
            c.name as classroom_name
        FROM seating_arrangements sa
        JOIN students s ON sa.student_id = s.id
        JOIN classrooms c ON sa.classroom_id = c.id
    """
    cursor.execute(query)
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]

# Main self-test block
if __name__ == '__main__':
    # Initialize the SQLite database and seed initial sample data
    init_db()
    seed_dummy_data(force=True)
