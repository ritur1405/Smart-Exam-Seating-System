from flask import Flask, jsonify, request, render_template
import os
import database as db
import engine as ai_engine

app = Flask(__name__)

# Basic Configuration
app.secret_key = 'smart_exam_seating_system_secret_key'

# Automatically initialize database on startup to guarantee "runs directly out of the box"
def setup_application():
    print("Setting up Exam Seating database on startup...")
    db.init_db()
    db.seed_dummy_data()  # Seeds if empty

setup_application()

# ----------------- PAGE ROUTE -----------------

@app.route('/')
def index():
    """Renders the main single-page application dashboard."""
    return render_template('index.html')


# ----------------- ADMIN LOGIN -----------------

@app.route('/api/login', methods=['POST'])
def api_login():
    """Simple admin credentials authentication."""
    data = request.json or {}
    username = data.get('username')
    password = data.get('password')
    
    # Standard collegiate demo credentials
    if username == 'admin' and password == 'admin123':
        return jsonify({
            'success': True,
            'message': 'Admin authenticated successfully.',
            'token': 'demo-token-12345'
        })
    else:
        return jsonify({
            'success': False,
            'message': 'Invalid admin username or password.'
        }), 401


# ----------------- DASHBOARD STATS -----------------

@app.route('/api/stats', methods=['GET'])
def get_dashboard_stats():
    """Retrieves current exam database metrics for dashboard panels."""
    try:
        students = db.get_all_students()
        classrooms = db.get_all_classrooms()
        seating = db.get_current_seating()
        
        total_students = len(students)
        absent_students = sum(1 for s in students if s['is_absent'] == 1)
        active_students = total_students - absent_students
        
        total_rooms = len(classrooms)
        total_capacity = sum(c['capacity'] for c in classrooms)
        
        # Calculate current seating statistics if seating exists
        seated_count = len(seating)
        seating_efficiency = round((seated_count / total_capacity) * 100, 1) if total_capacity > 0 else 0.0
        
        # Calculate Average Cheating Risk from existing seating
        avg_risk = 0.0
        if seated_count > 0:
            # We must map classroom layouts dynamically to compute the current risk
            # Let's rebuild the visual grid from db data to recalculate risk
            grids = {}
            for room in classrooms:
                grids[room['id']] = [[None for _ in range(room['cols'])] for _ in range(room['rows'])]
            
            # Map student records to the virtual grid
            student_map = {s['id']: s for s in students}
            for seat in seating:
                r_id = seat['classroom_id']
                r = seat['row_idx']
                c = seat['col_idx']
                student_id = seat['student_id']
                if r_id in grids and student_id in student_map:
                    # Place in grid
                    grids[r_id][r][c] = student_map[student_id]
            
            total_calculated_risk = 0.0
            for seat in seating:
                r_id = seat['classroom_id']
                r = seat['row_idx']
                c = seat['col_idx']
                student_id = seat['student_id']
                if r_id in grids and student_id in student_map:
                    student = student_map[student_id]
                    # Fetch grid neighbors
                    neighbors = ai_engine.get_neighbors_map(grids[r_id], r, c, len(grids[r_id]), len(grids[r_id][0]))
                    seat_risk = ai_engine.calculate_cheating_risk_score(student, neighbors)
                    total_calculated_risk += seat_risk
            
            avg_risk = round(total_calculated_risk / seated_count, 1)
            
        return jsonify({
            'success': True,
            'stats': {
                'total_students': total_students,
                'absent_students': absent_students,
                'active_students': active_students,
                'total_classrooms': total_rooms,
                'total_capacity': total_capacity,
                'seated_students': seated_count,
                'seating_efficiency': seating_efficiency,
                'average_cheating_risk': avg_risk
            }
        })
    except Exception as e:
        return jsonify({'success': False, 'message': f"Failed to load stats: {str(e)}"}), 500


# ----------------- STUDENT CRUD -----------------

@app.route('/api/students', methods=['GET'])
def get_students():
    """Gets list of all students."""
    return jsonify({
        'success': True,
        'students': db.get_all_students()
    })

@app.route('/api/students', methods=['POST'])
def create_student():
    """Adds a new student to the database."""
    data = request.json or {}
    name = data.get('name')
    roll_no = data.get('roll_no')
    branch = data.get('branch')
    subject = data.get('subject')
    semester = data.get('semester')
    
    if not (name and roll_no and branch and subject and semester):
        return jsonify({'success': False, 'message': 'All fields are mandatory.'}), 400
        
    success, msg = db.add_student(name, roll_no, branch, subject, semester)
    if success:
        return jsonify({'success': True, 'message': msg})
    else:
        return jsonify({'success': False, 'message': msg}), 400

@app.route('/api/students/<int:student_id>', methods=['DELETE'])
def remove_student(student_id):
    """Deletes a student by ID."""
    db.delete_student(student_id)
    return jsonify({'success': True, 'message': 'Student record deleted successfully.'})

@app.route('/api/students/<int:student_id>/toggle-absent', methods=['POST'])
def toggle_absent(student_id):
    """Toggles student attendance status."""
    success, new_status = db.toggle_student_absence(student_id)
    if success:
        status_str = "Absent" if new_status == 1 else "Present"
        return jsonify({
            'success': True,
            'message': f"Student attendance toggled to: {status_str}.",
            'is_absent': new_status
        })
    return jsonify({'success': False, 'message': 'Student not found.'}), 404


# ----------------- CLASSROOM CRUD -----------------

@app.route('/api/classrooms', methods=['GET'])
def get_classrooms():
    """Gets list of all classrooms."""
    return jsonify({
        'success': True,
        'classrooms': db.get_all_classrooms()
    })

@app.route('/api/classrooms', methods=['POST'])
def create_classroom():
    """Creates a new classroom."""
    data = request.json or {}
    name = data.get('name')
    rows = data.get('rows')
    cols = data.get('cols')
    
    if not (name and rows and cols):
        return jsonify({'success': False, 'message': 'All classroom fields are mandatory.'}), 400
        
    try:
        rows_val = int(rows)
        cols_val = int(cols)
        if rows_val <= 0 or cols_val <= 0:
            return jsonify({'success': False, 'message': 'Rows and columns must be positive numbers.'}), 400
    except ValueError:
        return jsonify({'success': False, 'message': 'Rows and columns must be integers.'}), 400
        
    success, msg = db.add_classroom(name, rows_val, cols_val)
    if success:
        return jsonify({'success': True, 'message': msg})
    else:
        return jsonify({'success': False, 'message': msg}), 400

@app.route('/api/classrooms/<int:classroom_id>', methods=['DELETE'])
def remove_classroom(classroom_id):
    """Deletes a classroom by ID."""
    db.delete_classroom(classroom_id)
    return jsonify({'success': True, 'message': 'Classroom deleted successfully.'})


# ----------------- AI SEATING MANAGEMENT -----------------

@app.route('/api/generate', methods=['POST'])
def trigger_generation():
    """
    Triggers the AI Exam Seating CSP Engine.
    Accepts: JSON optional {'randomize': boolean}
    """
    data = request.json or {}
    randomize = data.get('randomize', False)
    
    success, message, arrangements, stats = ai_engine.generate_seating_csp(randomize=randomize)
    
    if success:
        return jsonify({
            'success': True,
            'message': message,
            'arrangements': arrangements,
            'stats': stats
        })
    else:
        return jsonify({
            'success': False,
            'message': message
        }), 400

@app.route('/api/seating', methods=['GET'])
def get_seating():
    """
    Fetches currently stored seating arrangements and returns structured JSON room-by-room.
    """
    classrooms = db.get_all_classrooms()
    arrangements = db.get_current_seating()
    
    # Map raw arrangements list to structured classroom grids
    room_grids = {}
    for room in classrooms:
        room_grids[room['id']] = {
            'classroom_id': room['id'],
            'classroom_name': room['name'],
            'rows': room['rows'],
            'cols': room['cols'],
            'capacity': room['capacity'],
            'grid': [[None for _ in range(room['cols'])] for _ in range(room['rows'])],
            'assigned_count': 0,
            'room_cheating_risk_total': 0.0
        }
        
    # Rebuild virtual grids to calculate live risk scores and map seating
    students = db.get_all_students()
    student_map = {s['id']: s for s in students}
    
    # Establish virtual grid lookups
    virtual_grids = {}
    for room in classrooms:
        virtual_grids[room['id']] = [[None for _ in range(room['cols'])] for _ in range(room['rows'])]
        
    for seat in arrangements:
        r_id = seat['classroom_id']
        r = seat['row_idx']
        c = seat['col_idx']
        student_id = seat['student_id']
        if r_id in virtual_grids and student_id in student_map:
            virtual_grids[r_id][r][c] = student_map[student_id]
            
    # Assemble structured response
    for seat in arrangements:
        r_id = seat['classroom_id']
        r = seat['row_idx']
        c = seat['col_idx']
        student_id = seat['student_id']
        
        if r_id in room_grids and student_id in student_map:
            student = student_map[student_id]
            # Calculate live cheating risk score
            neighbors = ai_engine.get_neighbors_map(virtual_grids[r_id], r, c, len(virtual_grids[r_id]), len(virtual_grids[r_id][0]))
            risk = ai_engine.calculate_cheating_risk_score(student, neighbors)
            
            seat_info = {
                'student_id': student['id'],
                'student_name': student['name'],
                'roll_no': student['roll_no'],
                'branch': student['branch'],
                'subject': student['subject'],
                'semester': student['semester'],
                'cheating_risk': risk
            }
            
            room_grids[r_id]['grid'][r][c] = seat_info
            room_grids[r_id]['assigned_count'] += 1
            room_grids[r_id]['room_cheating_risk_total'] += risk
            
    # Calculate average room cheating risk
    room_grids_list = []
    for r_id, r_data in room_grids.items():
        count = r_data['assigned_count']
        r_data['average_cheating_risk'] = round(r_data['room_cheating_risk_total'] / count, 1) if count > 0 else 0.0
        del r_data['room_cheating_risk_total']  # cleanup
        room_grids_list.append(r_data)
        
    return jsonify({
        'success': True,
        'seating': room_grids_list
    })


# ----------------- RESET DATABASE / DUMMY SEED -----------------

@app.route('/api/dummy', methods=['POST'])
def force_seed_dummy():
    """Forces reset and seed of academic student data."""
    db.seed_dummy_data(force=True)
    return jsonify({
        'success': True,
        'message': 'Database re-seeded with 60+ fresh dummy students and 3 classrooms.'
    })


if __name__ == '__main__':
    # Run the Flask development server
    app.run(debug=True, port=5000)
